import { glslFloat } from '$lib/gl';
import { CAMERA_DISTANCE, CLOTH_HEIGHT, CLOTH_PITCH, CLOTH_SCALE, CLOTH_YAW, CLOTH_YAW_SPEED, CLOTH_YAW_SWAY, DEPTH_RANGE, MAX_HILLS, MAX_RIPPLES, RIPPLE_DECAY, RIPPLE_RISE, RIPPLE_SPEED, RIPPLE_WAVELENGTH, RIPPLE_WIDTH } from './shape';

// Light first, grain into the light, colour last. The grain is as fine as that of a print, and it shows
// where the light falls off into the shade; the lit heights and the deep shade themselves stay smooth.
// Names: a, u and v begin what comes in for every point, for the whole picture, and from one shader to the next.
// The bare numbers in the light and the colours were chosen by eye.

/** The room of one speck of grain, in pixels. */
export const SPECK_SIZE = 1.1;

/** What every picture needs: chance, grain, and the colours from dark to light. */
export const GRAIN_AND_COLOUR = `
uniform float uPixelRatio, uLightMode; // uLightMode is 1 in light mode, 0 in dark mode
const float SPECK_SIZE = ${glslFloat(SPECK_SIZE)};
// A number from 0 to 1 that looks random, but is always the same at the same place (Dave Hoskins' "hash without sine")
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Fine grain that belongs to what it lies on, -1..1: place counts the specks there, toScreen leads from there to
// the dots of the screen. So it moves, turns and tilts with the thing, but stays equally fine. Where the
// surface is seen at a slant and the specks would crowd, some are left out
float grain(vec2 place, mat2 toScreen){
	float size = SPECK_SIZE * uPixelRatio, room = min(1., abs(determinant(toScreen)) / (size * size)), sum = 0., total = .12;
	for (int k = 0; k < 9; k++){ // the speck's own square and the eight around it
		vec2 square = floor(place) + vec2(k % 3, k / 3) - 1.;
		if (hash(square + 71.) > room) continue; // what is added to a square only makes each chance a different one
		vec2 offset = toScreen * (square + vec2(hash(square + 3.), hash(square + 37.)) - place) / size;
		float weight = exp(-dot(offset, offset) * 5.);
		sum += weight * (hash(square + 19.) * 2. - 1.); total += weight;
	}
	return sum / total;
}
// the same on the screen itself, for what does not move
float grain(){ return grain(gl_FragCoord.xy / (SPECK_SIZE * uPixelRatio), mat2(SPECK_SIZE * uPixelRatio)); }
// The colour for a brightness from 0 to 1
vec3 ramp(float brightness){
	float x = clamp(brightness, 0., 1.);
	vec3 ink = mix(vec3(.022,.066,.094), vec3(.070,.345,.480), uLightMode);
	vec3 deepBlue = mix(vec3(.035,.185,.270), vec3(.100,.425,.575), uLightMode);
	vec3 logoBlue = vec3(.125,.475,.631), sky = vec3(.300,.660,.810), paleSky = vec3(.600,.835,.925); // logoBlue is #2079a1
	vec3 white = mix(vec3(.985,.995,1.), vec3(.900,.962,.985), uLightMode);
	vec3 colour = mix(ink, deepBlue, smoothstep(0., .24, x));
	colour = mix(colour, logoBlue, smoothstep(.20, .48, x)); colour = mix(colour, sky, smoothstep(.46, .66, x));
	colour = mix(colour, paleSky, smoothstep(.62, .80, x)); return mix(colour, white, smoothstep(.78, .97, x));
}`;

/** For the sheets: from pixels to the screen with perspective, and the ripples. */
const PROJECT = `
uniform vec2 uSize; // of the canvas, in pixels
vec4 project(vec3 p){
	const float DISTANCE = ${glslFloat(CAMERA_DISTANCE)};
	float zoom = DISTANCE / (DISTANCE - p.z);
	vec2 middle = uSize * .5, s = middle + (p.xy - middle) * zoom;
	return vec4((s / uSize * 2. - 1.) * vec2(1., -1.) / zoom, -p.z / ${glslFloat(DEPTH_RANGE)} / zoom, 1. / zoom);
}
uniform vec4 uRipples[${MAX_RIPPLES}]; // of each: where it began, its age in seconds, how deep it is
float ripple(vec2 place){
	float height = 0.;
	for (int i = 0; i < ${MAX_RIPPLES}; i++){
		vec4 ring = uRipples[i]; if (ring.w == 0.) continue;
		float toRing = distance(place, ring.xy) - ring.z * ${glslFloat(RIPPLE_SPEED)};
		height += ring.w * exp(-ring.z * ${glslFloat(RIPPLE_DECAY)}) * exp(-toRing * toRing / ${glslFloat(RIPPLE_WIDTH)}) * cos(toRing / ${glslFloat(RIPPLE_WAVELENGTH)});
	}
	return height;
}`;

export const POSES = { cloth: 0, hills: 1, ring: 2 } as const;

export const SHEET_VERTEX = `#version 300 es
precision highp float;
in vec2 aUv;
uniform int uPose; uniform vec4 uArea; // where the picture lies: its middle and its size, in pixels
uniform float uTime, uWobble; uniform vec2 uLean; uniform vec4 uHills[${MAX_HILLS}]; // where each hill stands, how high and how wide
out vec3 vNormal; out vec2 vUv; out float vHeight;
const float TAU = 6.2831853;
${PROJECT}
${CLOTH_HEIGHT}
// turns a thing round its upright axis and tips it towards the viewer
vec3 view(vec3 p, float yaw, float pitch){
	float c = cos(yaw), s = sin(yaw); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
	c = cos(pitch); s = sin(pitch);
	return vec3(p.x, -(p.y * c - p.z * s), p.y * s + p.z * c);
}
// The umbilic torus: a ring with three edges that twists by a third on its way round, so that all three are one
vec3 ring(vec2 p){
	float a = p.x * TAU, b = p.y * TAU, radius = 5.6 + cos(a / 3. - 2. * b) + 2. * cos(a / 3. + b);
	return vec3(sin(a) * radius, sin(a / 3. - 2. * b) + 2. * sin(a / 3. + b), cos(a) * radius) / 8.6; // 8.6 = 5.6 + 1 + 2, its largest radius
}
// Where a point of the sheet lies in pixels, and how high, 0..1. p runs from -.5 to .5
vec4 shape(vec2 p){
	float t = uTime, h = 0.;
	if (uPose == ${POSES.hills}){
		for (int i = 0; i < ${MAX_HILLS}; i++){
			vec4 hill = uHills[i]; if (hill.z < .001) continue;
			vec2 offset = p - hill.xy; float far = dot(offset, offset);
			h += hill.z * exp(-dot(offset * vec2(1.05, .8), offset) / hill.w) * (1. + .13 * sin(atan(offset.y, offset.x) * 5. + float(i) * 2.) * smoothstep(.0, .9 * hill.w, far)); // with five ridges
		}
		h += .012 * sin(p.x * 17. + t * .5) * sin(p.y * 13. - t * .4);
		return vec4(vec3(uArea.xy + vec2(0., uArea.z * .055), 0.) + view(vec3(p.x * 1.05, h, p.y * .86), .30, .50) * uArea.z * .74, h * 2.6 + .12);
	}
	if (uPose == ${POSES.ring}){
		vec3 w = ring(p); float a = p.x * TAU;
		// two slow waves that run round it in opposite directions, as in jelly
		w.y += uWobble * (sin(2. * a - t * 2.7) + .5 * sin(3. * a + t * 2.1));
		w.xz *= 1. + uWobble * .6 * sin(2. * a - t * 2.7 + 1.3);
		float c = cos(t * .14), s = sin(t * .14); // it turns
		w = view(vec3(w.x * c - w.z * s, w.y, w.x * s + w.z * c), 0., .80 + .05 * sin(t * .23));
		c = cos(.12); s = sin(.12); w.xy = vec2(w.x * c + w.y * s, w.y * c - w.x * s); // and stands a little askew
		// it leans towards the pointer
		c = cos(uLean.x); s = sin(uLean.x); w.xz = vec2(w.x * c + w.z * s, w.z * c - w.x * s);
		c = cos(uLean.y); s = sin(uLean.y); w.yz = vec2(w.y * c + w.z * s, w.z * c - w.y * s);
		return vec4(vec3(uArea.xy, 0.) + w * uArea.z * .45, .5 + w.z * .35);
	}
	h = clothHeight(p, t);
	float yaw = ${glslFloat(CLOTH_YAW)} + ${glslFloat(CLOTH_YAW_SWAY)} * sin(t * ${glslFloat(CLOTH_YAW_SPEED)});
	return vec4(vec3(uArea.xy, 0.) + view(vec3(p.x, h, p.y), yaw, ${glslFloat(CLOTH_PITCH)}) * uArea.z * ${glslFloat(CLOTH_SCALE)}, .42 + h * 2.7);
}
vec4 rippledShape(vec2 p){ vec4 q = shape(p); float d = ripple(q.xy); q.y -= d * ${glslFloat(RIPPLE_RISE)}; q.z += d; q.w += d * .006; return q; }
void main(){
	vec2 p = aUv - .5; const float STEP = .003;
	vec4 here = rippledShape(p), beside = rippledShape(p + vec2(STEP, 0.)), below = rippledShape(p + vec2(0., STEP));
	vNormal = cross(beside.xyz - here.xyz, below.xyz - here.xyz); vUv = aUv; vHeight = here.w;
	gl_Position = project(here.xyz);
}`;

export const SHEET_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal; in vec2 vUv; in float vHeight;
uniform highp int uPose; uniform vec2 uSpecks; // how many specks of grain lie along and across it
uniform float uLineWidth; // of the ruled lines, in dots of the screen
out vec4 fragColour;
${GRAIN_AND_COLOUR}
void main(){
	vec3 n = normalize(vNormal); if (n.z < 0.) n = -n;
	vec2 speck = vUv * uSpecks; mat2 toScreen = inverse(mat2(dFdx(speck), dFdy(speck)));
	float isRing = uPose == ${POSES.ring} ? 1. : 0., isHills = uPose == ${POSES.hills} ? 1. : 0.;
	float mainLight = max(dot(n, normalize(vec3(-.55, -.62, .56))), 0.), sideLight = max(dot(n, normalize(vec3(.75, .35, .45))), 0.);
	// lit from the upper left, bright on its heights, dark in its valleys
	float brightness = -.02 + .62 * mainLight * mainLight + .56 * vHeight + .10 * sideLight;
	brightness = mix(brightness, .02 + .64 * mainLight * mainLight + .26 * sideLight * sideLight + .34 * (vHeight - .3) + .22 * (1. - n.z) * (1. - n.z), isRing);
	brightness = mix(brightness, mix(.16, .30, isHills) + brightness * mix(.84, .72, isHills), uLightMode); // on white the shadows stay open
	// the ruled lines: how far away the nearest one is, in dots of the screen
	vec2 square = vUv * mix(vec2(28.), vec2(72., 24.), isRing), squaresPerDot = max(fwidth(square), 1e-5), toLine = abs(fract(square + .5) - .5) / squaresPerDot;
	float line = clamp(.5 + uLineWidth * .5 - min(toLine.x, toLine.y), 0., 1.) * clamp(1.5 - max(squaresPerDot.x, squaresPerDot.y) * 2.2, 0., 1.);
	vec2 toEdge = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
	float edge = clamp(.5 + uLineWidth * .85 - min(toEdge.x, toEdge.y), 0., 1.) * (1. - isRing); // the ring has no edge
	brightness = mix(brightness - .42 * max(brightness - .64, 0.), brightness, uLightMode); // at night the heights glow, but keep their colour
	// how fast the light falls off here, and that it is neither at its height nor in the deep
	float fallOff = length(vec2(dFdx(brightness), dFdy(brightness))) * uPixelRatio;
	float grainAmount = smoothstep(.0002, .0045, fallOff) * smoothstep(.10, .36, brightness) * smoothstep(1.02, .80, brightness);
	vec3 colour = ramp(brightness + grain(speck, toScreen) * grainAmount * mix(.04, .065, uLightMode));
	colour = mix(colour, ramp(brightness + .30), line * .55 + edge * .8); // the lines are drawn on top, without grain
	fragColour = vec4(colour, 1.);
}`;

/** One triangle that covers the whole canvas. */
export const FULL_CANVAS_VERTEX = `#version 300 es
void main(){ vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(corner * 2. - 1., 0., 1.); }`;

/** The light in the air behind the sheet, and the shade below it. */
export const GLOW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize, uMiddle, uSpread; uniform float uStrength, uShade; // uShade is 1 with the shade, 0 without
out vec4 fragColour;
${GRAIN_AND_COLOUR}
void main(){
	vec2 p = vec2(gl_FragCoord.x, uSize.y * uPixelRatio - gl_FragCoord.y) / uPixelRatio;
	vec2 toLight = (p - uMiddle) / uSpread, toShade = (p - uMiddle - vec2(0., uSpread.y * .62)) / (uSpread * vec2(.95, .34));
	float light = exp(-dot(toLight, toLight) * 1.7), shade = exp(-dot(toShade, toShade) * 1.5) * uShade;
	float brightness = (light * mix(.30, .40, uLightMode) + shade * mix(.20, .46, uLightMode)) * uStrength;
	vec3 colour = mix(ramp(.10 + brightness * .92), mix(vec3(.56,.80,.90), vec3(.30,.66,.81), smoothstep(.1, .7, shade * uStrength)), uLightMode);
	float alpha = mix(smoothstep(.0, .5, brightness) * .92, brightness * .62, uLightMode);
	alpha *= 1. + grain() * smoothstep(0., .1, shade * uStrength) * smoothstep(.75, .2, shade * uStrength) * mix(.05, .10, uLightMode);
	// a touch of chance in the last of the 255 steps of a colour, or the light would show rings
	vec2 pixel = gl_FragCoord.xy;
	vec2 dither = (vec2(hash(pixel + 7.), hash(pixel + 91.)) + vec2(hash(pixel + 53.), hash(pixel + 137.)) - 1.) * 1.6 / 255. * smoothstep(0., .02, alpha);
	fragColour = vec4(max(colour * alpha + dither.x, 0.), max(alpha + dither.y, 0.));
}`;

/** A ball on the cloth, with a soft light round it; uDepth puts it behind the folds that lie before it. */
export const BALL_VERTEX = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform vec3 uBall; /* its middle and radius, in pixels */ uniform float uDepth; out vec2 vPlace; // from its middle, in radii
void main(){ vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vPlace = corner * 3.; vec2 s = uBall.xy + vPlace * uBall.z; gl_Position = vec4((s / uSize * 2. - 1.) * vec2(1., -1.), uDepth, 1.); }`;
export const BALL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPlace; uniform float uGlowing, uRadius; out vec4 fragColour; // uRadius is in dots of the screen
${GRAIN_AND_COLOUR}
void main(){
	float r = length(vPlace), blur = 1. / uRadius;
	float z = sqrt(max(0., 1. - r * r)), light = max(dot(vec3(vPlace, z), normalize(vec3(-.5, -.6, .62))), 0.);
	float speck = grain(vPlace * uRadius / SPECK_SIZE / uPixelRatio, mat2(SPECK_SIZE * uPixelRatio)) * light * (1. - light) * .16;
	vec3 body = ramp(mix(mix(.22, .62, uGlowing), mix(.52, .14, uGlowing), uLightMode) + light * .34 + speck);
	float inside = smoothstep(1. + blur, 1. - blur, r);
	float halo = exp(-(r - 1.) * 1.9) * (.34 + .3 * uGlowing) * smoothstep(3., 1.6, r) * (1. - inside) * mix(1., .55, uLightMode);
	vec3 haloColour = ramp(mix(mix(.40, .70, uGlowing), .50, uLightMode));
	fragColour = vec4(body * inside + haloColour * halo, inside + halo);
}`;

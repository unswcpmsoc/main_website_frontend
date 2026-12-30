// Light first, grain into the light, colour last. The grain is as fine as that of a print, and it shows
// where the light falls off into the shade; the lit heights and the deep shade themselves stay smooth.

/** The room of one speck, in pixels. */
export const GRAIN = 1.1;

export const COMMON = `
uniform float uDot, uDay;
const float GRAIN = ${GRAIN.toFixed(2)};
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Fine grain that belongs to what it lies on, -1..1: g counts its places there, turn leads from there to
// the dots of the screen. So it moves, turns and tilts with the thing, but stays equally fine. Where the
// surface is seen at a slant and the specks would crowd, some are left out
float grain(vec2 g, mat2 turn){
	float size = GRAIN * uDot, room = min(1., abs(determinant(turn)) / (size * size)), sum = 0., all = .12;
	for (int k = 0; k < 9; k++){
		vec2 at = floor(g) + vec2(k % 3, k / 3) - 1.;
		if (hash(at + 71.) > room) continue;
		vec2 d = turn * (at + vec2(hash(at + 3.), hash(at + 37.)) - g) / size;
		float w = exp(-dot(d, d) * 5.);
		sum += w * (hash(at + 19.) * 2. - 1.); all += w;
	}
	return sum / all;
}
// the same on the screen itself, for what does not move
float grain(){ return grain(gl_FragCoord.xy / (GRAIN * uDot), mat2(GRAIN * uDot)); }
vec3 ramp(float x){
	x = clamp(x, 0., 1.);
	// night ink, deep blue, the blue of the society's logo (#2079a1), sky, white
	vec3 a = mix(vec3(.022,.066,.094), vec3(.070,.345,.480), uDay);
	vec3 b = mix(vec3(.035,.185,.270), vec3(.100,.425,.575), uDay);
	vec3 c = vec3(.125,.475,.631), d = vec3(.300,.660,.810), e = vec3(.600,.835,.925);
	vec3 f = mix(vec3(.985,.995,1.), vec3(.900,.962,.985), uDay);
	vec3 o = mix(a, b, smoothstep(0., .24, x));
	o = mix(o, c, smoothstep(.20, .48, x)); o = mix(o, d, smoothstep(.46, .66, x));
	o = mix(o, e, smoothstep(.62, .80, x)); return mix(o, f, smoothstep(.78, .97, x));
}`;

/** Position helpers shared by all vertex shaders: pixels in, perspective out. */
const PROJECT = `
uniform vec2 uRes;
vec4 project(vec3 p){
	float D = 1700., k = D / (D - p.z);
	vec2 c = uRes * .5, s = c + (p.xy - c) * k;
	return vec4((s / uRes * 2. - 1.) * vec2(1., -1.) / k, -p.z / 4000. / k, 1. / k);
}
uniform vec4 uDrops[6];
float ripple(vec2 at){
	float d = 0.;
	for (int i = 0; i < 6; i++){
		vec4 r = uDrops[i]; if (r.w == 0.) continue;
		float far = distance(at, r.xy) - r.z * 380.;
		d += r.w * exp(-r.z * 1.7) * exp(-far * far / 9000.) * cos(far / 42.);
	}
	return d;
}`;

export const POSES = { cloth: 0, hills: 1, ring: 2 } as const;

export const CLOTH_VERTEX = `#version 300 es
precision highp float;
in vec2 aUv;
uniform int uPose; uniform vec4 uBox; uniform float uTime, uWobble; uniform vec2 uLean; uniform vec4 uHills[6]; // where each hill stands, how high and how wide
out vec3 vN; out vec2 vUv; out float vHigh;
${PROJECT}
vec3 view(vec3 w, float yaw, float pitch){
	float c = cos(yaw), s = sin(yaw); w = vec3(w.x * c + w.z * s, w.y, w.z * c - w.x * s);
	c = cos(pitch); s = sin(pitch);
	return vec3(w.x, -(w.y * c - w.z * s), w.y * s + w.z * c);
}
// The umbilic torus: a ring with three edges that twists by a third on its way round, so that all three are one
vec3 ring(vec2 p){
	float a = p.x * 6.2831853, s = p.y * 6.2831853, r = 5.6 + cos(a / 3. - 2. * s) + 2. * cos(a / 3. + s);
	return vec3(sin(a) * r, sin(a / 3. - 2. * s) + 2. * sin(a / 3. + s), cos(a) * r) / 8.6;
}
// p runs from -.5 to .5; w is how high the point lies, 0..1
vec4 shape(vec2 p){
	float t = uTime, h = 0.; vec4 box = uBox;
	if (uPose == ${POSES.hills}){
		for (int i = 0; i < 6; i++){
			vec4 k = uHills[i]; if (k.z < .001) continue;
			vec2 l = p - k.xy; float far = dot(l, l);
			h += k.z * exp(-dot(l * vec2(1.05, .8), l) / k.w) * (1. + .13 * sin(atan(l.y, l.x) * 5. + float(i) * 2.) * smoothstep(.0, .9 * k.w, far));
		}
		h += .012 * sin(p.x * 17. + t * .5) * sin(p.y * 13. - t * .4);
		return vec4(vec3(box.xy + vec2(0., box.z * .055), 0.) + view(vec3(p.x * 1.05, h, p.y * .86), .30, .50) * box.z * .74, h * 2.6 + .12);
	}
	if (uPose == ${POSES.ring}){
		vec3 w = ring(p); float a = p.x * 6.2831853;
		// two slow waves that run round it in opposite directions, as in jelly
		w.y += uWobble * (sin(2. * a - t * 2.7) + .5 * sin(3. * a + t * 2.1));
		w.xz *= 1. + uWobble * .6 * sin(2. * a - t * 2.7 + 1.3);
		float c = cos(t * .14), s = sin(t * .14);
		w = view(vec3(w.x * c - w.z * s, w.y, w.x * s + w.z * c), 0., .80 + .05 * sin(t * .23));
		c = cos(.12); s = sin(.12); w.xy = vec2(w.x * c + w.y * s, w.y * c - w.x * s);
		// it leans towards the pointer
		c = cos(uLean.x); s = sin(uLean.x); w.xz = vec2(w.x * c + w.z * s, w.z * c - w.x * s);
		c = cos(uLean.y); s = sin(uLean.y); w.yz = vec2(w.y * c + w.z * s, w.z * c - w.y * s);
		return vec4(vec3(box.xy, 0.) + w * box.z * .45, .5 + w.z * .35);
	}
	h = .085 * sin(p.x * 6.4 + p.y * 2.3 + t * .52) + .062 * sin(p.y * 7.6 - p.x * 2.1 - t * .43 + 1.2) + .036 * sin((p.x + p.y) * 11.5 + t * .67) + .02 * sin(p.x * 15. - p.y * 9. - t * .5);
	return vec4(vec3(box.xy, 0.) + view(vec3(p.x, h, p.y), .74 + .05 * sin(t * .13), .68) * box.z * .86, .42 + h * 2.7);
}
vec4 place(vec2 p){ vec4 q = shape(p); float d = ripple(q.xy); q.y -= d * .75; q.z += d; q.w += d * .006; return q; }
void main(){
	vec2 p = aUv - .5; const float E = .003;
	vec4 q = place(p), r = place(p + vec2(E, 0.)), s = place(p + vec2(0., E));
	vN = cross(r.xyz - q.xyz, s.xyz - q.xyz); vUv = aUv; vHigh = q.w;
	gl_Position = project(q.xyz);
}`;

export const CLOTH_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vN; in vec2 vUv; in float vHigh;
uniform highp int uPose; uniform vec2 uGrains; // how many specks lie along and across it
out vec4 o;
${COMMON}
void main(){
	vec3 n = normalize(vN); if (n.z < 0.) n = -n;
	vec2 g = vUv * uGrains; mat2 turn = inverse(mat2(dFdx(g), dFdy(g)));
	float round_ = uPose == ${POSES.ring} ? 1. : 0., peaks = uPose == ${POSES.hills} ? 1. : 0.;
	float key = max(dot(n, normalize(vec3(-.55, -.62, .56))), 0.), low = max(dot(n, normalize(vec3(.75, .35, .45))), 0.);
	// lit from the upper left, bright on its heights, dark in its valleys
	float b = -.02 + .62 * key * key + .56 * vHigh + .10 * low;
	b = mix(b, .02 + .64 * key * key + .26 * low * low + .34 * (vHigh - .3) + .22 * (1. - n.z) * (1. - n.z), round_);
	b = mix(b, mix(.16, .30, peaks) + b * mix(.84, .72, peaks), uDay); // on white the shadows stay open
	vec2 cell = vUv * mix(vec2(28.), vec2(72., 24.), round_), w = max(fwidth(cell), 1e-5), f = abs(fract(cell + .5) - .5) / w;
	float rule = clamp(1.15 - min(f.x, f.y), 0., 1.) * clamp(1.5 - max(w.x, w.y) * 2.2, 0., 1.);
	vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
	float rim = clamp(1.6 - min(e.x, e.y), 0., 1.) * (1. - round_); // the ring has no rim
	b = mix(b - .42 * max(b - .64, 0.), b, uDay); // at night the heights glow, but keep their colour
	// how fast the light falls off here, and that it is neither at its height nor in the deep
	float fall = length(vec2(dFdx(b), dFdy(b))) * uDot;
	float much = smoothstep(.0002, .0045, fall) * smoothstep(.10, .36, b) * smoothstep(1.02, .80, b);
	vec3 c = ramp(b + grain(g, turn) * much * mix(.04, .065, uDay));
	c = mix(c, ramp(b + .30), rule * .55 + rim * .8); // the lines are drawn on top, without grain
	o = vec4(c, 1.);
}`;

export const FULL_VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

/** The light in the air behind the cloth, and the shade below it. */
export const GLOW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uAt, uWide; uniform float uStrength, uFloor;
out vec4 o;
${COMMON}
void main(){
	vec2 p = vec2(gl_FragCoord.x, uRes.y * uDot - gl_FragCoord.y) / uDot;
	vec2 d = (p - uAt) / uWide, low = (p - uAt - vec2(0., uWide.y * .62)) / (uWide * vec2(.95, .34));
	float air = exp(-dot(d, d) * 1.7), floor_ = exp(-dot(low, low) * 1.5) * uFloor;
	float b = (air * mix(.30, .40, uDay) + floor_ * mix(.20, .46, uDay)) * uStrength;
	vec3 c = mix(ramp(.10 + b * .92), mix(vec3(.56,.80,.90), vec3(.30,.66,.81), smoothstep(.1, .7, floor_ * uStrength)), uDay);
	float a = mix(smoothstep(.0, .5, b) * .92, b * .62, uDay);
	a *= 1. + grain() * smoothstep(0., .1, floor_ * uStrength) * smoothstep(.75, .2, floor_ * uStrength) * mix(.05, .10, uDay);
	// a touch of chance in the last bit, or the light would show rings
	vec2 even = (vec2(hash(gl_FragCoord.xy + 7.), hash(gl_FragCoord.xy + 91.)) + vec2(hash(gl_FragCoord.xy + 53.), hash(gl_FragCoord.xy + 137.)) - 1.) * 1.6 / 255. * smoothstep(0., .02, a);
	o = vec4(max(c * a + even.x, 0.), max(a + even.y, 0.));
}`;

/** A ball on the cloth; uDeep puts it behind the folds that lie before it. */
export const BALL_VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uBall; uniform float uDeep; out vec2 q;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = c * 3.; vec2 s = uBall.xy + q * uBall.z; gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), uDeep, 1.); }`;
export const BALL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 q; uniform float uHot, uBallSize; out vec4 o;
${COMMON}
void main(){
	float r = length(q), px = 1. / uBallSize;
	float z = sqrt(max(0., 1. - r * r)), l = max(dot(vec3(q, z), normalize(vec3(-.5, -.6, .62))), 0.);
	vec3 body = ramp(mix(mix(.22, .62, uHot), mix(.52, .14, uHot), uDay) + l * .34 + grain(q * uBallSize / GRAIN / uDot, mat2(GRAIN * uDot)) * l * (1. - l) * .16);
	float a = smoothstep(1. + px, 1. - px, r);
	float air = exp(-(r - 1.) * 1.9) * (.34 + .3 * uHot) * smoothstep(3., 1.6, r) * (1. - a) * mix(1., .55, uDay);
	vec3 c = ramp(mix(mix(.40, .70, uHot), .50, uDay));
	o = vec4(body * a + c * air, a + air);
}`;

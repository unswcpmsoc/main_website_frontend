// Light first, grain into the light, colour last: every brightness below gets its specks before
// it is turned into ink, blue, sky and white. That is what makes the glows crumble
// into dots at their edge instead of fading out smoothly.

export const COMMON = `
uniform float uDot, uDay;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// specks that hold still, like the grain of a painting; -1..1. On white they are one and a half to
// three dots wide; at night, where every speck shines, they are as fine as those of a photograph
float grain(){
	vec2 p = gl_FragCoord.xy / uDot * mix(1.9, 1., uDay);
	return (hash(floor(p / 1.5)) + hash(floor(p / 1.5 + .5) + 71.) + hash(floor(p / 2.7) + 19.)) * .6667 - 1.;
}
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

export const POSES = { cloth: 0, wave: 1, hills: 2 } as const;

export const CLOTH_VERTEX = `#version 300 es
precision highp float;
in vec2 aUv;
uniform int uPose; uniform vec4 uBox; uniform float uTime, uYaw; uniform vec4 uHills[6]; // where each hill stands, how high and how wide
out vec3 vN; out vec2 vUv; out float vHigh;
${PROJECT}
vec3 view(vec3 w, float yaw, float pitch){
	float c = cos(yaw), s = sin(yaw); w = vec3(w.x * c + w.z * s, w.y, w.z * c - w.x * s);
	c = cos(pitch); s = sin(pitch);
	return vec3(w.x, -(w.y * c - w.z * s), w.y * s + w.z * c);
}
float wave(float x, float t){ return sin(x * 9.4 + t * .55) * .58 + sin(x * 16.3 - t * .38 + 1.) * .26 + sin(x * 4.1 + t * .2) * .16; }
// p runs from -.5 to .5; w is how high the point lies, 0..1
vec4 shape(vec2 p){
	float t = uTime, h = 0.; vec4 box = uBox;
	if (uPose == ${POSES.wave}){
		float x = box.x + p.x * uRes.x * 1.12;
		return vec4(x, box.y - wave((x - box.x) / box.z + .5, t) * box.w * .5 + p.y * 3.4, 0., .5);
	}
	if (uPose == ${POSES.hills}){
		for (int i = 0; i < 6; i++){
			vec4 k = uHills[i]; if (k.z < .001) continue;
			vec2 l = p - k.xy; float far = dot(l, l);
			h += k.z * exp(-dot(l * vec2(1.05, .8), l) / k.w) * (1. + .13 * sin(atan(l.y, l.x) * 5. + float(i) * 2.) * smoothstep(.0, .9 * k.w, far));
		}
		h += .012 * sin(p.x * 17. + t * .5) * sin(p.y * 13. - t * .4);
		return vec4(vec3(box.xy + vec2(0., box.z * .055), 0.) + view(vec3(p.x * 1.05, h, p.y * .86), 0., .46) * box.z * .82, h * 2.6 + .12);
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
uniform highp int uPose; uniform float uAlpha;
out vec4 o;
${COMMON}
void main(){
	vec3 n = normalize(vN); if (n.z < 0.) n = -n;
	float g = grain(), line = uPose == ${POSES.wave} ? 1. : 0., peaks = uPose == ${POSES.hills} ? 1. : 0.;
	float key = max(dot(n, normalize(vec3(-.55, -.62, .56))), 0.), low = max(dot(n, normalize(vec3(.75, .35, .45))), 0.);
	// lit from the upper left, bright on its heights, dark in its valleys
	float b = -.02 + .62 * key * key + .56 * vHigh + .10 * low;
	b = mix(b, .34 + .5 * smoothstep(0., 1., vUv.x) + .08 * sin(vUv.x * 19.), line);
	b = mix(b, mix(.16, .30, peaks) + b * mix(.84, .72, peaks), uDay * (1. - line)); // on white the shadows stay open
	vec2 cell = vUv * 28., w = max(fwidth(cell), 1e-5), f = abs(fract(cell + .5) - .5) / w;
	float rule = clamp(1.15 - min(f.x, f.y), 0., 1.) * clamp(1.5 - max(w.x, w.y) * 2.2, 0., 1.) * (1. - line);
	vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
	float rim = clamp(1.6 - min(e.x, e.y), 0., 1.) * (1. - line) * (1. - peaks);
	b = mix(b - .42 * max(b - .64, 0.), b, uDay); // at night the heights glow, but keep their colour
	float lit = b + g * (.055 + .075 * smoothstep(.75, .2, b)) * mix(.6, 1., uDay);
	vec3 c = ramp(lit);
	c = mix(c, ramp(lit + .30), rule * .55 + rim * .8);
	// the ground of the peaks crumbles into the page
	vec2 m = abs(vUv - .5) * 2.; float ground = smoothstep(.0, .42, 1. - length(m * m) + g * .16);
	o = vec4(c, 1.) * uAlpha * mix(1., ground, peaks);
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
	float g = grain(), b = (air * mix(.30, .40, uDay) + floor_ * mix(.20, .46, uDay)) * uStrength;
	b *= 1. + g * mix(.85, .16, smoothstep(.05, .45, b)) * mix(.3, 1., uDay);
	vec3 c = mix(ramp(.10 + b * .92), mix(vec3(.56,.80,.90), vec3(.30,.66,.81), smoothstep(.1, .7, floor_ * uStrength)), uDay);
	float a = mix(smoothstep(.0, .5, b) * .92, b * .62, uDay);
	// a touch of chance in the last bit, or the dark would show rings
	float even = (hash(gl_FragCoord.xy + 7.) + hash(gl_FragCoord.xy + 53.) - 1.) * 1.6 / 255. * (1. - uDay);
	o = vec4(max(c * a + even * smoothstep(0., .02, a), 0.), a);
}`;

/** A ball on the wave or on the cloth; uDeep puts it behind the folds that lie before it. */
export const BALL_VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uBall; uniform float uDeep; out vec2 q;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = c * 3.; vec2 s = uBall.xy + q * uBall.z; gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), uDeep, 1.); }`;
export const BALL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 q; uniform float uHot, uBallSize; out vec4 o;
${COMMON}
void main(){
	float r = length(q), g = grain(), px = 1. / uBallSize;
	float z = sqrt(max(0., 1. - r * r)), l = max(dot(vec3(q, z), normalize(vec3(-.5, -.6, .62))), 0.);
	vec3 body = ramp(mix(mix(.22, .62, uHot), mix(.52, .14, uHot), uDay) + l * .34 + g * .06);
	float a = smoothstep(1. + px, 1. - px, r);
	float air = exp(-(r - 1.) * 1.9) * (.34 + .3 * uHot) * (1. + g * .8) * smoothstep(3., 1.6, r) * (1. - a) * mix(1., .55, uDay);
	vec3 c = ramp(mix(mix(.40, .70, uHot), .50, uDay));
	o = vec4(body * a + c * air, a + air);
}`;

/** The flower of folds: a ball of folded sheets that slowly turns inside out, after Lemma's part "Flower of folded sheets". */
export const FLOWER_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uLook; uniform vec3 uBall; uniform float uTime, uAlpha;
out vec4 o;
${COMMON}
float sheet(vec3 x){
	float k = uTime * .16 + 1.; vec3 y = x * 3.1 + vec3(.32, -.21, .17) * k;
	y += .95 * vec3(sin(2.2 * x.y + .5 * k), sin(2.5 * x.z + 1.1 - .4 * k), sin(2. * x.x + 2.3 + .3 * k));
	return dot(sin(y), cos(y.zxy * 1.07 + .6)) - .12;
}
float ball(vec3 x){ vec3 n = x / max(length(x), 1e-3); return 1. + .06 * sin(3.1 * n.x + 2. * n.y + uTime * .11) + .05 * sin(4.3 * n.y - 2.6 * n.z + 1. - uTime * .08); }
float cloth(vec3 x){ return max(abs(sheet(x)) / 6.4 - .008, length(x) - ball(x)); }
void main(){
	vec2 q = (vec2(gl_FragCoord.x, uRes.y * uDot - gl_FragCoord.y) / uDot - uBall.xy) / uBall.z; q.y = -q.y;
	float c = cos(uLook.x), s = sin(uLook.x); mat3 yaw = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
	vec3 eye = yaw * vec3(q * 1.02, 2.6), ray = yaw * normalize(vec3(q * -.10, -1.)), x = eye;
	float b = dot(eye, ray), h = b * b - dot(eye, eye) + 1.26; if (h <= 0.) { o = vec4(0.); return; }
	float z = -b - sqrt(h), far = -b + sqrt(h), near = 9., dot_ = 1. / (uBall.z * uDot); bool hit = false;
	for (int i = 0; i < 110; i++){
		x = eye + ray * z; float d = cloth(x); near = min(near, d);
		if (d < .0022) { hit = true; break; }
		z += clamp(d * .62, .004, .09); if (z > far) break;
	}
	float cover = hit ? 1. : smoothstep(1.6 * dot_, .3 * dot_, near); if (cover <= 0.) { o = vec4(0.); return; }
	const vec2 e = vec2(.006, 0.); float s0 = sheet(x), out_ = length(x) / ball(x);
	vec3 n = normalize(vec3(sheet(x + e.xyy) - s0, sheet(x + e.yxy) - s0, sheet(x + e.yyx) - s0) + 1e-6);
	if (out_ > .985 && abs(s0) / 6.4 < .007) n = normalize(mix(n, normalize(x), .6)); // the cut edge of a sheet
	if (dot(n, ray) > 0.) n = -n;
	vec3 v = n * yaw, X = x * yaw; float g = grain();
	float key = max(dot(v, normalize(vec3(-.55, .62, .56))), 0.), low = max(dot(v, normalize(vec3(.75, -.35, .45))), 0.);
	float graze = pow(1. - clamp(-dot(n, ray), 0., 1.), 2.), edge = smoothstep(.35, 1., out_), deep = smoothstep(-.9, .9, X.z);
	float l = .02 + .50 * key * key + .12 * low + .30 * edge * (.4 + .6 * deep) + .20 * graze * edge + .10 * deep;
	l = mix(l, .14 + l * .92, uDay);
	vec2 uv = vec2(atan(x.y + .3 * x.z, x.x), acos(clamp(x.z / max(length(x), 1e-3), -1., 1.))) * vec2(15., 17.) + 1.2 * x.xy;
	vec2 w = clamp(fwidth(uv), vec2(1e-4), vec2(.35)), f = clamp(1.2 - (.5 - abs(fract(uv) - .5)) / w, 0., 1.);
	float net = max(f.x, f.y) * smoothstep(.34, .10, max(w.x, w.y)), lit = l + g * (.055 + .075 * smoothstep(.75, .2, l));
	o = vec4(mix(ramp(lit), ramp(lit + .30), net * .42 * (.35 + .65 * edge)), 1.) * cover * uAlpha;
}`;

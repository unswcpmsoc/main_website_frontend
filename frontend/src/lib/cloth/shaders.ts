// Light first, grain into the light, colour last: every brightness below gets its specks before
// it is turned into ink, blue, sky and white. That is what makes the glows crumble
// into dots at their edge instead of fading out smoothly.

const COMMON = `
uniform float uDot, uDay;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// specks one and a half to three dots wide that hold still, like the grain of a painting; -1..1
float grain(){
	vec2 p = gl_FragCoord.xy / uDot;
	return (hash(floor(p / 1.5)) + hash(floor(p / 1.5 + .5) + 71.) + hash(floor(p / 2.7) + 19.)) * .6667 - 1.;
}
vec3 ramp(float x){
	x = clamp(x, 0., 1.);
	// night ink, deep blue, the blue of the society's logo (#2079a1), sky, white
	vec3 a = mix(vec3(.022,.066,.094), vec3(.040,.250,.360), uDay);
	vec3 b = mix(vec3(.035,.185,.270), vec3(.075,.375,.520), uDay);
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

export const POSES = { cloth: 0, wave: 1, hills: 2, square: 3, saddle: 4 } as const;

export const CLOTH_VERTEX = `#version 300 es
precision highp float;
in vec2 aUv;
uniform int uA, uB; uniform vec4 uBoxA, uBoxB; uniform float uMix, uTime, uYaw; uniform vec2 uLift;
out vec3 vN; out vec2 vUv; out float vHigh, vLine, vFold;
${PROJECT}
vec3 view(vec3 w, float yaw, float pitch){
	float c = cos(yaw), s = sin(yaw); w = vec3(w.x * c + w.z * s, w.y, w.z * c - w.x * s);
	c = cos(pitch); s = sin(pitch);
	return vec3(w.x, -(w.y * c - w.z * s), w.y * s + w.z * c);
}
float wave(float x, float t){ return sin(x * 9.4 + t * .55) * .58 + sin(x * 16.3 - t * .38 + 1.) * .26 + sin(x * 4.1 + t * .2) * .16; }
// one pose of the cloth; p runs from -.5 to .5; w is how high the point lies, 0..1
vec4 shape(int pose, vec2 p, vec4 box){
	float t = uTime, h = 0.;
	if (pose == ${POSES.wave}){
		float x = box.x + p.x * uRes.x * 1.12;
		return vec4(x, box.y - wave((x - box.x) / box.z + .5, t) * box.w * .5 + p.y * 3.4, 0., .5);
	}
	if (pose == ${POSES.hills}){
		vec2 l = p - vec2(-.24, -.05), r = p - vec2(.24, -.05);
		float a = exp(-dot(l * vec2(1.05, .8), l) / .0135) * (1. + .13 * sin(atan(l.y, l.x) * 5.) * smoothstep(.0, .012, dot(l, l))), b = exp(-dot(r * vec2(1.05, .8), r) / .0135) * (1. + .13 * sin(atan(r.y, r.x) * 5. + 2.) * smoothstep(.0, .012, dot(r, r)));
		h = a * (.27 + .1 * uLift.x) + b * (.27 + .1 * uLift.y) + .012 * sin(p.x * 17. + t * .5) * sin(p.y * 13. - t * .4);
		return vec4(vec3(box.xy + vec2(0., box.z * .055), 0.) + view(vec3(p.x * 1.05, h, p.y * .86), 0., .46) * box.z * .82, h * 2.6 + .12 + (a * uLift.x + b * uLift.y) * .25);
	}
	if (pose == ${POSES.square}){
		vec2 d = vec2(p.x + p.y, p.y - p.x) * .70711;
		return vec4(vec3(box.xy, 0.) + view(vec3(d.x, 0., d.y), uYaw, .42) * box.z * .78, .5);
	}
	if (pose == ${POSES.saddle}){
		h = (p.x * p.x - p.y * p.y) * 1.25 + .02 * sin(p.x * 9. + t * .6);
		return vec4(vec3(box.xy, 0.) + view(vec3(p.x, h, p.y), .62 + .22 * sin(t * .16), .52) * box.z, .5 + h * 1.5);
	}
	h = .085 * sin(p.x * 6.4 + p.y * 2.3 + t * .52) + .062 * sin(p.y * 7.6 - p.x * 2.1 - t * .43 + 1.2) + .036 * sin((p.x + p.y) * 11.5 + t * .67) + .02 * sin(p.x * 15. - p.y * 9. - t * .5);
	return vec4(vec3(box.xy, 0.) + view(vec3(p.x, h, p.y), .74 + .05 * sin(t * .13), .68) * box.z * .86, .42 + h * 2.7);
}
vec4 place(vec2 p){
	// the change runs through the cloth from one side to the other
	float m = clamp(uMix * 1.35 - .35 * (p.x + .5), 0., 1.); m = m * m * (3. - 2. * m);
	vec4 q = m <= 0. ? shape(uA, p, uBoxA) : m >= 1. ? shape(uB, p, uBoxB) : mix(shape(uA, p, uBoxA), shape(uB, p, uBoxB), m);
	float d = ripple(q.xy); q.y -= d * .75; q.z += d; q.w += d * .006;
	return q;
}
void main(){
	vec2 p = aUv - .5; const float E = .004;
	vec4 q = place(p), r = place(p + vec2(E, 0.)), s = place(p + vec2(0., E));
	vN = cross(r.xyz - q.xyz, s.xyz - q.xyz); vUv = aUv; vHigh = q.w; vFold = 0.;
	float m = clamp(uMix * 1.35 - .35 * aUv.x, 0., 1.);
	vLine = (uA == 1 ? 1. - m : 0.) + (uB == 1 ? m : 0.);
	gl_Position = project(q.xyz);
}`;

export const CRANE_VERTEX = `#version 300 es
precision highp float;
in vec3 aP; in vec3 aN; in vec3 aInfo;
out vec3 vN; out vec2 vUv; out float vHigh, vLine, vFold;
${PROJECT}
void main(){ vN = aN; vUv = aInfo.xy; vFold = aInfo.z; vHigh = .5; vLine = 0.; gl_Position = project(aP); }`;

export const CLOTH_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vN; in vec2 vUv; in float vHigh, vLine, vFold;
uniform float uPaper, uAlpha; uniform sampler2D uCircuit;
out vec4 o;
${COMMON}
void main(){
	vec3 n = normalize(vN); if (n.z < 0.) n = -n;
	float g = grain();
	float key = max(dot(n, normalize(vec3(-.55, -.62, .56))), 0.), low = max(dot(n, normalize(vec3(.75, .35, .45))), 0.);
	// the cloth: lit from the upper left, warm on its heights, dark in its valleys
	float b = -.02 + .62 * key * key + .56 * vHigh + .10 * low;
	b = mix(b, .34 + .5 * smoothstep(0., 1., vUv.x) + .08 * sin(vUv.x * 19.), vLine);
	vec2 cell = vUv * 28., w = max(fwidth(cell), 1e-5), f = abs(fract(cell + .5) - .5) / w;
	float rule = clamp(1.15 - min(f.x, f.y), 0., 1.) * clamp(1.5 - max(w.x, w.y) * 2.2, 0., 1.) * (1. - vLine);
	vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
	float rim = clamp(1.6 - min(e.x, e.y), 0., 1.) * (1. - vLine);
	float lit = b + g * (.055 + .075 * smoothstep(.75, .2, b));
	vec3 cloth = ramp(lit);
	cloth = mix(cloth, ramp(lit + .30), rule * .55 + rim * .8);
	// the paper of the crane: white, blue towards the creases, printed with circuits
	float shade = .50 + .40 * key + .22 * low + g * .05;
	float deep = clamp(vFold * vFold * .95 + (.62 - shade) * 1.1 + g * .10 * smoothstep(0., .5, vFold), 0., 1.);
	vec3 paper = mix(mix(vec3(.965,.982,.992), vec3(.800,.905,.955), uDay), mix(vec3(.58,.81,.91), vec3(.46,.74,.87), uDay), smoothstep(0., .45, deep));
	paper = mix(paper, vec3(.085,.400,.555), smoothstep(.40, 1., deep)) * (.74 + .33 * shade);
	paper = mix(paper, paper * vec3(.70,.85,.93), rule * .5);
	paper = mix(paper, vec3(.04,.20,.29), texture(uCircuit, vUv).r * .72);
	o = vec4(mix(cloth, paper, uPaper), 1.) * uAlpha;
}`;

export const FULL_VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

/** The light in the air behind the cloth, and the shade below it. */
export const GLOW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uAt, uWide; uniform float uStrength;
out vec4 o;
${COMMON}
void main(){
	vec2 p = vec2(gl_FragCoord.x, uRes.y * uDot - gl_FragCoord.y) / uDot;
	vec2 d = (p - uAt) / uWide, low = (p - uAt - vec2(0., uWide.y * .62)) / (uWide * vec2(.95, .34));
	float air = exp(-dot(d, d) * 1.7), floor_ = exp(-dot(low, low) * 1.5);
	float g = grain(), b = (air * .40 + floor_ * .46) * uStrength;
	b *= 1. + g * mix(.85, .16, smoothstep(.05, .45, b));
	vec3 c = mix(ramp(.10 + b * .92), mix(vec3(.56,.80,.90), vec3(.30,.66,.81), smoothstep(.1, .7, floor_ * uStrength)), uDay);
	float a = mix(smoothstep(.0, .5, b) * .92, b * .62, uDay);
	o = vec4(c * a, a);
}`;

/** A ball that rides on the wave. */
export const BALL_VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uBall; out vec2 q;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; q = c * 3.; vec2 s = uBall.xy + q * uBall.z; gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), 0., 1.); }`;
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

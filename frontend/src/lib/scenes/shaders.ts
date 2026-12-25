// The painted pictures. All of them follow one rule of the films they are modelled on: work out how
// bright a place is, stir specks into that light, and only then turn light into colour. Glows
// therefore crumble into dots at their edge instead of fading smoothly.

export const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uT, uPx;
uniform vec3 uPtr;
out vec4 o;

float h21(vec2 p){
	uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u);
	uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
	return float(n) * (1. / 4294967295.);
}
float vn(vec2 p){
	vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
	return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
	float a = .5, s = 0.;
	for (int i = 0; i < 5; i++){ s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= .5; }
	return s;
}
// specks about two dots wide that hold still, like grain in a painted set; centred on 0
float speck(){ vec2 p = gl_FragCoord.xy / uPx; return (vn(p * .72) + vn(p * 1.05 + 91.) + h21(p + 400.) * .6 - 1.3) * 1.15; }
// a light with specks stirred in: most where it falls off, clipped in the dark
float lit(float l, float s, float k){ l = clamp(l, 0., 1.); return clamp(l + s * k * sqrt(l * (1.06 - l)), 0., 1.); }
vec3 ramp(float l){
	vec3 c = mix(vec3(.050, .036, .115), vec3(.120, .095, .420), smoothstep(0., .22, l));
	c = mix(c, vec3(.360, .190, .860), smoothstep(.2, .42, l));
	c = mix(c, vec3(.800, .310, .840), smoothstep(.4, .6, l));
	c = mix(c, vec3(1., .500, .430), smoothstep(.58, .78, l));
	return mix(c, vec3(1., .930, .820), smoothstep(.76, 1., l));
}
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

/** Dark ground between two lights: an arc of lilac from above, a peach glow from below. */
export const TWO_LIGHTS = `
void main(){
	vec2 u = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y; float s = speck();
	vec2 p = vec2((u.x - .5) * min(a, 2.2), u.y);
	float top = exp(-max(0., length((p - vec2(.05, 3.72)) * vec2(1., 1.)) - 2.74) * 6.5) * .80;
	float low = 1. - smoothstep(.0, .46, length((p - vec2(.42, -.74)) * vec2(.62, 1.)) - .56);
	vec3 c = vec3(.052, .038, .105) + .012 * s;
	c = mix(c, vec3(.13, .10, .42), lit(top * 1.1, s, .55));
	c = mix(c, vec3(.60, .47, .93), lit(top * top * 1.9, s, .5));
	float g = lit(low * low * .95, s, .42);
	c = mix(c, vec3(.35, .12, .45), lit(low, s, .5) * .8);
	c = mix(c, vec3(.98, .56, .50), g);
	c = mix(c, vec3(1., .80, .66), g * g * .75);
	o = vec4(c, 1.);
}`;

/** The dish of light in which the coming weeks go round. */
export const DISH = `
uniform float uLow, uSide;
void main(){
	vec2 p = (gl_FragCoord.xy - uRes * vec2(uSide, uLow)) / (uRes.y * .5) / min(1., uRes.x / uRes.y * 1.12);
	float s = speck(), R = .74, q = .30;
	vec2 e = vec2(p.x, p.y / q); float r = length(e) / R, a = atan(e.y, e.x);
	vec3 c = vec3(.050, .034, .098) + .010 * s;
	float far = exp(-dot(p - vec2(0., .3), p - vec2(0., .3)) * 1.3);
	c = mix(c, vec3(.18, .08, .40), lit(far * .55, s, .5));
	// curtains of light stand on the rim, the far one behind the dish and the near one before it
	float x = clamp(p.x / R, -1., 1.), w = sqrt(1. - x * x) * R * q, inside = smoothstep(1.02, .97, abs(p.x) / R);
	float drift = uT * .10, veil = 0.;
	for (int i = 0; i < 2; i++){
		float side = i == 0 ? 1. : -1., y = p.y - w * side, ang = asin(x) * side;
		float n = fbm(vec2(ang * 2.6 + drift * side + 9. * side, p.y * .7 - uT * .10)) * 1.5 - .28;
		float fold = .55 + .45 * vn(vec2(ang * 13. - drift * 3., 3.));
		veil += smoothstep(-.012, .05, y) * exp(-max(y, 0.) * (2.1 + 1.6 * vn(vec2(ang * 5. + drift, 7.)))) * max(n, 0.) * fold * inside * (i == 0 ? .85 : .62);
	}
	float edge = smoothstep(.88, 1.02, abs(x)) * inside; veil *= 1. + edge * .8;
	float v = lit(veil * .92, s, .42);
	c = mix(c, vec3(.42, .14, .62), clamp(v * 1.9, 0., 1.));
	c = mix(c, vec3(.92, .42, .80), clamp(v * v * 2.4, 0., 1.));
	// the dish itself
	float on = smoothstep(1.012, .992, r);
	float body = .56 + .30 * exp(-r * r * 3.) - .20 * smoothstep(.2, .95, r) + .20 * (fbm(e * 1.8 + drift) - .5) + .30 * smoothstep(.90, 1., r);
	vec3 d = mix(vec3(.50, .18, .72), vec3(.93, .46, .80), smoothstep(.25, .6, lit(body, s, .34)));
	d = mix(d, vec3(1., .90, .93), smoothstep(.55, .95, lit(body, s, .34)));
	float line = 0., px = fwidth(r);
	for (int k = 1; k <= 5; k++){ float b = abs(r - float(k) * .165) ; line += smoothstep(px * 1.4, 0., b) * .75 + exp(-b * 46.) * .22; }
	float turn = .5 + .5 * cos(a * 2. - uT * .22 + r * 5.);
	d += vec3(.42, .34, .30) * line * (.45 + .55 * turn);
	c = mix(c, d, on * .95);
	c += vec3(1., .62, .86) * (exp(-abs(r - 1.) * 26.) * .42 + exp(-max(r - 1., 0.) * 6.) * .16 * (1. - on));
	c += vec3(.85, .30, .80) * lit(veil * .55, s, .5) * on * .22;
	o = vec4(c, 1.);
}`;

/** Evening mountains with a low sun, a set for the two climbs. */
export const EVENING = `
uniform vec3 uSun; uniform float uShift, uHigh;
float ridge(float x, float k, float seed){ return fbm(vec2(x * k + seed, seed * 1.7)) + .28 * abs(vn(vec2(x * k * 2.3 + seed, 4.)) - .5); }
void main(){
	vec2 u = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y, s = speck();
	float X = u.x * a + uShift; vec2 sun = vec2(uSun.x * a, uSun.y);
	float d = length(vec2(u.x * a, u.y) - sun);
	vec3 c = mix(vec3(.95, .52, .44), vec3(.52, .26, .55), smoothstep(uHigh, uHigh + .24, u.y + .035 * s));
	c = mix(c, vec3(.155, .115, .36), smoothstep(uHigh + .18, uHigh + .5, u.y + .035 * s));
	c = mix(c, vec3(.065, .045, .16), smoothstep(uHigh + .42, 1.12, u.y + .03 * s));
	float glow = uSun.z * exp(-d * 2.9);
	c = mix(c, vec3(1., .66, .50), lit(glow * .95, s, .4));
	c = mix(c, vec3(1., .93, .80), lit(uSun.z * exp(-max(d - .075, 0.) * 11.) * .98, s, .4));
	vec2 g = floor(gl_FragCoord.xy / uPx / 34.), f = gl_FragCoord.xy / uPx - (g + .2 + .6 * vec2(h21(g + 5.), h21(g + 77.))) * 34.;
	float on = step(.80, h21(g + 11.)) * smoothstep(uHigh + .24, uHigh + .5, u.y);
	c += on * exp(-dot(f, f) * 1.1) * (.45 + .55 * sin(uT * (.5 + h21(g)) + 40. * h21(g + 3.))) * vec3(.95, .88, 1.);
	for (int i = 0; i < 5; i++){
		float n = float(i), k = .85 + n * .42, y = uHigh + .05 - n * .072 + (ridge(X + n * .8 + uPtr.x * uPtr.z * .012 * n, k, 3. + n * 9.1) - .52) * (.34 + .03 * n);
		float in_ = smoothstep(.0022, -.0022, u.y - y);
		vec3 m = mix(vec3(.56, .28, .47), vec3(.075, .050, .135), pow(n / 4., .62));
		float up = clamp((u.y - y + .34) / .34, 0., 1.);
		float slope = smoothstep(.40, .70, fbm(vec2(X * k * 7. + u.y * 5., u.y * 9. + n * 5.)));
		m += vec3(.30, .15, .20) * lit(up * up * .5 * (1. - n * .17) * (.45 + .8 * slope), s, .5);
		m += vec3(.55, .28, .18) * exp(-d * 2.6) * uSun.z * .5 * (1. - n * .14);
		m = mix(m, vec3(.62, .33, .50), (1. - up) * .22 * (1. - n * .2));
		c = mix(c, m + .016 * s, in_);
	}
	o = vec4(c, 1.);
}`;

/** The burning ring of a black hole; the page speaks from its middle. */
export const HOLE = `
uniform vec2 uAt; uniform vec2 uRing;
void main(){
	vec2 P = gl_FragCoord.xy / uPx, C = uAt * uRes / uPx; float s = speck();
	vec2 q = (P - C) / uRing; float r = length(q), a = atan(q.y, q.x);
	vec3 c = vec3(.045, .028, .085) + .010 * s;
	float haze = fbm(q * .9 + .8 * vec2(cos(a), sin(a)) + .7 * fbm(q * 1.2 + uT * .02) + 5.);
	c = mix(c, vec3(.24, .08, .46), lit(exp(-max(r - 1., 0.) * .62) * (.35 + haze), s, .5));
	c = mix(c, vec3(.10, .12, .58), lit(exp(-max(r - 1., 0.) * 1.1) * smoothstep(.35, 1., sin(a + 2.3 + uT * .05)) * .75, s, .5));
	// circles that sink towards the hole
	for (int i = 0; i < 4; i++){
		float f = fract(float(i) / 4. - uT * .035), k = 1.15 + f * 1.9;
		float b = abs(length(q - vec2(0., .10 * f)) - k), w = fwidth(r);
		c += vec3(.75, .70, 1.) * smoothstep(w * 1.3, 0., b) * .34 * sin(f * 3.14) * smoothstep(-.5, .8, sin(a));
	}
	// stars behind it are drawn out into bows
	for (int i = 0; i < 3; i++){
		float n = float(i), step_ = .17 + .05 * n, row = floor(r / step_ + n * .4), turn = a + uT * (.09 / (.4 + row * step_)) + h21(vec2(row, n + 9.)) * 6.28;
		float many = floor(5. + row * 2.5), cell = floor(turn / 6.2832 * many), id = h21(vec2(cell + 40., row * 7. + n * 31.));
		float along = fract(turn / 6.2832 * many) - .5, across = (fract(r / step_ + n * .4) - .5) * step_;
		float size = .06 + .20 * h21(vec2(cell, row + 13.)), len = smoothstep(size, 0., abs(along)), thick = (.0045 + .011 * id * id) * (.35 + len);
		float bow = smoothstep(thick, 0., abs(across)) * len * step(.62, id) * smoothstep(1.35, 1.6, r);
		vec3 ink = id > .92 ? vec3(1., .96, .98) : id > .80 ? vec3(1., .74, .42) : vec3(1., .40, .46);
		c += ink * bow * 1.05;
	}
	// the ring: broad and dazzling above, a glassy wire below
	float up = .5 + .5 * sin(a), n1 = fbm(vec2(cos(a), sin(a)) * 2.2 + vec2(uT * .16, -uT * .11)), n2 = fbm(vec2(cos(a), sin(a)) * 6. + r * 3. - uT * .22);
	float rr = r + (n1 - .5) * .10, wide = mix(.045, .20, up * up) * (.7 + .7 * n1);
	float ring = exp(-pow(max(rr - 1., 0.) / (wide * 1.1), 1.25) * 1.5) * smoothstep(1. - wide * .62, 1. + .02, rr);
	float wire = exp(-abs(rr - 1.015) * 70.) * .8;
	float tail = exp(-pow(abs(q.y + .06) * 7., 1.4)) * exp(-max(q.x - 1., 0.) * 2.6) * smoothstep(.9, 1.05, q.x) * (.6 + .6 * n2);
	float dark = smoothstep(1.01, .86, rr);
	vec3 in_ = vec3(.052, .032, .105) + vec3(.16, .06, .34) * lit(exp(-max(1. - r, 0.) * 5.) * .9, s, .5) + vec3(.35, .05, .12) * exp(-pow((q.x - .52 + .05 * sin(uT * .3)) * 9., 2.)) * smoothstep(-.9, .5, q.y) * .22;
	c = mix(c, in_ + .010 * s, dark);
	float L = lit((ring * (.72 + .5 * n2) + wire + tail * .7), s, .40);
	vec3 f = mix(vec3(.36, .16, .86), vec3(.95, .62, .92), smoothstep(.12, .5, L)); f = mix(f, vec3(1., .97, .98), smoothstep(.45, .8, L));
	c = mix(c, f, smoothstep(.03, .42, L));
	c += vec3(.55, .30, .95) * exp(-abs(rr - 1.) * 5.) * .30;
	o = vec4(c, 1.);
}`;

/** Clouds of silk, with two round tubes that run through them as waves. */
export const SILK = `
uniform float uWaves, uDeep;
void main(){
	vec2 u = gl_FragCoord.xy / uRes; float a = min(uRes.x / uRes.y, 6.), s = speck(), t = uT * .06;
	vec2 p = vec2(u.x * a * .55, u.y * 1.5);
	vec2 w = vec2(fbm(p * vec2(.7, 1.6) + t), fbm(p * vec2(.6, 1.9) + 7. - t * .8));
	w += .16 * uPtr.z * exp(-dot(u - uPtr.xy * .5 - .5, (u - uPtr.xy * .5 - .5) * vec2(a, 1.)) * 9.);
	float L = fbm(vec2(p.x * .5 + w.x * 1.2, p.y * 2.1 + w.y * 2.6 - w.x * .9) + t * .5);
	float M = fbm(vec2(p.x * .4 - w.y, p.y * 1.7 + w.x * 2.2) + 21.);
	L = clamp((L - .24) * 1.9, 0., 1.);
	vec3 c = mix(vec3(.20, .14, .66), vec3(.62, .28, .90), smoothstep(.15, .5, L + .10 * s));
	c = mix(c, vec3(.94, .48, .86), smoothstep(.42, .72, L + .10 * s));
	c = mix(c, vec3(.98, .88, .93), smoothstep(.72, .96, L + .08 * s));
	c = mix(c, vec3(1., .54, .42), smoothstep(.60, .82, M + .06 * s) * .8);
	c *= mix(vec3(1.), vec3(.20, .15, .30), uDeep * (.22 + .78 * (a < 1. ? smoothstep(.38, .56, u.y) : smoothstep(.80, .22, u.x))));
	if (uWaves > .5){
		for (int i = 0; i < 2; i++){
			float n = float(i), k = 4.2 + n * .7, ph = uT * (.32 - .56 * n) + n * 2., x = u.x * a, amp = .27 - .05 * n;
			float y = (a < 1. ? .24 : .5) + amp * (a < 1. ? .5 : 1.) * sin(x * k + ph), dy = amp * (a < 1. ? .5 : 1.) * k * cos(x * k + ph), d = (u.y - y) / sqrt(1. + dy * dy), R = .030;
			float z = sqrt(max(0., 1. - d * d / R / R)), here = smoothstep(R, R - .004, abs(d)) * smoothstep(.15, .55, fbm(vec2(x * .9 + n * 5. + t, 2.)) + .06);
			vec3 b = mix(vec3(.16, .08, .56), vec3(.70, .45, .98), clamp(.25 + .75 * z * (.5 + d / R * .5) + .12 * s, 0., 1.)) + .5 * pow(max(0., z * .8 + d / R * .5), 9.);
			c = mix(c, b, here * .85 * (a < 1. ? 1. : smoothstep(.34, .60, u.x)));
		}
	}
	o = vec4(c, 1.);
}`;

/** A spiral galaxy seen aslant, strewn from specks. */
export const GALAXY = `
void main(){
	vec2 p = (gl_FragCoord.xy - uRes * vec2(.76, .60)) / (min(uRes.y, uRes.x * .8) * 1.05); float s = speck();
	p = rot(-.32) * p; p += uPtr.xy * uPtr.z * vec2(.010, .006); p.y *= 2.1;
	float r = length(p), a = atan(p.y, p.x);
	float swirl = a + 2.35 * log(r + .035) - uT * .045;
	float n = fbm(vec2(cos(a - uT * .045), sin(a - uT * .045)) * r * 9. + 4.);
	float arm = pow(.5 + .5 * cos(2. * swirl + (n - .5) * 2.6), 2.2), minor = pow(.5 + .5 * cos(4. * swirl + 1.5 + n * 3.), 4.) * .35;
	float body = exp(-r * 2.3) * (.16 + arm + minor) * (.55 + .9 * n) + exp(-r * r * 60.) * .95 + exp(-r * 9.) * .45;
	float dust = smoothstep(.45, .75, fbm(vec2(swirl * 1.4, r * 9.)) * (.6 + .6 * arm)) * smoothstep(.08, .3, r) * exp(-r * 1.4);
	float L = lit(body * 1.12 * (1. - .62 * dust), s, .74);
	vec3 c = ramp(L * .98);
	vec2 q = gl_FragCoord.xy / uPx;
	for (int i = 0; i < 3; i++){
		float k = float(i), z = 13. + 23. * k; vec2 g = floor(q / z), f = q - (g + .15 + .7 * vec2(h21(g + 5. + k * 50.), h21(g + 90. + k * 50.))) * z;
		float id = h21(g + 300. + k * 9.); float b = step(.80 - .22 * clamp(body, 0., 1.), id) * exp(-dot(f, f) * (1.5 - .35 * k));
		c += b * mix(vec3(1., .72, .66), vec3(.80, .84, 1.), h21(g + 7.)) * (.35 + .65 * (.5 + .5 * sin(uT * .9 * id + id * 60.))) * (.45 + .3 * k);
	}
	o = vec4(c, 1.);
}`;

/** The stage of the weekly talks: a room ruled in squares behind heavy drapes. */
export const THEATRE = `
uniform float uOpen;
float ruled(vec2 g){ vec2 f = abs(fract(g + .5) - .5) / max(fwidth(g), 1e-4); return clamp(1.15 - min(f.x, f.y), 0., 1.) * clamp(1.4 - max(fwidth(g).x, fwidth(g).y) * 1.6, 0., 1.); }
void main(){
	vec2 p = (gl_FragCoord.xy - uRes * .5) / uRes.y; float A = uRes.x / uRes.y, s = speck(), H = A * .5;
	p += uPtr.xy * uPtr.z * vec2(.004, .002);
	// the room
	vec2 back = vec2(min(H * .52, .92), .20), v = p - vec2(0., .06); vec2 q = abs(v) / back; float m = max(q.x, q.y), d = 1. / max(m, 1.);
	vec2 g; float shade;
	if (m <= 1.){ g = v * 15.; shade = .74; }
	else if (q.y > q.x){ g = vec2(v.x * d * 15., d * 9.); shade = v.y < 0. ? .62 * d + .16 : .30 * d; }
	else { g = vec2(d * 9., v.y * d * 15.); shade = .44 * d + .08; }
	float spot = exp(-dot((p - vec2(0., .02)) * vec2(1.25 / max(back.x * 1.7, .5), 2.0), (p - vec2(0., .02)) * vec2(1.25 / max(back.x * 1.7, .5), 2.0)) * 1.9);
	float L = lit(shade * .36 + spot * .40, s, .34);
	vec3 c = mix(vec3(.10, .06, .33), vec3(.40, .28, .93), smoothstep(.05, .5, L)); c = mix(c, vec3(.80, .60, 1.), smoothstep(.42, .85, L));
	c += vec3(.62, .55, 1.) * ruled(g) * (.10 + .26 * spot);
	// drapes, gathered to both sides
	float gone = uOpen * uOpen * (3. - 2. * uOpen), side = abs(p.x), y = p.y + .5;
	float hang = mix(-.02, H * .60 + .06 * sin(y * 2.6 + .6) + .10 * smoothstep(.55, 1., y) * -1.6, gone);
	hang += .006 * sin(uT * .7 + y * 4. + sign(p.x));
	float in_ = smoothstep(-.004, .004, side - hang);
	float w = (side - hang) / max(H - hang, .05), fold = sin(w * 26. + .8 * sin(y * 2. + uT * .25) + 3. * vn(vec2(w * 5., 1. + sign(p.x)))), l2 = .34 + .30 * fold + .10 * fold * fold;
	l2 *= .5 + .6 * smoothstep(1.2, .0, w) + .25 * smoothstep(0., .5, y);
	l2 += .30 * exp(-w * 16.) * gone;
	vec3 k = mix(vec3(.060, .025, .120), vec3(.36, .10, .56), lit(l2, s, .42)); k = mix(k, vec3(.72, .30, .80), smoothstep(.62, 1., lit(l2, s, .4)) * .8);
	vec2 st = floor(gl_FragCoord.xy / uPx / 26.), sf = gl_FragCoord.xy / uPx - (st + .2 + .6 * vec2(h21(st + 1.), h21(st + 8.))) * 26.;
	k += step(.86, h21(st + 60.)) * exp(-dot(sf, sf) * .9) * vec3(.9, .8, 1.) * .55;
	c = mix(c * (1. - .5 * smoothstep(.10, 0., hang - side) * gone), k, in_);
	// the valance in scallops above, the edge of the stage below
	float sc = abs(sin(p.x / H * 3.14159 * 2.5)), vy = .365 + .055 * (1. - sc) + .02 * smoothstep(.3, 1., abs(p.x) / H) - .02;
	float vf = .5 + .5 * sin((p.x / H) * 60. + sc * 5.);
	c = mix(c, mix(vec3(.055, .025, .13), vec3(.40, .13, .58), lit(.16 + .34 * vf * smoothstep(.5, vy, p.y) + .28 * smoothstep(.02, 0., p.y - vy), s, .4)), smoothstep(-.003, .003, p.y - vy));
	c = mix(c, vec3(.045, .025, .10) + vec3(.55, .30, .85) * exp(-abs(p.y + .432) * 160.) * .8 + .010 * s, smoothstep(-.430, -.436, p.y));
	o = vec4(c, 1.);
}`;

/** Flight through an endless lattice of rods and balls. */
export const LATTICE = `
void main(){
	vec2 p = (gl_FragCoord.xy - .5 * uRes) / min(uRes.y, uRes.x * .6); float s = speck();
	vec3 ro = vec3(.5, .5, uT * .16), rd = normalize(vec3(p, 1.05));
	float yaw = .34 + .12 * sin(uT * .06) + uPtr.x * uPtr.z * .10, pit = -.20 + uPtr.y * uPtr.z * .06;
	rd.yz = rot(pit) * rd.yz; rd.xz = rot(yaw) * rd.xz;
	float t = .05, glow = 0.; vec3 c = vec3(0.); float hit = 0.;
	for (int i = 0; i < 64; i++){
		vec3 q = abs(fract(ro + rd * t) - .5); q = .5 - q; // distance to the nearest line of the lattice
		float rods = min(min(length(q.xy), length(q.yz)), length(q.xz)) - .010, ball = length(q) - .052, d = min(rods, ball);
		glow += exp(-max(rods, 0.) * 42.) * .012 * exp(-t * .28);
		if (d < .0016 * t + .0006){ hit = 1.; float fade = exp(-t * .30);
vec3 v = fract(ro + rd * t) - .5, e = v - sign(v) * .5; float yz = length(e.yz), xz = length(e.xz), xy = length(e.xy);
			if (rods <= ball) e *= yz < xz && yz < xy ? vec3(0., 1., 1.) : xz < xy ? vec3(1., 0., 1.) : vec3(1., 1., 0.);
			vec3 n = normalize(e);
			float l = .20 + .62 * max(dot(n, normalize(vec3(-.4, .75, -.6))), 0.) + .28 * pow(1. - abs(dot(n, rd)), 3.);
			c = (ball < rods ? mix(vec3(.42, .05, .16), vec3(1., .42, .36), lit(l, s, .4)) : mix(vec3(.45, .16, .55), vec3(1., .62, .84), lit(l, s, .4))) * fade; break; }
		t += d * .9; if (t > 11.) break;
	}
	vec3 g = mix(vec3(.060, .036, .125), vec3(.22, .09, .40), lit(exp(-dot(p, p) * 1.1) * .6, s, .5));
	o = vec4(g * (hit > .5 ? 1. - exp(-t * .30) : 1.) + c + vec3(.75, .28, .66) * glow + .008 * s, 1.);
}`;

export const PICTURES = { twoLights: TWO_LIGHTS, dish: DISH, evening: EVENING, hole: HOLE, silk: SILK, galaxy: GALAXY, theatre: THEATRE, lattice: LATTICE };
export type PictureName = keyof typeof PICTURES;

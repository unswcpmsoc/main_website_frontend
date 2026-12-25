import type { Draw } from './stage';
import { FULL, open, program } from './gl';
import { COMMON, TWO_LIGHTS } from './shaders';

// The hero: a ruled cloth (a surface, bent through space) that heaves between two lights.
// It bulges towards the pointer. The net and the shading come from the same surface, so every
// line lies exactly where the cloth is.

const N = 168;

const SHAPE = `
uniform float uT, uAspect, uTurn, uSize; uniform vec3 uPtr; uniform vec2 uAt, uPoke;
float wave(vec2 p){
	float t = uT * .42;
	float h = .34 * sin(p.x * 2.3 + t + .9 * sin(p.y * 1.7 - t * .6));
	h += .25 * sin(p.y * 3.1 - t * .8 + 1.1 * sin(p.x * 1.9 + t * .5));
	h += .13 * sin((p.x + p.y) * 4.3 + t * 1.3) * (.6 + .4 * sin(p.x * 1.3 - t * .4));
	h += .06 * sin(p.x * 8.1 - p.y * 5.2 + t * 1.6);
	vec2 d = p - uPoke; h += uPtr.z * .42 * exp(-dot(d, d) * 5.5);
	return h;
}
`;

const VERTEX = `#version 300 es
precision highp float;
in vec2 aP; out vec2 vP; out vec3 vN; out float vH, vZ;
${SHAPE}
mat3 view(){
	float a = uTurn, b = -1.02; float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
	return mat3(1., 0., 0., 0., cb, sb, 0., -sb, cb) * mat3(ca, sa, 0., -sa, ca, 0., 0., 0., 1.);
}
void main(){
	float e = .012, h = wave(aP), hx = wave(aP + vec2(e, 0.)), hy = wave(aP + vec2(0., e));
	vec2 s = aP + .05 * vec2(sin(aP.y * 3. + uT * .3), sin(aP.x * 2.6 - uT * .27));
	vec3 n = normalize(vec3(-(hx - h) / e, -(hy - h) / e, 1.));
	mat3 V = view(); vec3 q = V * vec3(s, h) ; q.z -= 4.2;
	vP = aP; vN = V * n; vH = h; vZ = -q.z;
	float f = 2.55 * uSize;
	gl_Position = vec4(q.x * f / uAspect + uAt.x * vZ, q.y * f + uAt.y * vZ, (-q.z - 2.) / 5. * vZ, vZ);
}`;

const FRAGMENT = `
in vec2 vP; in vec3 vN; in float vH, vZ;
void main(){
	float s = speck(); vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
	float sky = clamp(dot(n, normalize(vec3(.10, .92, .30))), 0., 1.);
	float low = clamp(dot(n, normalize(vec3(-.55, -.42, .72))), 0., 1.);
	float rim = pow(1. - abs(n.z), 2.2);
	float hill = smoothstep(-.40, .50, vH);
	float l = lit(.13 + .62 * hill + .36 * low * low - .14 * (1. - sky), s, .26);
	vec3 c = mix(vec3(.085, .045, .215), vec3(.36, .10, .62), smoothstep(.10, .34, l));
	c = mix(c, vec3(.90, .20, .62), smoothstep(.30, .56, l));
	c = mix(c, vec3(1., .33, .33), smoothstep(.55, .80, l));
	c = mix(c, vec3(1., .70, .52), smoothstep(.80, 1., l) * .8);
	c = mix(c, vec3(.16, .13, .72), lit(sky * sky * (1. - hill) * .85, s, .4) * .75);
	c += vec3(.55, .40, 1.) * lit(rim * .55, s, .4) * .45;
	vec2 g = (vP + 1.) * 11.; vec2 w = fwidth(g), f = abs(fract(g + .5) - .5) / w;
	float net = clamp(1.35 * uPx - min(f.x, f.y), 0., 1.) * clamp(1.5 - max(w.x, w.y) * 1.8, 0., 1.);
	c = mix(c, mix(vec3(.62, .42, 1.), vec3(1., .82, .84), hill), net * (.36 + .36 * l));
	vec2 edge = smoothstep(vec2(1.), 1. - fwidth(vP) * 2.4, abs(vP));
	c = mix(vec3(1., .62, .80), c, edge.x * edge.y);
	o = vec4(c, 1.);
}`;

export function cloth(canvas: HTMLCanvasElement): () => Draw | null {
	return () => {
		const gl = open(canvas);
		if (!gl) return null;
		const ground = program(gl, FULL, COMMON + TWO_LIGHTS);
		const sheet = program(gl, VERTEX, COMMON + FRAGMENT);
		if (!ground || !sheet) return null;

		const points = new Float32Array(N * N * 2);
		const index = new Uint16Array((N - 1) * (N - 1) * 6);
		for (let j = 0, k = 0, m = 0; j < N; j++)
			for (let i = 0; i < N; i++) {
				points[k++] = (i / (N - 1)) * 2 - 1;
				points[k++] = (j / (N - 1)) * 2 - 1;
				if (i < N - 1 && j < N - 1) {
					const a = j * N + i;
					index.set([a, a + 1, a + N, a + 1, a + N + 1, a + N], m);
					m += 6;
				}
			}
		const empty = gl.createVertexArray();
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
		const at = gl.getAttribLocation(sheet.p, 'aP');
		gl.enableVertexAttribArray(at);
		gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

		return ({ t, w, h, px, pointer }) => {
			const aspect = w / h;
			const wide = aspect > 1.05;
			const place = wide ? [0.44, 0.02] : [0, 0.4];
			const size = wide ? Math.min(1, aspect / 1.75) * 0.98 : Math.min(0.62, aspect * 0.92);
			const turn = 0.72 + 0.1 * Math.sin(t * 0.13);
			// where the pointer meets the plane the cloth hangs in
			const sx = ((pointer.x - place[0]) * aspect * 4.2) / (2.55 * size);
			const sy = ((pointer.y - place[1]) * 4.2) / (2.55 * size) / Math.cos(1.02);
			const c = Math.cos(turn);
			const s = Math.sin(turn);
			const poke = [sx * c + sy * s, -sx * s + sy * c];
			const common = { uRes: [w, h], uT: t, uPx: px, uPtr: [pointer.x, pointer.y, pointer.inside] };

			gl.viewport(0, 0, w, h);
			gl.disable(gl.DEPTH_TEST);
			gl.bindVertexArray(empty);
			ground.set(common);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.enable(gl.DEPTH_TEST);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			gl.bindVertexArray(vao);
			sheet.set({ ...common, uAspect: aspect, uTurn: turn, uSize: size, uAt: place, uPoke: poke });
			gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
		};
	};
}

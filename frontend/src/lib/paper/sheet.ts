// One sheet of squared paper, fourteen squares each way, that accompanies the whole home page.
// It heaves gently at the top, lies flat as the calendar, rises into two hills for the two
// guides, and is folded towards the paper crane. Scrolling moves it from place to place; the
// pointer starts waves that run over it and die out. When nothing happens, nothing is drawn.

export const SQUARES = 14;
const FINE = 8; // vertices per square
const N = SQUARES * FINE + 1;
const POOL = 57; // points of the wave simulation each way

type Pose = 'wave' | 'flat' | 'hills' | 'crane';
export interface Stop {
	pose: Pose;
	/** the sheet lies where this element is */
	at: HTMLElement;
}
interface Look {
	face: number[];
	back: number[];
	line: number[];
	lineAlpha: number;
	shadow: number;
	dim: number;
}
export interface Report {
	/** the flat sheet has arrived on the calendar */
	landed: boolean;
	/** how far the crane has replaced the folded sheet, 0..1 */
	crane: number;
}

const LOOKS: Record<'light' | 'dark', Look> = {
	light: { face: [1, 1, 1], back: [0.125, 0.475, 0.631], line: [0.125, 0.475, 0.631], lineAlpha: 0.3, shadow: 0.2, dim: 0.3 },
	dark: { face: [0.137, 0.176, 0.196], back: [0.11, 0.42, 0.56], line: [0.56, 0.78, 0.875], lineAlpha: 0.34, shadow: 0.5, dim: 0.42 }
};

const VERTEX = `#version 300 es
precision highp float;
in vec3 aP; in vec3 aN; in vec2 aUv;
uniform vec2 uRes; uniform vec3 uShift;
out vec3 vN, vP; out vec2 vUv;
const float D = 1500.;
void main(){
	vec3 p = aP + uShift; float k = D / (D - p.z);
	vec2 c = uRes * .5, s = c + (p.xy - c) * k;
	vN = aN; vP = p; vUv = aUv;
	float w = 1. / k;
	gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.) * w, -p.z / 4000. * w, w);
}`;

const PAPER = `#version 300 es
precision highp float;
in vec3 vN, vP; in vec2 vUv;
uniform vec3 uFace, uBack, uLine; uniform float uLineAlpha, uDim, uCrisp, uAlpha;
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
	vec3 flat_ = normalize(cross(dFdx(vP), dFdy(vP))); if (flat_.z < 0.) flat_ = -flat_;
	vec3 n = normalize(vN); bool top = gl_FrontFacing; if (n.z < 0.) n = -n;
	n = normalize(mix(n, flat_, uCrisp));
	// light from the upper left; a sheet that faces the reader squarely has exactly its own colour
	float l = dot(n, normalize(vec3(-.42, -.50, .76))) - .76;
	float tooth = (h(floor(vUv * 1400.)) - .5) * .05 * smoothstep(0., .25, abs(l));
	float shade = 1. + (l < 0. ? l * uDim * 1.5 : l * uDim) + tooth * uDim;
	vec3 c = (top ? uFace : uBack) * shade;
	vec2 g = vUv * ${SQUARES}., w = max(fwidth(g), 1e-5), f = abs(fract(g + .5) - .5) / w;
	float px = clamp(1. - min(f.x, f.y) + .15, 0., 1.) * clamp(1.6 - max(w.x, w.y) * 2.5, 0., 1.);
	c = mix(c, top ? uLine : mix(uBack, vec3(1.), .5), px * uLineAlpha);
	o = vec4(c, 1.) * uAlpha;
}`;

const SOLID = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`;
const FULL = `#version 300 es
out vec2 u; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); u = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const BLUR = `#version 300 es
precision mediump float; in vec2 u; uniform sampler2D uT; uniform vec2 uStep; uniform float uOut; out vec4 o;
void main(){ float s = 0., k = 0.; for (int i = -6; i <= 6; i++){ float w = exp(-float(i * i) / 14.); s += texture(uT, u + uStep * float(i)).r * w; k += w; } s /= k;
	o = uOut > 0. ? vec4(vec3(.02, .06, .08), 1.) * s * uOut : vec4(s); }`;

const smooth = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Sheet {
	/** which hill is lifted by the pointer: 0 none, 1 left, 2 right */
	lift = 0;
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#stops: Stop[];
	#report: (r: Report) => void;
	#look = LOOKS.light;
	#calm: boolean;
	#position = new Float32Array(N * N * 3);
	#normal = new Float32Array(N * N * 3);
	#screen = new Float32Array(N * N * 2);
	#count = 0;
	#buffers: WebGLBuffer[] = [];
	#paper;
	#solid;
	#blur;
	#mesh: WebGLVertexArrayObject;
	#none: WebGLVertexArrayObject;
	#soft: { t: WebGLTexture; f: WebGLFramebuffer }[] = [];
	#softSize = [0, 0];
	#now = new Float32Array(POOL * POOL);
	#before = new Float32Array(POOL * POOL);
	#awake = 0;
	#hill = [0, 0];
	#request = 0;
	#last = 0;
	#born = 0;
	#reported: Report | null = null;
	#touch: { u: number; v: number } | null = null;
	#visible = false;

	static create(canvas: HTMLCanvasElement, stops: Stop[], report: (r: Report) => void, calm: boolean) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
		return gl ? new Sheet(gl, canvas, stops, report, calm) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, stops: Stop[], report: (r: Report) => void, calm: boolean) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#stops = stops;
		this.#report = report;
		this.#calm = calm;
		this.#paper = this.#program(VERTEX, PAPER);
		this.#solid = this.#program(VERTEX, SOLID);
		this.#blur = this.#program(FULL, BLUR);
		this.#none = gl.createVertexArray();
		this.#mesh = gl.createVertexArray();
		gl.bindVertexArray(this.#mesh);

		const uv = new Float32Array(N * N * 2);
		for (let j = 0, k = 0; j < N; j++)
			for (let i = 0; i < N; i++) {
				uv[k++] = i / (N - 1);
				uv[k++] = j / (N - 1);
			}
		// the squares are split so that both diagonals of the sheet are edges and can be folded
		const index: number[] = [];
		for (let j = 0; j < N - 1; j++)
			for (let i = 0; i < N - 1; i++) {
				const a = j * N + i;
				const half = (N - 1) / 2;
				if (i < half === j < half) index.push(a, a + N, a + N + 1, a, a + N + 1, a + 1);
				else index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1);
			}
		this.#count = index.length;
		for (const [slot, size] of [[0, 3], [1, 3], [2, 2]] as const) {
			const b = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, b);
			if (slot === 2) gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
			else gl.bufferData(gl.ARRAY_BUFFER, this.#position.byteLength, gl.DYNAMIC_DRAW);
			gl.enableVertexAttribArray(slot);
			gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
			this.#buffers.push(b);
		}
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
		for (let i = 0; i < 2; i++) this.#soft.push({ t: gl.createTexture(), f: gl.createFramebuffer() });
	}

	#program(vertex: string, fragment: string) {
		const gl = this.#gl;
		const p = gl.createProgram();
		for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const s = gl.createShader(kind)!;
			gl.shaderSource(s, text);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
			gl.attachShader(p, s);
		}
		['aP', 'aN', 'aUv'].forEach((name, i) => gl.bindAttribLocation(p, i, name));
		gl.linkProgram(p);
		return p;
	}

	#set(p: WebGLProgram, values: Record<string, number | number[]>) {
		const gl = this.#gl;
		gl.useProgram(p);
		for (const [name, v] of Object.entries(values)) {
			const at = gl.getUniformLocation(p, name);
			if (typeof v === 'number') gl.uniform1f(at, v);
			else if (v.length === 2) gl.uniform2fv(at, v);
			else gl.uniform3fv(at, v);
		}
	}

	set theme(name: 'light' | 'dark') {
		this.#look = LOOKS[name];
		this.wake();
	}

	wake = () => {
		if (!this.#request) {
			this.#last = 0;
			this.#request = requestAnimationFrame(this.#frame);
		}
	};

	/** The pointer moved to this place on the screen, in CSS pixels. */
	point(x: number, y: number) {
		if (this.#calm || !this.#visible) return;
		let best = 34 * 34;
		let found = -1;
		for (let j = 0; j < N; j += 4)
			for (let i = 0; i < N; i += 4) {
				const k = j * N + i;
				const d = (this.#screen[k * 2] - x) ** 2 + (this.#screen[k * 2 + 1] - y) ** 2;
				if (d < best) {
					best = d;
					found = k;
				}
			}
		if (found < 0) {
			this.#touch = null;
			return;
		}
		const u = (found % N) / (N - 1);
		const v = Math.floor(found / N) / (N - 1);
		const far = this.#touch ? Math.hypot(u - this.#touch.u, v - this.#touch.v) : 0;
		this.#touch = { u, v };
		if (far > 0) this.drop(u, v, Math.min(0.012, far * 0.16));
	}

	/** Pushes the sheet down at one place; the wave equation does the rest. */
	drop(u: number, v: number, deep: number) {
		if (this.#calm) return;
		const cx = u * (POOL - 1);
		const cy = v * (POOL - 1);
		for (let j = 1; j < POOL - 1; j++)
			for (let i = 1; i < POOL - 1; i++) this.#now[j * POOL + i] -= deep * Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / 9);
		this.#awake = 1;
		this.wake();
	}

	#waves() {
		const a = this.#now;
		const b = this.#before;
		let most = 0;
		for (let j = 0; j < POOL; j++)
			for (let i = 0; i < POOL; i++) {
				const k = j * POOL + i;
				const l = a[j * POOL + Math.max(0, i - 1)] + a[j * POOL + Math.min(POOL - 1, i + 1)] + a[Math.max(0, j - 1) * POOL + i] + a[Math.min(POOL - 1, j + 1) * POOL + i] - 4 * a[k];
				const next = (a[k] + (a[k] - b[k]) * 0.982 + l * 0.2) * 0.9965;
				b[k] = next;
				if (Math.abs(next) > most) most = Math.abs(next);
			}
		this.#now = b;
		this.#before = a;
		this.#awake = most > 0.00025 ? most : 0;
		if (!this.#awake) {
			this.#now.fill(0);
			this.#before.fill(0);
		}
	}

	#pool(u: number, v: number) {
		const x = u * (POOL - 1);
		const y = v * (POOL - 1);
		const i = Math.min(POOL - 2, x | 0);
		const j = Math.min(POOL - 2, y | 0);
		const a = this.#now;
		const k = j * POOL + i;
		return mix(mix(a[k], a[k + 1], x - i), mix(a[k + POOL], a[k + POOL + 1], x - i), y - j);
	}

	/** Where the sheet is on its way: two neighbouring stops and how far between them. */
	#way() {
		const middle = innerHeight / 2;
		const boxes = this.#stops.map((s) => s.at.getBoundingClientRect());
		const at = boxes.map((b) => b.top + b.height / 2 - middle);
		// the first stop is at rest at the very top of the page, wherever its middle is
		at[0] = Math.min(at[0], -scrollY);
		let i = 0;
		while (i < at.length - 2 && at[i + 1] <= 0) i++;
		const t = Math.max(0, Math.min(1, -at[i] / Math.max(1, at[i + 1] - at[i])));
		return { i, t, boxes };
	}

	#frame = (now: number) => {
		this.#request = 0;
		if (document.hidden) return;
		const dt = this.#last ? Math.min(0.05, (now - this.#last) / 1000) : 1 / 60;
		this.#last = now;
		if (!this.#born) this.#born = now;
		const age = this.#calm ? 9 : (now - this.#born) / 1000;
		let busy = age < 1.6;

		if (this.#awake) {
			for (let k = 0, steps = Math.max(1, Math.round(dt * 120)); k < steps; k++) this.#waves();
			busy = true;
		}
		for (const h of [0, 1]) {
			const goal = this.lift === h + 1 ? 1 : 0;
			this.#hill[h] += (goal - this.#hill[h]) * (1 - Math.exp(-dt * 9));
			if (Math.abs(goal - this.#hill[h]) > 0.002) busy = true;
			else this.#hill[h] = goal;
		}

		this.#draw(age);
		if (busy) this.#request = requestAnimationFrame(this.#frame);
	};

	#draw(age: number) {
		const gl = this.#gl;
		const scale = Math.min(2, devicePixelRatio || 1);
		const W = this.#canvas.clientWidth;
		const H = this.#canvas.clientHeight;
		if (this.#canvas.width !== Math.round(W * scale) || this.#canvas.height !== Math.round(H * scale)) {
			this.#canvas.width = Math.round(W * scale);
			this.#canvas.height = Math.round(H * scale);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, this.#canvas.width, this.#canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		const way = this.#way();
		const { i, boxes } = way;
		// stay a little at every stop, then go
		let e = this.#calm ? Math.round(way.t) : smooth(0.12, 0.94, way.t);
		const from = this.#stops[i].pose;
		const to = this.#stops[i + 1].pose;
		if (to === 'crane' && !this.#calm) e = way.t;

		const landed = this.#calm || (to === 'flat' ? e > 0.9995 : i > 0);
		const crane = this.#calm ? 1 : to === 'crane' ? smooth(0.86, 0.97, way.t) : 0;
		const last = this.#reported;
		if (!last || landed !== last.landed || Math.abs(crane - last.crane) > 0.004 || (crane !== last.crane && (crane === 0 || crane === 1))) {
			this.#reported = { landed, crane };
			this.#report(this.#reported);
		}
		const resting = (from === 'flat' && e < 0.0005) || (to === 'flat' && e > 0.9995) || crane >= 1;
		const box = (b: DOMRect) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2, s: Math.min(b.width, b.height) });
		const A = box(boxes[i]);
		const B = box(boxes[i + 1]);
		const travel = to === 'crane' ? smooth(0.1, 0.72, e) : e;
		const cx = mix(A.x, B.x, travel);
		const cy = mix(A.y, B.y, travel);
		this.#visible = !resting && cy > -A.s && cy < H + A.s;
		if (!this.#visible) return;

		const weight = (p: Pose) => (from === p ? 1 - travel : 0) + (to === p ? travel : 0);
		const wave = weight('wave');
		const hills = weight('hills');
		const turned = weight('crane');
		const opened = this.#calm ? 1 : 1 - Math.pow(1 - Math.min(1, age / 1.5), 3);
		const size = (pose: Pose, s: number) => s * (pose === 'hills' ? 1.02 : pose === 'crane' ? 0.92 : 1);
		const S = mix(size(from, A.s), size(to, B.s), travel) * (1 - 0.3 * crane);
		const rx = wave * mix(0.5, 0.98, opened) + hills * 1.16;
		const rz = wave * mix(-0.5, -0.66, opened) + turned * (Math.PI / 4);
		const ry = wave * -0.06;
		const one = to === 'crane' ? smooth(0.5, 0.72, e) * Math.PI * 0.985 : 0;
		const two = to === 'crane' ? smooth(0.68, 0.88, e) * Math.PI * 0.975 : 0;
		// keep what is left of the folded sheet in the middle, and let it shrink into the crane
		const half = one / Math.PI;
		const quarter = two / Math.PI;
		const offX = -half / 6 + quarter / 6;
		const offY = half / 6 + quarter / 6;
		const arch = Math.sin(Math.PI * travel) * (from === 'flat' || to === 'flat' ? 0.09 : 0.02);
		const lively = wave + hills * 0.7;

		const [cX, sX, cY, sY, cZ, sZ] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
		const [c1, s1, c2, s2] = [Math.cos(one), Math.sin(one), Math.cos(two), Math.sin(two)];
		const q = Math.SQRT1_2;
		const P = this.#position;
		for (let j = 0, k = 0; j < N; j++)
			for (let n = 0; n < N; n++, k += 3) {
				const uu = n / (N - 1);
				const vv = j / (N - 1);
				const u = uu - 0.5;
				const v = vv - 0.5;
				let z = arch * Math.cos(v * 2.6) * (1 - 1.6 * u * u);
				if (wave > 0) z += wave * opened * (0.085 * Math.sin(u * 5.2 + v * 2.1 + 0.6) + 0.05 * Math.sin(v * 7.1 - u * 2.4 + 1.4) + 0.028 * Math.sin((u + v) * 9.5 + 2.2));
				if (hills > 0) {
					const back = Math.exp(-((v + 0.06) ** 2) / 0.028);
					z += hills * back * ((0.2 + 0.07 * this.#hill[0]) * Math.exp(-((u + 0.25) ** 2) / 0.0125) + (0.2 + 0.07 * this.#hill[1]) * Math.exp(-((u - 0.25) ** 2) / 0.0125));
				}
				if (lively > 0 && this.#awake) z += lively * this.#pool(uu, vv);
				let x = u;
				let y = v;
				if (one > 0) {
					// fold about one diagonal, then the whole about the other
					const along = (u + v) * q;
					const off = (v - u) * q;
					let d = off;
					let zz = z;
					if (off > 0) {
						d = off * c1;
						zz = off * s1 + z * c1;
					}
					let a = along;
					if (two > 0 && along > 0) {
						a = along * c2 - zz * s2;
						zz = along * s2 + zz * c2;
					}
					x = (a - d) * q;
					y = (a + d) * q;
					z = zz;
				}
				x += offX;
				y += offY;
				const x1 = x * cZ - y * sZ;
				const y1 = x * sZ + y * cZ;
				const y2 = y1 * cX - z * sX;
				const z2 = y1 * sX + z * cX;
				P[k] = cx + (x1 * cY + z2 * sY) * S;
				P[k + 1] = cy + y2 * S;
				P[k + 2] = (z2 * cY - x1 * sY) * S;
			}

		// normals from the neighbours, and the screen places for the pointer
		const M = this.#normal;
		for (let j = 0, k = 0; j < N; j++)
			for (let n = 0; n < N; n++, k++) {
				const l = (k - (n > 0 ? 1 : 0)) * 3;
				const r = (k + (n < N - 1 ? 1 : 0)) * 3;
				const t = (k - (j > 0 ? N : 0)) * 3;
				const b = (k + (j < N - 1 ? N : 0)) * 3;
				const [ax, ay, az] = [P[r] - P[l], P[r + 1] - P[l + 1], P[r + 2] - P[l + 2]];
				const [bx, by, bz] = [P[b] - P[t], P[b + 1] - P[t + 1], P[b + 2] - P[t + 2]];
				M[k * 3] = ay * bz - az * by;
				M[k * 3 + 1] = az * bx - ax * bz;
				M[k * 3 + 2] = ax * by - ay * bx;
				const w = 1500 / (1500 - P[k * 3 + 2]);
				this.#screen[k * 2] = W / 2 + (P[k * 3] - W / 2) * w;
				this.#screen[k * 2 + 1] = H / 2 + (P[k * 3 + 1] - H / 2) * w;
			}
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffers[0]);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, P);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffers[1]);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, M);

		const show = opened * (1 - crane);
		const high = Math.min(1, wave + hills + turned * 0.6 + Math.sin(Math.PI * travel));
		if (high > 0.01) this.#shadow(W, H, scale, high * show);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.enable(gl.DEPTH_TEST);
		gl.bindVertexArray(this.#mesh);
		const look = this.#look;
		// y points down here, so the side towards the reader winds clockwise
		gl.frontFace(gl.CCW);
		this.#set(this.#paper, { uRes: [W, H], uShift: [0, 0, 0], uFace: look.face, uBack: look.back, uLine: look.line, uLineAlpha: look.lineAlpha, uDim: look.dim, uCrisp: one > 0 ? 1 : 0, uAlpha: show });
		gl.drawElements(gl.TRIANGLES, this.#count, gl.UNSIGNED_SHORT, 0);
		gl.disable(gl.DEPTH_TEST);
	}

	#shadow(W: number, H: number, scale: number, strength: number) {
		const gl = this.#gl;
		const w = Math.max(2, Math.round(W / 6));
		const h = Math.max(2, Math.round(H / 6));
		if (this.#softSize[0] !== w || this.#softSize[1] !== h) {
			this.#softSize = [w, h];
			for (const s of this.#soft) {
				gl.bindTexture(gl.TEXTURE_2D, s.t);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
				for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
				gl.bindFramebuffer(gl.FRAMEBUFFER, s.f);
				gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0);
			}
		}
		gl.disable(gl.BLEND);
		gl.disable(gl.DEPTH_TEST);
		gl.viewport(0, 0, w, h);
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.#soft[0].f);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.bindVertexArray(this.#mesh);
		this.#set(this.#solid, { uRes: [W, H], uShift: [18, 54, -40] });
		gl.drawElements(gl.TRIANGLES, this.#count, gl.UNSIGNED_SHORT, 0);
		gl.bindVertexArray(this.#none);
		for (const spread of [1, 2]) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.#soft[1].f);
			gl.bindTexture(gl.TEXTURE_2D, this.#soft[0].t);
			this.#set(this.#blur, { uStep: [spread / w, 0], uOut: 0 });
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.#soft[0].f);
			gl.bindTexture(gl.TEXTURE_2D, this.#soft[1].t);
			this.#set(this.#blur, { uStep: [0, spread / h], uOut: 0 });
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, Math.round(W * scale), Math.round(H * scale));
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.bindTexture(gl.TEXTURE_2D, this.#soft[0].t);
		this.#set(this.#blur, { uStep: [0, 0], uOut: this.#look.shadow * strength });
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

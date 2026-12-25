// One lit, ruled cloth that changes its shape as the page is scrolled: it heaves, gathers into a
// thin wave, rises into two peaks, lies flat as a square of paper and is folded into a crane.

import { CRANE_STRIDE, CRANE_VERTICES, drawCircuits, foldCrane } from './crane';
import { BALL_FRAGMENT, BALL_VERTEX, CLOTH_FRAGMENT, CLOTH_VERTEX, CRANE_VERTEX, FULL_VERTEX, GLOW_FRAGMENT, POSES } from './shaders';

const N = 168; // squares of the mesh each way

export type Pose = 'cloth' | 'wave' | 'hills' | 'saddle' | 'crane' | 'flock';
export interface Stop {
	pose: Pose;
	/** the scene is as large as this element and lies where it lies */
	at: () => HTMLElement | undefined;
	/** strength of the light in the air */
	glow?: number;
}
export interface Ball {
	/** along the wave, 0..1 */
	at: number;
	hot: boolean;
	big: boolean;
}
interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// the same wave as in the shader
const wave = (x: number, t: number) => Math.sin(x * 9.4 + t * 0.55) * 0.58 + Math.sin(x * 16.3 - t * 0.38 + 1) * 0.26 + Math.sin(x * 4.1 + t * 0.2) * 0.16;

type Values = Record<string, number | number[] | Float32Array>;
class Program {
	#gl: WebGL2RenderingContext;
	#p: WebGLProgram;
	#at = new Map<string, WebGLUniformLocation | null>();
	constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: string[] = []) {
		this.#gl = gl;
		this.#p = gl.createProgram();
		for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const s = gl.createShader(kind)!;
			gl.shaderSource(s, text);
			gl.compileShader(s);
			gl.attachShader(this.#p, s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
		}
		names.forEach((name, i) => gl.bindAttribLocation(this.#p, i, name));
		gl.linkProgram(this.#p);
	}
	set(values: Values) {
		const gl = this.#gl;
		gl.useProgram(this.#p);
		for (const [name, v] of Object.entries(values)) {
			if (!this.#at.has(name)) this.#at.set(name, gl.getUniformLocation(this.#p, name));
			const at = this.#at.get(name)!;
			if (typeof v === 'number') gl.uniform1f(at, v);
			else if (v instanceof Float32Array || v.length === 4) gl.uniform4fv(at, v);
			else if (v.length === 3) gl.uniform3fv(at, v);
			else if (v.length === 2) gl.uniform2fv(at, v);
			else gl.uniform1i(at, v[0]);
		}
	}
}

export class ClothScene {
	/** which peak is being pointed at: 0 none, 1 left, 2 right */
	lift = 0;
	balls: Ball[] = [];
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#stops: Stop[];
	#cloth;
	#crane;
	#glow;
	#ball;
	#mesh;
	#paper;
	#paperBuffer;
	#none;
	#count = 0;
	#points = new Float32Array(CRANE_VERTICES * CRANE_STRIDE);
	#drops = new Float32Array(24);
	#next = 0;
	#from = { x: -999, y: -999 };
	#lifted = [0, 0];
	#turn = [0, 0];
	#look = [0, 0];
	#day = 0;
	#dayGoal = 0;
	#moving = true;
	#time = 6;
	#last = 0;
	#age = 0;
	#request = 0;
	#seen = true;
	#scale = Math.min(2, devicePixelRatio || 1);
	#slow = 0;
	#stop: (() => void)[] = [];

	static create(canvas: HTMLCanvasElement, stops: Stop[]) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
		return gl ? new ClothScene(gl, canvas, stops) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, stops: Stop[]) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#stops = stops;
		this.#cloth = new Program(gl, CLOTH_VERTEX, CLOTH_FRAGMENT, ['aUv']);
		this.#crane = new Program(gl, CRANE_VERTEX, CLOTH_FRAGMENT, ['aP', 'aN', 'aInfo']);
		this.#glow = new Program(gl, FULL_VERTEX, GLOW_FRAGMENT);
		this.#ball = new Program(gl, BALL_VERTEX, BALL_FRAGMENT);
		this.#none = gl.createVertexArray();

		this.#mesh = gl.createVertexArray();
		gl.bindVertexArray(this.#mesh);
		const uv = new Float32Array((N + 1) * (N + 1) * 2);
		for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k += 2) uv.set([i / N, j / N], k);
		const index = new Uint16Array(N * N * 6);
		for (let j = 0, k = 0; j < N; j++)
			for (let i = 0; i < N; i++, k += 6) {
				const a = j * (N + 1) + i;
				index.set([a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2], k);
			}
		this.#count = index.length;
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

		this.#paper = gl.createVertexArray();
		gl.bindVertexArray(this.#paper);
		this.#paperBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#paperBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.#points.byteLength, gl.DYNAMIC_DRAW);
		for (const i of [0, 1, 2]) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 3, gl.FLOAT, false, CRANE_STRIDE * 4, i * 12);
		}

		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		if (stops.some((s) => s.pose === 'crane' || s.pose === 'flock')) {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawCircuits());
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
			if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
		} else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

		const on = <K extends keyof WindowEventMap>(name: K, act: (e: WindowEventMap[K]) => void) => {
			addEventListener(name, act, { passive: true });
			this.#stop.push(() => removeEventListener(name, act));
		};
		on('scroll', this.wake);
		on('resize', this.wake);
		on('pointermove', (e) => e.pointerType !== 'touch' && this.#point(e.clientX, e.clientY));
		on('pointerdown', (e) => this.#drop(e.clientX, e.clientY, 15));
		document.addEventListener('visibilitychange', this.wake);
		const size = new ResizeObserver(this.wake);
		size.observe(document.body);
		const sight = new IntersectionObserver(([entry]) => {
			this.#seen = entry.isIntersecting;
			this.wake();
		});
		sight.observe(canvas);
		this.#stop.push(() => (document.removeEventListener('visibilitychange', this.wake), size.disconnect(), sight.disconnect()));
		this.wake();
	}

	set theme(name: 'light' | 'dark') {
		this.#dayGoal = name === 'light' ? 1 : 0;
		if (!this.#age || !this.#moving) this.#day = this.#dayGoal;
		this.wake();
	}

	set moving(on: boolean) {
		this.#moving = on;
		if (!on) this.#drops.fill(0);
		this.wake();
	}

	wake = () => {
		if (!this.#request) this.#request = requestAnimationFrame(this.#frame);
	};

	#point(x: number, y: number) {
		this.#look = [(x / innerWidth) * 2 - 1, (y / innerHeight) * 2 - 1];
		const far = Math.hypot(x - this.#from.x, y - this.#from.y);
		if (far < 70) return;
		this.#from = { x, y };
		if (far < 500) this.#drop(x, y, Math.min(11, far * 0.09));
	}

	#drop(x: number, y: number, deep: number) {
		if (!this.#moving) return;
		const b = this.#canvas.getBoundingClientRect();
		this.#drops.set([x - b.left, y - b.top, 0, deep], this.#next * 4);
		this.#next = (this.#next + 1) % 6;
	}

	/** Between which two stops the page is, and how far. */
	#way(top: number) {
		const boxes = this.#stops.map((s) => s.at()?.getBoundingClientRect() ?? new DOMRect());
		if (boxes.length === 1) return { i: 0, t: 0, boxes };
		const at = boxes.map((b) => b.top + b.height / 2 - top - this.#canvas.clientHeight / 2);
		at[0] = Math.min(at[0], -scrollY); // at rest at the very top of the page
		let i = 0;
		while (i < at.length - 2 && at[i + 1] <= 0) i++;
		return { i, t: clamp(-at[i] / Math.max(1, at[i + 1] - at[i])), boxes };
	}

	#frame = (now: number) => {
		this.#request = 0;
		if (document.hidden || !this.#seen) {
			this.#last = 0;
			return;
		}
		const gap = this.#last ? (now - this.#last) / 1000 : 1 / 60;
		const dt = Math.min(0.05, gap);
		this.#last = now;
		this.#age += Math.min(gap, 0.4); // by the clock, also where frames are rare
		if (this.#moving) {
			this.#time += dt;
			// a slow machine gets a coarser picture rather than a jerky one
			this.#slow = mix(this.#slow, gap > 0.024 && gap < 0.2 ? 1 : 0, 0.03);
			if (this.#slow > 0.75 && this.#scale > 1) {
				this.#scale = Math.max(1, this.#scale * 0.8);
				this.#slow = 0;
			}
		}
		for (let k = 0; k < 6; k++) {
			this.#drops[k * 4 + 2] += dt;
			if (this.#drops[k * 4 + 2] > 4) this.#drops[k * 4 + 3] = 0;
		}
		const near = (rate: number) => (this.#moving ? 1 - Math.exp(-dt * rate) : 1);
		this.#day = mix(this.#day, this.#dayGoal, near(9));
		for (const k of [0, 1]) {
			this.#lifted[k] = mix(this.#lifted[k], this.lift === k + 1 ? 1 : 0, near(7));
			this.#turn[k] = mix(this.#turn[k], this.#moving ? this.#look[k] : 0, near(2.5));
		}
		this.#draw();
		if (this.#moving) this.#request = requestAnimationFrame(this.#frame);
		else this.#last = 0;
	};

	#draw() {
		const gl = this.#gl;
		const [W, H] = [this.#canvas.clientWidth, this.#canvas.clientHeight];
		const [w, h] = [Math.round(W * this.#scale), Math.round(H * this.#scale)];
		if (!w || !h) return;
		if (this.#canvas.width !== w || this.#canvas.height !== h) {
			this.#canvas.width = w;
			this.#canvas.height = h;
		}
		const frame = this.#canvas.getBoundingClientRect();
		const { i, t: raw, boxes } = this.#way(frame.top);
		const A = this.#stops[i];
		const B = this.#stops[Math.min(i + 1, this.#stops.length - 1)];
		const box = (b: DOMRect): Box => ({ x: b.left - frame.left + b.width / 2, y: b.top - frame.top + b.height / 2, w: b.width, h: b.height });
		const a = box(boxes[i]);
		const b = box(boxes[Math.min(i + 1, boxes.length - 1)]);
		// where two stops are far apart the change waits until the next one is near, and is faint, so
		// that it does not sweep over the text in between
		const apart = Math.abs(b.y - a.y) / H;
		const wait = B.pose === 'crane' ? 0 : clamp(1 - 0.95 / Math.max(apart, 0.01));
		const t = this.#moving ? clamp((raw - wait) / (1 - wait)) : Math.round(raw);
		// stay a little at every stop, then go; the crane needs the second half of its way to be folded
		const e = B.pose === 'crane' && A !== B ? smooth(0.1, 0.5, t) : clamp((t - 0.12) / 0.76);
		const fold = A.pose === 'crane' ? 1 : B.pose === 'crane' ? clamp((t - 0.46) / 0.48) : 0;
		const paper = A.pose === 'crane' ? 1 : B.pose === 'crane' ? smooth(0.24, 0.45, t) : 0;
		const entered = this.#moving ? smooth(0, 0.8, this.#age) : 1;

		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.DEPTH_TEST);
		const all = { uDot: this.#scale, uDay: this.#day, uRes: [W, H] };

		gl.bindVertexArray(this.#none);
		const size = (s: Stop, q: Box) => (s.pose === 'wave' ? [W * 0.55, q.h * 1.1] : s.pose === 'flock' ? [q.w * 0.6, q.h * 0.9] : [q.w * 0.72, q.w * 0.5]);
		const [ga, gb] = [size(A, a), size(B, b)];
		this.#glow.set({ ...all, uAt: [mix(a.x, b.x, e), mix(a.y, b.y, e)], uWide: [mix(ga[0], gb[0], e), mix(ga[1], gb[1], e)], uStrength: mix(A.glow ?? 1, B.glow ?? 1, e) * entered });
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		gl.enable(gl.DEPTH_TEST);
		const yaw = 0.52 + this.#turn[0] * 0.28;
		const pitch = 0.42;
		if (A.pose === 'flock') this.#flock(all, a, entered);
		else if (fold <= 0) {
			const id = (p: Pose) => (p === 'crane' || p === 'flock' ? POSES.square : POSES[p]);
			gl.bindVertexArray(this.#mesh);
			this.#cloth.set({
				...all, uA: [id(A.pose)], uB: [id(B.pose)], uBoxA: [a.x, a.y, a.w, a.h], uBoxB: [b.x, b.y, b.w, b.h],
				uMix: e, uTime: this.#time, uYaw: yaw, uLift: this.#lifted, 'uDrops[0]': this.#drops, uPaper: paper, uAlpha: entered * (1 - 0.8 * clamp(apart * 2 - 2.6) * Math.sin(Math.PI * e) * (B.pose === 'crane' ? 0 : 1))
			});
			gl.drawElements(gl.TRIANGLES, this.#count, gl.UNSIGNED_SHORT, 0);
		} else {
			const live = smooth(0.8, 1, fold);
			const q = A.pose === 'crane' ? a : { ...b, x: mix(a.x, b.x, e), y: mix(a.y, b.y, e) };
			this.#bird(all, { fold, time: this.#time, yaw, pitch: pitch - 0.14 * live + this.#turn[1] * 0.1 * live, roll: 0.05 * live, x: q.x - 0.02 * q.w * live, y: q.y + 0.05 * q.w * live, size: q.w * mix(0.78, W < 700 ? 0.6 : 0.7, live) }, 1);
		}
		gl.disable(gl.DEPTH_TEST);

		const there = (A.pose === 'wave' ? 1 - smooth(0, 0.3, e) : 0) + (B.pose === 'wave' && A !== B ? smooth(0.8, 1, e) : 0);
		const line = A.pose === 'wave' ? a : b;
		if (there > 0) {
			gl.bindVertexArray(this.#none);
			for (const ball of this.balls) {
				const x = line.x + (ball.at - 0.5) * line.w;
				const y = line.y - wave(ball.at, this.#time) * line.h * 0.5;
				let d = 0;
				for (let k = 0; k < 24; k += 4) {
					const [dx, dy, old, deep] = this.#drops.subarray(k, k + 4);
					const far = Math.hypot(x - dx, y - dy) - old * 380;
					d += deep * Math.exp(-old * 1.7) * Math.exp((-far * far) / 9000) * Math.cos(far / 42);
				}
				const r = (ball.big ? 13 : 9) * there;
				this.#ball.set({ ...all, uBall: [x, y - d * 0.75 - r * 0.86, r], uBallSize: r * this.#scale, uHot: ball.hot ? 1 : 0 });
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
		}
	}

	#bird(all: Values, pose: Parameters<typeof foldCrane>[1], alpha: number) {
		const gl = this.#gl;
		foldCrane(this.#points, pose);
		gl.bindVertexArray(this.#paper);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#paperBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.#points, gl.DYNAMIC_DRAW);
		this.#crane.set({ ...all, 'uDrops[0]': this.#drops, uPaper: 1, uAlpha: alpha });
		gl.drawArrays(gl.TRIANGLES, 0, CRANE_VERTICES);
	}

	/** Cranes crossing the picture one behind another, each at its own pace. */
	#flock(all: Values, q: Box, alpha: number) {
		const birds = [[0.05, 0.2, 0.09, 0.7], [0.3, 0.52, 0.17, 1], [0.55, 0.18, 0.11, 0.8], [0.8, 0.62, 0.1, 0.75], [0.72, 0.34, 0.24, 1.15]];
		for (const [n, [x, y, size, pace]] of birds.entries()) {
			const along = (x + this.#time * 0.011 * pace) % 1;
			const wide = Math.min(1100, Math.max(q.w, 700));
			this.#gl.clear(this.#gl.DEPTH_BUFFER_BIT);
			this.#bird(all, {
				fold: 1, time: this.#time * (1.25 - size) + n * 1.7, yaw: 0.42 + n * 0.09 + this.#turn[0] * 0.12, pitch: 0.2 + 0.03 * n, roll: 0.08 + 0.04 * Math.sin(this.#time * 0.4 + n),
				x: q.x + (along * 1.3 - 0.65) * q.w, y: q.y + (y - 0.5) * q.h - along * 30 + 7 * Math.sin(this.#time * 0.6 + n * 2), size: size * wide * 0.9
			}, alpha);
		}
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#stop.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

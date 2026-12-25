// One lit, ruled sheet in four shapes: a heaving cloth, a thin wave, two peaks and a flower of folds.
// Every scene has its own canvas that lies in the page and scrolls with it.

import { BALL_FRAGMENT, BALL_VERTEX, CLOTH_FRAGMENT, CLOTH_VERTEX, FLOWER_FRAGMENT, FULL_VERTEX, GLOW_FRAGMENT, POSES } from './shaders';

const N = 168; // squares of the mesh each way

/** `air` is the light alone, without a sheet. */
export type Pose = keyof typeof POSES | 'flower' | 'air';
export interface Ball {
	/** along the wave, 0..1 */
	at: number;
	hot: boolean;
	big: boolean;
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
		if (!gl.getProgramParameter(this.#p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(this.#p));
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
	#pose: Pose;
	#at: () => HTMLElement | undefined;
	#strength: number;
	#cloth;
	#flower;
	#glow;
	#ball;
	#mesh;
	#none;
	#count = 0;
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
	#seen = false;
	#scale = Math.min(2, devicePixelRatio || 1);
	#slow = 0;
	#stop: (() => void)[] = [];

	/** The picture is as large as the element `at` and lies where it lies; `glow` is the light behind it. */
	static create(canvas: HTMLCanvasElement, pose: Pose, at: () => HTMLElement | undefined, glow: number) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
		return gl ? new ClothScene(gl, canvas, pose, at, glow) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, pose: Pose, at: () => HTMLElement | undefined, glow: number) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#pose = pose;
		this.#at = at;
		this.#strength = glow;
		if (pose === 'flower') this.#scale = Math.min(1.5, this.#scale); // its folds are worked out dot by dot
		this.#cloth = new Program(gl, CLOTH_VERTEX, CLOTH_FRAGMENT, ['aUv']);
		this.#flower = pose === 'flower' ? new Program(gl, FULL_VERTEX, FLOWER_FRAGMENT) : null;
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

		const on = <K extends keyof WindowEventMap>(name: K, act: (e: WindowEventMap[K]) => void) => {
			addEventListener(name, act, { passive: true });
			this.#stop.push(() => removeEventListener(name, act));
		};
		on('resize', this.wake);
		on('pointermove', (e) => this.#seen && e.pointerType !== 'touch' && this.#point(e.clientX, e.clientY));
		on('pointerdown', (e) => this.#seen && this.#drop(e.clientX, e.clientY, 15));
		document.addEventListener('visibilitychange', this.wake);
		const size = new ResizeObserver(this.wake);
		size.observe(canvas);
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
		if (this.#moving && (this.#pose !== 'air' || this.#age < 1.5 || Math.abs(this.#day - this.#dayGoal) > 0.002)) this.#request = requestAnimationFrame(this.#frame);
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
		const b = this.#at()?.getBoundingClientRect() ?? frame;
		const box = { x: b.left - frame.left + b.width / 2, y: b.top - frame.top + b.height / 2, w: b.width, h: b.height };
		const pose = this.#pose;
		const entered = this.#moving ? smooth(0, 0.8, this.#age) : 1;

		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.DEPTH_TEST);
		const all = { uDot: this.#scale, uDay: this.#day, uRes: [W, H] };

		gl.bindVertexArray(this.#none);
		const wide = pose === 'wave' ? [W * 0.55, box.h * 1.1] : pose === 'air' ? [box.w * 0.62, box.h * 0.8] : [box.w * 0.72, box.w * 0.5];
		this.#glow.set({ ...all, uAt: [box.x, box.y], uWide: wide, uStrength: this.#strength * entered, uFloor: pose === 'air' ? 0 : 1 });
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		if (pose === 'air') return;

		if (this.#flower) {
			const r = box.w * 0.35;
			// only the square round the ball is worked out
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(...([box.x - r * 1.6, H - box.y - r * 1.6, r * 3.2, r * 3.2].map((v) => Math.round(v * this.#scale)) as [number, number, number, number]));
			this.#flower.set({ ...all, uBall: [box.x, box.y, r], uTime: this.#time, uLook: [this.#turn[0] * 0.35, 0], uAlpha: entered });
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.disable(gl.SCISSOR_TEST);
			return;
		}

		gl.enable(gl.DEPTH_TEST);
		gl.bindVertexArray(this.#mesh);
		this.#cloth.set({
			...all, uPose: [POSES[pose as keyof typeof POSES]], uBox: [box.x, box.y, box.w, box.h], uTime: this.#time, uYaw: this.#turn[0] * 0.28,
			uLift: this.#lifted, 'uDrops[0]': this.#drops, uAlpha: entered
		});
		gl.drawElements(gl.TRIANGLES, this.#count, gl.UNSIGNED_SHORT, 0);
		gl.disable(gl.DEPTH_TEST);

		if (pose === 'wave') {
			gl.bindVertexArray(this.#none);
			for (const ball of this.balls) {
				const x = box.x + (ball.at - 0.5) * box.w;
				const y = box.y - wave(ball.at, this.#time) * box.h * 0.5;
				let d = 0;
				for (let k = 0; k < 24; k += 4) {
					const [dx, dy, old, deep] = this.#drops.subarray(k, k + 4);
					const far = Math.hypot(x - dx, y - dy) - old * 380;
					d += deep * Math.exp(-old * 1.7) * Math.exp((-far * far) / 9000) * Math.cos(far / 42);
				}
				const r = (ball.big ? 13 : 9) * entered;
				this.#ball.set({ ...all, uBall: [x, y - d * 0.75 - r * 0.86, r], uBallSize: r * this.#scale, uHot: ball.hot ? 1 : 0 });
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
		}
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#stop.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

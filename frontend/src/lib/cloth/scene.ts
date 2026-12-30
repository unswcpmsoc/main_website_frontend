// One lit, ruled sheet in four shapes: a heaving cloth, a thin wave, two peaks and a twisted ring.
// Every scene has its own canvas that lies in the page and scrolls with it.

import { Program } from '$lib/gl';
import { BALL_FRAGMENT, BALL_VERTEX, CLOTH_FRAGMENT, CLOTH_VERTEX, FULL_VERTEX, GLOW_FRAGMENT, POSES } from './shaders';

const N = 168; // squares of the mesh each way

/** `air` is the light alone, without a sheet. */
export type Pose = keyof typeof POSES | 'air';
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

// the same cloth as in the shader: how high it hangs at a point, and where that point lies in the picture
const height = (x: number, y: number, t: number) =>
	0.085 * Math.sin(x * 6.4 + y * 2.3 + t * 0.52) + 0.062 * Math.sin(y * 7.6 - x * 2.1 - t * 0.43 + 1.2) + 0.036 * Math.sin((x + y) * 11.5 + t * 0.67) + 0.02 * Math.sin(x * 15 - y * 9 - t * 0.5);
const seen = ([x, y, z]: number[], t: number) => {
	const yaw = 0.74 + 0.05 * Math.sin(t * 0.13);
	const [c, s, C, S] = [Math.cos(yaw), Math.sin(yaw), Math.cos(0.68), Math.sin(0.68)];
	const [X, Z] = [x * c + z * s, z * c - x * s];
	return [X, -(y * C - Z * S), y * S + Z * C];
};
/** A ball that rolls about on the cloth. */
interface Roller { x: number; y: number; u: number; v: number; r: number; hot: number }
const ROLLERS = [[-0.3, 0.1, 1.5, 1], [0.12, -0.28, 1, 0], [0.3, 0.22, 1.25, 1], [-0.05, 0.3, 0.9, 0], [0.02, 0.02, 1.7, 0], [0.34, -0.12, 0.85, 1], [-0.22, -0.3, 1.1, 1]];

export class ClothScene {
	/** the hills from left to right; 1 is one that is pointed at, 0 any other */
	hills = [0, 0];
	balls: Ball[] = [];
	#rollers: Roller[] = ROLLERS.map(([x, y, r, hot]) => ({ x, y, u: 0, v: 0, r, hot }));
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#pose: Pose;
	#at: () => HTMLElement | undefined;
	#strength: number;
	#cloth;
	#glow;
	#ball;
	#mesh;
	#none;
	#count = 0;
	#drops = new Float32Array(24);
	#next = 0;
	#from = { x: -999, y: -999 };
	#hills = new Float32Array(24);
	// how far the ring leans: where to, on the way there, and now. Two steps, so that it starts as softly as it stops
	#look = [0, 0];
	#turn = [0, 0];
	#lean = [0, 0];
	// how much the ring was stirred, and how much it wobbles for it; both 0..1
	#stirred = 0;
	#wobble = 0;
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
		this.#cloth = new Program(gl, CLOTH_VERTEX, CLOTH_FRAGMENT, ['aUv']);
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
		const leave = () => (this.#look = [0, 0]);
		document.documentElement.addEventListener('pointerleave', leave);
		this.#stop.push(() => document.documentElement.removeEventListener('pointerleave', leave));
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
		if (this.#pose === 'ring') {
			const b = this.#at()?.getBoundingClientRect();
			if (!b) return;
			// the further away the pointer, the less another step of it matters
			this.#look = [(x - b.left) / b.width - 0.5, (y - b.top) / b.height - 0.5].map((d) => d / Math.hypot(1, d * 1.4));
			const step = Math.hypot(x - this.#from.x, y - this.#from.y);
			this.#from = { x, y };
			const over = Math.hypot(x - b.left - b.width / 2, y - b.top - b.height / 2) < b.width * 0.52;
			if (over && step < 500) this.#stirred = Math.min(1, this.#stirred + step / 420);
			return;
		}
		const far = Math.hypot(x - this.#from.x, y - this.#from.y);
		if (far < 70) return;
		this.#from = { x, y };
		if (far < 500) this.#drop(x, y, Math.min(11, far * 0.09));
	}

	#drop(x: number, y: number, deep: number) {
		if (!this.#moving || this.#pose === 'ring') return; // a solid thing does not ripple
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
			if (this.#pose === 'cloth') this.#roll(dt);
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
			this.#turn[k] = mix(this.#turn[k], this.#moving ? this.#look[k] : 0, near(4));
			this.#lean[k] = mix(this.#lean[k], this.#turn[k], near(4));
		}
		this.#stirred *= Math.exp(-dt * 1.5);
		this.#wobble = mix(this.#wobble, this.#moving ? this.#stirred : 0, near(4));
		if (this.#pose === 'hills') this.#raise(near(5));
		this.#draw();
		if (this.#moving && (this.#pose !== 'air' || this.#age < 1.5 || Math.abs(this.#day - this.#dayGoal) > 0.002)) this.#request = requestAnimationFrame(this.#frame);
		else this.#last = 0;
	};

	/** Lets the hills grow, sink and move to where they belong. */
	#raise(k: number) {
		const n = Math.min(6, this.hills.length);
		for (let i = 0; i < 6; i++) {
			const [at, on] = [i * 4, i < n];
			const narrow = Math.min(1, 2.6 / n);
			const goal = [((i + 0.5) / n - 0.5) * 0.96 * (n > 2 ? 0.86 : 1), n > 2 ? (i % 2 ? 0.07 : -0.1) : -0.05, on ? 0.27 * narrow ** 0.4 + 0.09 * this.hills[i] : 0, 0.0135 * narrow];
			const fresh = this.#hills[at + 2] < 0.001; // a new hill grows where it stands
			for (let j = 0; j < 4; j++) if (on || j === 2) this.#hills[at + j] = mix(this.#hills[at + j], goal[j], fresh && j !== 2 ? 1 : k);
		}
	}

	/** Downhill along the cloth, off the rim and off one another. */
	#roll(dt: number) {
		const t = this.#time;
		for (const a of this.#rollers) {
			const e = 0.004;
			a.u -= ((height(a.x + e, a.y, t) - height(a.x - e, a.y, t)) / (2 * e)) * 0.55 * dt;
			a.v -= ((height(a.x, a.y + e, t) - height(a.x, a.y - e, t)) / (2 * e)) * 0.55 * dt;
			const rim = (x: number) => (Math.abs(x) > 0.4 ? -Math.sign(x) * (Math.abs(x) - 0.4) * 22 * dt : 0);
			a.u += rim(a.x);
			a.v += rim(a.y);
			for (const b of this.#rollers) {
				const [dx, dy] = [a.x - b.x, a.y - b.y];
				const far = Math.hypot(dx, dy);
				const room = 0.0165 * (a.r + b.r);
				if (a !== b && far < room && far > 0) (a.u += (dx / far) * (room - far) * 40 * dt), (a.v += (dy / far) * (room - far) * 40 * dt);
			}
			const slow = Math.exp(-dt * 0.55);
			a.x = Math.max(-0.49, Math.min(0.49, a.x + (a.u *= slow) * dt));
			a.y = Math.max(-0.49, Math.min(0.49, a.y + (a.v *= slow) * dt));
		}
	}

	#sway(x: number, y: number) {
		let d = 0;
		for (let k = 0; k < 24; k += 4) {
			const [dx, dy, old, deep] = this.#drops.subarray(k, k + 4);
			const far = Math.hypot(x - dx, y - dy) - old * 380;
			d += deep * Math.exp(-old * 1.7) * Math.exp((-far * far) / 9000) * Math.cos(far / 42);
		}
		return d;
	}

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

		gl.enable(gl.DEPTH_TEST);
		gl.bindVertexArray(this.#mesh);
		this.#cloth.set({
			...all, uPose: [POSES[pose]], uBox: [box.x, box.y, box.w, box.h], uTime: this.#time, uLean: [this.#lean[0] * 0.5, this.#lean[1] * 0.36], uWobble: this.#wobble * 0.04,
			'uHills[0]': this.#hills, 'uDrops[0]': this.#drops, uAlpha: entered
		});
		gl.drawElements(gl.TRIANGLES, this.#count, gl.UNSIGNED_SHORT, 0);

		if (pose === 'cloth') {
			gl.bindVertexArray(this.#none);
			gl.depthMask(false);
			const t = this.#time;
			const size = box.w * 0.86;
			for (const ball of this.#rollers) {
				const e = 0.004;
				const slope = [height(ball.x + e, ball.y, t) - height(ball.x - e, ball.y, t), height(ball.x, ball.y + e, t) - height(ball.x, ball.y - e, t)].map((v) => v / (2 * e));
				const long = Math.hypot(slope[0], 1, slope[1]);
				const r = ball.r * 0.0125;
				// the ball lies on the cloth, so its middle is one radius away from it
				const p = seen([ball.x - (slope[0] / long) * r, height(ball.x, ball.y, t) + r / long, ball.y - (slope[1] / long) * r], t).map((v) => v * size);
				const d = this.#sway(box.x + p[0], box.y + p[1]);
				const [X, Y, Z] = [box.x + p[0], box.y + p[1] - d * 0.75, p[2] + d];
				const k = 1700 / (1700 - Z);
				this.#ball.set({ ...all, uBall: [W / 2 + (X - W / 2) * k, H / 2 + (Y - H / 2) * k, r * size * k * entered], uBallSize: r * size * k * this.#scale, uHot: ball.hot * 0.62, uDeep: -(Z + r * size * 0.6) / 4000 });
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
			gl.depthMask(true);
		}
		gl.disable(gl.DEPTH_TEST);

		if (pose === 'wave') {
			gl.bindVertexArray(this.#none);
			for (const ball of this.balls) {
				const x = box.x + (ball.at - 0.5) * box.w;
				const y = box.y - wave(ball.at, this.#time) * box.h * 0.5;
				const d = this.#sway(x, y);
				const r = (ball.big ? 13 : 9) * entered;
				this.#ball.set({ ...all, uBall: [x, y - d * 0.75 - r * 0.86, r], uBallSize: r * this.#scale, uHot: ball.hot ? 1 : 0, uDeep: 0 });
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

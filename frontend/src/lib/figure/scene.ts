import { Program } from '$lib/gl';
import { COMMON, FULL_VERTEX, GLOW_FRAGMENT } from '$lib/cloth/shaders';
import { figures, type FigureName, type Piece } from './figures';

const VERTEX = `#version 300 es
precision highp float;
in vec4 aA, aB, aC;
uniform vec2 uRes; uniform float uUnit;
out float vTurn; out vec2 vP; out vec2 vR; out vec3 vHeat; out float vLong, vOpen, vFar; out vec2 vDir;
void main(){
	vec2 d = aB.xy - aA.xy; float l = length(d); vec2 u = l > .01 ? d / l : vec2(1., 0.), n = vec2(-u.y, u.x);
	float r = max(aA.w, aB.w) + 1.5; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vP = vec2(mix(-r, l + r, c.x), mix(-r, r, c.y));
	vR = vec2(aA.w, aB.w); vHeat = aC.xyz; vOpen = aC.w; vLong = l; float deep = (aB.z - aA.z) * uUnit; vTurn = abs(deep) / max(length(vec2(l, deep)), .01); vDir = u; vFar = mix(aA.z, aB.z, c.x);
	gl_Position = vec4(((aA.xy + u * vP.x + n * vP.y) / uRes * 2. - 1.) * vec2(1., -1.), 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vP, vR, vDir; in vec3 vHeat; in float vLong, vOpen, vFar, vTurn;
uniform float uAlpha; out vec4 o;
${COMMON}
void main(){
	float t = vLong > .01 ? clamp(vP.x / vLong, 0., 1.) : 0., r = mix(vR.x, vR.y, t), px = .7 / uDot;
	vec2 q = vP - vec2(t * vLong, 0.);
	float past = q.x; if (vOpen > .5) { past /= clamp(vTurn * 1.08, .22, 1.); q.x = 0.; } // the end of a tube is seen as an ellipse
	float d = length(vec2(past, q.y)), a = smoothstep(r + px, r - px, d) * min(1., r / px) * vHeat.z; if (a <= .004) discard;
	vec2 m = q / max(r, .01); m = vDir * m.x + vec2(-vDir.y, vDir.x) * m.y; vec3 n = vec3(m, sqrt(max(0., 1. - dot(m, m))));
	float key = max(dot(n, normalize(vec3(-.5, -.62, .6))), 0.), low = max(dot(n, normalize(vec3(.75, .4, .35))), 0.);
	float light = .74 * key * key + .16 * low, heat = clamp(mix(vHeat.x, vHeat.y, t), 0., 1.), g = grain();
	// at night the lit pieces go to white, on a white page to deep blue
	float b = mix(.14 + .48 * heat + light * .52, mix(.56, .10, heat) + light * mix(.34, .42, heat), uDay);
	b = mix(b, mix(b * .62, mix(b, .82, .42), uDay), clamp(.5 - vFar * .62, 0., 1.)); // what lies further back recedes into the page
	o = vec4(ramp(b + g * (.05 + .05 * smoothstep(.75, .2, b))), 1.) * a * uAlpha;
}`;

const SIZE = 12;
const smooth = (x: number) => x * x * (3 - 2 * x);

/** One figure of balls and rods. It can be taken and turned, lights up near the pointer and turns into another. */
export class FigureScene {
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#name: FigureName;
	#glow: number;
	#pieces;
	#air;
	#full;
	#vao;
	#buffer;
	#data = new Float32Array(900 * SIZE);
	#out: Piece[] = [];
	#before: Piece[] = [];
	#change = 0;
	#pace = 1.5;
	#time = 4;
	#yaw = 0.5;
	#pitch = 0;
	#speed = [0, 0];
	#held: { x: number; y: number; at: number } | null = null;
	#pointer = [-999, -999];
	#warm = 0;
	#day = 0;
	#dayGoal = 0;
	#moving = true;
	#seen = false;
	#age = 0;
	#last = 0;
	#request = 0;
	#scale = Math.min(2, devicePixelRatio || 1);
	#stop: (() => void)[] = [];

	static create(canvas: HTMLCanvasElement, name: FigureName, glow: number) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
		return gl ? new FigureScene(gl, canvas, name, glow) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, name: FigureName, glow: number) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#name = name;
		this.#glow = glow;
		this.#pieces = new Program(gl, VERTEX, FRAGMENT, ['aA', 'aB', 'aC']);
		this.#air = new Program(gl, FULL_VERTEX, GLOW_FRAGMENT);
		this.#full = gl.createVertexArray();
		this.#vao = gl.createVertexArray();
		this.#buffer = gl.createBuffer();
		gl.bindVertexArray(this.#vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.#data.byteLength, gl.DYNAMIC_DRAW);
		for (const i of [0, 1, 2]) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SIZE * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		const on = (target: EventTarget, name: string, act: (e: PointerEvent) => void) => {
			target.addEventListener(name, act as EventListener, { passive: true });
			this.#stop.push(() => target.removeEventListener(name, act as EventListener));
		};
		on(canvas, 'pointerdown', (e) => {
			canvas.setPointerCapture(e.pointerId);
			this.#held = { x: e.clientX, y: e.clientY, at: performance.now() };
			this.#speed = [0, 0];
		});
		on(window, 'pointermove', (e) => {
			if (!this.#seen) return;
			const b = canvas.getBoundingClientRect();
			this.#pointer = [e.clientX - b.left, e.clientY - b.top];
			if (!this.#held) return;
			const now = performance.now();
			const [dx, dy] = [(e.clientX - this.#held.x) * 0.008, (e.clientY - this.#held.y) * 0.006];
			const dt = Math.max(0.008, (now - this.#held.at) / 1000);
			this.#yaw += dx;
			this.#pitch = Math.max(-1.2, Math.min(1.2, this.#pitch + dy));
			this.#speed = [this.#speed[0] * 0.5 + (dx / dt) * 0.5, this.#speed[1] * 0.5 + (dy / dt) * 0.5];
			this.#held = { x: e.clientX, y: e.clientY, at: now };
			this.wake();
		});
		const drop = () => {
			if (this.#held && performance.now() - this.#held.at > 90) this.#speed = [0, 0];
			this.#held = null;
		};
		on(window, 'pointerup', drop);
		on(window, 'pointercancel', drop);
		on(document, 'visibilitychange', () => this.wake());
		const size = new ResizeObserver(this.wake);
		size.observe(canvas);
		const sight = new IntersectionObserver(([entry]) => {
			this.#seen = entry.isIntersecting;
			this.wake();
		});
		sight.observe(canvas);
		this.#stop.push(() => (size.disconnect(), sight.disconnect()));
	}

	set theme(name: 'light' | 'dark') {
		this.#dayGoal = name === 'light' ? 1 : 0;
		if (!this.#age || !this.#moving) this.#day = this.#dayGoal;
		this.wake();
	}
	set moving(on: boolean) {
		this.#moving = on;
		this.wake();
	}
	/** Turns the pieces into those of another figure. */
	set figure(name: FigureName) {
		if (name === this.#name) return;
		this.#before = this.#out;
		this.#out = [];
		this.#change = this.#moving && this.#before.length ? 0 : 1;
		this.#pace = 0.7;
		this.#name = name;
		this.wake();
	}

	wake = () => {
		if (!this.#request) this.#request = requestAnimationFrame(this.#frame);
	};

	#frame = (now: number) => {
		this.#request = 0;
		if (document.hidden || !this.#seen) {
			this.#last = 0;
			return;
		}
		const gap = this.#last ? (now - this.#last) / 1000 : 1 / 60;
		const dt = Math.min(0.05, gap);
		this.#last = now;
		this.#age += Math.min(gap, 0.4);
		const figure = figures[this.#name];
		if (this.#moving) this.#time += dt;
		this.#change = Math.min(1, this.#change + dt / this.#pace);
		if (!this.#held) {
			if (this.#moving) this.#yaw += (figure.spin + this.#speed[0]) * dt;
			this.#pitch = this.#pitch * Math.exp(-dt * 0.7) + this.#speed[1] * dt * (this.#moving ? 1 : 0);
			this.#speed = this.#speed.map((v) => v * Math.exp(-dt * 2.2));
			if (!figure.spin && this.#moving) this.#yaw += (0.35 * Math.sin(this.#time * 0.3) - (((this.#yaw + Math.PI) % (2 * Math.PI)) - Math.PI)) * (1 - Math.exp(-dt * 1.2));
		}
		this.#day += (this.#dayGoal - this.#day) * (this.#moving ? 1 - Math.exp(-dt * 9) : 1);
		const [W, H] = [this.#canvas.clientWidth, this.#canvas.clientHeight];
		const inside = this.#pointer[0] > 0 && this.#pointer[1] > 0 && this.#pointer[0] < W && this.#pointer[1] < H;
		this.#warm += ((inside ? 1 : 0) - this.#warm) * (1 - Math.exp(-dt * 6));
		this.#draw(W, H);
		if (this.#moving || this.#held) this.wake();
		else this.#last = 0;
	};

	#draw(W: number, H: number) {
		const gl = this.#gl;
		const [w, h] = [Math.round(W * this.#scale), Math.round(H * this.#scale)];
		if (!w || !h) return;
		if (this.#canvas.width !== w || this.#canvas.height !== h) {
			this.#canvas.width = w;
			this.#canvas.height = h;
		}
		const figure = figures[this.#name];
		const goal: Piece[] = [];
		figure.make(this.#time, goal);
		let out = goal;
		if (this.#change < 1 && this.#moving) {
			// piece by piece, the first ones first
			const n = Math.max(goal.length, this.#before.length);
			out = [];
			for (let i = 0; i < n; i++) {
				const [a, b] = [this.#before[i], goal[i]];
				const m = smooth(Math.max(0, Math.min(1, this.#change * 1.5 - (0.5 * i) / n)));
				const [from, to] = [a ?? b, b ?? a];
				const p = from.map((v, k) => v + (to[k] - v) * m) as Piece;
				if (!a) (p[3] *= m), (p[7] *= m);
				if (!b) (p[3] *= 1 - m), (p[7] *= 1 - m);
				if (!a || !b || from[11] !== to[11]) p[11] = 0; // round ends while the pieces find their places
				out.push(p);
			}
		}
		this.#out = out;

		// turned and brought into perspective here, so that they can be put in order from back to front
		const R = Math.min(W, H) * 0.42;
		const [cy, sy, cp, sp] = [Math.cos(this.#yaw), Math.sin(this.#yaw), Math.cos(figure.tilt + this.#pitch), Math.sin(figure.tilt + this.#pitch)];
		const D = 4.2;
		const rows = out.map((p) => {
			const end = (o: number) => {
				const [x, y, z] = [p[o] * cy + p[o + 2] * sy, p[o + 1], p[o + 2] * cy - p[o] * sy];
				const [v, d] = [y * cp - z * sp, y * sp + z * cp];
				const k = D / (D - d);
				return [W / 2 + x * k * R, H / 2 - v * k * R, d, p[o + 3] * k * R];
			};
			const [a, b] = [end(0), end(4)];
			return { z: (a[2] + b[2]) / 2 + (p[0] === p[4] && p[1] === p[5] && p[2] === p[6] ? p[3] * 0.6 : 0), a, b, p };
		});
		rows.sort((a, b) => a.z - b.z);
		if (rows.length * SIZE > this.#data.length) this.#data = new Float32Array(rows.length * SIZE * 1.3);
		const near = Math.min(W, H) * 0.13;
		const touch = (x: number, y: number, z: number) => (z > -0.35 ? this.#warm * 0.8 * Math.exp(-((x - this.#pointer[0]) ** 2 + (y - this.#pointer[1]) ** 2) / (near * near)) : 0);
		rows.forEach(({ a, b, p }, i) => {
			this.#data.set(a, i * SIZE);
			this.#data.set(b, i * SIZE + 4);
			this.#data.set([p[8] + touch(a[0], a[1], a[2]), p[9] + touch(b[0], b[1], b[2]), p[10], p[11]], i * SIZE + 8);
		});

		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		const entered = this.#moving ? smooth(Math.min(1, this.#age / 0.8)) : 1;
		const all = { uDot: this.#scale, uDay: this.#day, uRes: [W, H] };
		if (this.#glow) {
			gl.bindVertexArray(this.#full);
			this.#air.set({ ...all, uAt: [W / 2, H * 0.5], uWide: [Math.min(W, H * 1.5) * 0.3, H * 0.27], uStrength: this.#glow * entered, uFloor: 1 });
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
		gl.bindVertexArray(this.#vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
		gl.bufferData(gl.ARRAY_BUFFER, this.#data, gl.DYNAMIC_DRAW, 0, rows.length * SIZE);
		this.#pieces.set({ ...all, uAlpha: entered, uUnit: R });
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.length);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#stop.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

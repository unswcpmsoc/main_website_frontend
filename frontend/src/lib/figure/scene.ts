import { Program } from '$lib/gl';
import { figures, write, type Dots, type FigureName } from './figures';

// Drawn like an engraving: every dot has its own threshold and shows only where the figure is dark
// enough for it (on white) or light enough (at night). So the shading itself is made of grain.
const VERTEX = `#version 300 es
precision highp float;
in vec4 aP, aN, bP, bN;
uniform vec2 uRes, uPointer; uniform vec4 uTurn;
uniform float uTime, uChange, uEnter, uR, uDot, uDay, uWarm, uVeil, uBig, uWord;
out vec4 vInk;
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void ripple(inout vec3 p, inout vec3 n, float on){
	if (on < .5 || on > 1.5) return;
	float r = length(p.xz), a = r * 15. - uTime * 1.5, k = .25 * exp(-r * 1.7), y = k * cos(a), s = -1.7 * y - 15. * k * sin(a);
	p.y = y; vec2 d = p.xz / max(r, 1e-3); n = normalize(vec3(-s * d.x, 1., -s * d.y));
}
void main(){
	float own = hash(float(gl_VertexID % 65536) + .5), other = hash(float(gl_VertexID % 65536) + 7.7);
	vec3 p = aP.xyz, n = aN.xyz, q = bP.xyz, m = bN.xyz; ripple(p, n, aN.w); ripple(q, m, bN.w);
	// into a word the dots go one after the other, as if it were written by hand
	float word = step(.01, uWord), wait = mix(.45, 1.3, word); q *= mix(1., uWord, word);
	float t = clamp(uChange * (1. + wait) - wait * mix(other, bP.w * .94 + other * .06, word), 0., 1.); t = t * t * (3. - 2. * t);
	p = mix(p, q, t) * (1. + .22 * sin(3.14159 * t) * (own - .3)); n = mix(n, m, t);
	float flow = mix(aP.w, bP.w, step(.5, t)), cloud = mix(step(1.5, aN.w), step(1.5, bN.w), t);
	// the dots come together out of a loose cloud
	float in_ = clamp(uEnter * 1.5 - .5 * other, 0., 1.); in_ = 1. - pow(1. - in_, 3.); p *= 1. + (1. - in_) * (.12 + .5 * own);
	p = vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y); n = vec3(n.x * uTurn.x + n.z * uTurn.y, n.y, n.z * uTurn.x - n.x * uTurn.y);
	p = vec3(p.x, p.y * uTurn.z - p.z * uTurn.w, p.y * uTurn.w + p.z * uTurn.z); n = vec3(n.x, n.y * uTurn.z - n.z * uTurn.w, n.y * uTurn.w + n.z * uTurn.z);
	float k = 4.4 / (4.4 - p.z); vec2 s = uRes * .5 + vec2(p.x, -p.y) * k * uR;
	// the pointer parts them like sand
	vec2 away = s - uPointer; float near = uWarm * exp(-dot(away, away) / (uR * uR * .05));
	s += normalize(away + 1e-3) * near * uR * .13 * (.35 + own);
	gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), -p.z * .4, 1.);
	if (uVeil > .5) { // first pass: a veil of wide spots that hides whatever lies behind the figure
		gl_Position.z += mix(.02, .007, word * step(.5, uChange)) + (1. - smoothstep(.8, 1., min(abs(uChange * 2. - 1.), uEnter))) * 1.2 + near; gl_PointSize = cloud > .3 ? 0. : uBig * uDot * k;
		if (cloud > .3) gl_Position = vec4(3., 3., 3., 1.);
		vInk = vec4(0.); return;
	}
	if (n.z < 0.) n = -n; n = normalize(n + vec3(0., 0., 1e-3));
	float key = max(dot(n, normalize(vec3(-.52, .62, .58))), 0.), low = max(dot(n, normalize(vec3(.8, -.3, .4))), 0.), rim = pow(1. - n.z, 2.5);
	float light = .04 + .92 * key * key + .13 * low, deep = mix(smoothstep(-1.1, .9, p.z), 1., word * t);
	float wave = fract(flow - uTime * .055), glow = exp(-pow((wave - .5) / .13, 2.));
	float day = clamp(1.08 - light * .98 + .45 * rim, .12, 1.) * mix(.45, 1., deep), night = clamp(light * .95 + .30 * rim + .05, 0., 1.) * mix(.35, 1., deep);
	float crowd = .30 + .45 * deep + .2 * sin(flow * 6.28 * 3.);
	day = mix(day, crowd, cloud); night = mix(night, crowd, cloud);
	float ink = mix(night, day, uDay); ink = clamp(ink + .16 * word * t + glow * .16 * (1. - cloud) * ink + near * .3, 0., 1.);
	float size = smoothstep(own - .10, own + .16, ink) * in_;
	vec3 white = mix(mix(vec3(.20,.56,.72), vec3(.10,.40,.55), smoothstep(.15, .7, ink)), vec3(.03,.20,.30), smoothstep(.7, 1., ink));
	vec3 dark = mix(vec3(.10,.42,.58), vec3(.90,.97,1.), smoothstep(.15, .95, ink));
	vInk = vec4(mix(dark, white, uDay), min(1., size * 1.6) * mix(.55, 1., deep));
	gl_PointSize = max(1., (.75 + .85 * size) * clamp(uR / 190., .7, 1.25) * k * uDot) + 1.;
	if (size < .03) gl_Position = vec4(3., 3., 3., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vInk; uniform float uVeil; out vec4 o;
void main(){
	vec2 q = gl_PointCoord * 2. - 1.; float r = length(q);
	if (uVeil > .5) { if (r > 1.) discard; o = vec4(0.); return; }
	float a = smoothstep(1., .45, r) * vInk.a; o = vec4(vInk.rgb, 1.) * a;
}`;

const MOST = 90_000; // dots at most
const written = new Map<string, Dots>();
const dotsOfWord = (word: string) => {
	let dots = written.get(word);
	if (!dots) written.set(word, (dots = write(word, MOST)));
	return dots;
};
const made = new Map<FigureName, Dots>(); // a figure is worked out once and shared by all pictures
const dotsOf = (name: FigureName) => {
	let dots = made.get(name);
	if (!dots) made.set(name, (dots = figures[name].make(MOST)));
	return dots;
};
/** One figure of dots. It can be taken and turned, parts round the pointer and turns into another figure. */
export class FigureScene {
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#name: FigureName;
	#program;
	#vao;
	#from: WebGLBuffer;
	#to: WebGLBuffer;
	#change = 1;
	#word = false;
	#writes = false;
	#tilt;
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

	static create(canvas: HTMLCanvasElement, name: FigureName, word = '') {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
		return gl ? new FigureScene(gl, canvas, name, word) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, name: FigureName, word: string) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#name = name;
		this.#word = !!word;
		if (word) this.#change = 0;
		this.#tilt = figures[name].tilt;
		this.#program = new Program(gl, VERTEX, FRAGMENT, ['aP', 'aN', 'bP', 'bN']);
		this.#vao = gl.createVertexArray();
		gl.bindVertexArray(this.#vao);
		[this.#from, this.#to] = [0, 2].map((first) => {
			const buffer = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, first && word ? dotsOfWord(word) : dotsOf(name), gl.DYNAMIC_DRAW);
			for (const i of [0, 1]) {
				gl.enableVertexAttribArray(first + i);
				gl.vertexAttribPointer(first + i, 4, gl.FLOAT, false, 32, i * 16);
			}
			return buffer;
		});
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
	/** Unwinds the figure into its word, or winds it up again; it may turn back at any moment. */
	set writes(on: boolean) {
		this.#writes = on;
		this.wake();
	}
	/** Scatters the dots and gathers them again as another figure. */
	set figure(name: FigureName) {
		if (name === this.#name || this.#word) return;
		const gl = this.#gl;
		const load = (buffer: WebGLBuffer, which: FigureName) => {
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, dotsOf(which));
		};
		// turned back half way: the dots go home the way they came
		load(this.#from, this.#name);
		load(this.#to, name);
		this.#change = this.#moving && this.#age ? 0 : 1;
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
		const writes = this.#word && this.#writes;
		if (this.#word) this.#change = this.#moving ? Math.max(0, Math.min(1, this.#change + (writes ? dt / 1.5 : -dt / 1.1))) : +writes;
		else this.#change = this.#moving ? Math.min(1, this.#change + dt / 1.1) : 1;
		this.#tilt += ((writes ? 0.1 : figure.tilt) - this.#tilt) * (this.#moving ? 1 - Math.exp(-dt * 4) : 1);
		if (!this.#held) {
			if (writes) {
				// a word is read from the front
				const front = Math.round(this.#yaw / (2 * Math.PI)) * 2 * Math.PI + (this.#moving ? 0.14 * Math.sin(this.#time * 0.7) : 0);
				this.#yaw += (front - this.#yaw) * (this.#moving ? 1 - Math.exp(-dt * 3.2) : 1);
			} else if (this.#moving) this.#yaw += (figure.spin + this.#speed[0]) * dt;
			this.#pitch = this.#pitch * Math.exp(-dt * 0.7) + this.#speed[1] * dt * (this.#moving ? 1 : 0);
			this.#speed = this.#speed.map((v) => v * Math.exp(-dt * 2.2));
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
		const R = Math.min(W, H) * 0.41;
		const n = Math.min(MOST, Math.round(16_000 + R * R * 1.9));
		const pitch = this.#tilt + this.#pitch;
		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.bindVertexArray(this.#vao);
		const values = {
			uRes: [W, H], uPointer: this.#pointer, uTurn: new Float32Array([Math.cos(this.#yaw), Math.sin(this.#yaw), Math.cos(pitch), Math.sin(pitch)]), uTime: this.#time,
			uChange: this.#change, uEnter: this.#moving ? Math.min(1, this.#age / 1.6) : 1, uR: R, uDot: this.#scale, uDay: this.#day, uWarm: this.#moving ? this.#warm * (this.#word ? 1 - 0.8 * this.#change : 1) : 0, uWord: this.#word ? Math.min(1.5, (W * 0.47) / R) : 0, uBig: Math.max(4, Math.min(8, R * 0.036))
		};
		for (const veil of [1, 0]) {
			gl.colorMask(!veil, !veil, !veil, !veil);
			gl.depthMask(!!veil);
			this.#program.set({ ...values, uVeil: veil });
			gl.drawArrays(gl.POINTS, 0, n);
		}
		gl.depthMask(true);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#stop.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

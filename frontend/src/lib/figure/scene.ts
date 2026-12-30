import { Program } from '$lib/gl';
import { figures, type Dots, type Figure, type FigureName } from './figures';
import { Sorter } from './moves';

// Drawn like an engraving: every dot has its own threshold and shows only where the figure is dark
// enough for it (on white) or light enough (at night). So the shading itself is made of grain.
const VERTEX = `#version 300 es
precision highp float;
in vec4 aP, aN, bP, bN;
uniform vec2 uRes, uPointer; uniform vec4 uTurn;
uniform float uTime, uChange, uEnter, uR, uDot, uDay, uWarm, uVeil, uSide, uBig, uBold;
uniform vec4 uColumns[9];
out vec4 vInk;
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void ripple(inout vec3 p, inout vec3 n, float on){
	if (on < .5 || on > 1.5) return;
	float r = length(p.xz), a = r * 15. - uTime * 1.5, k = .25 * exp(-r * 1.7), y = k * cos(a), s = -1.7 * y - 15. * k * sin(a);
	p.y = y; vec2 d = p.xz / max(r, 1e-3); n = normalize(vec3(-s * d.x, 1., -s * d.y));
}
/** columns go to their places; gives how much one stands out */
float act(inout vec3 p, float kind){
	if (kind < 9.5) return 0.;
	vec4 c = uColumns[int(kind - 9.5)]; p += vec3(c.x, 0., c.y); return c.z;
}
void main(){
	float own = hash(float(gl_VertexID % 65536) + .5), other = hash(float(gl_VertexID % 65536) + 7.7);
	vec3 p = aP.xyz, n = aN.xyz, q = bP.xyz, m = bN.xyz; ripple(p, n, aN.w); ripple(q, m, bN.w);
	float hot = act(p, aN.w), hotter = act(q, bN.w);
	float t = clamp(uChange * 1.45 - .45 * other, 0., 1.); t = t * t * (3. - 2. * t);
	float side = step(.5, t), thin = sin(3.14159 * t); if (uVeil > .5) t = uSide; // the veil always has the shape of a finished figure
	p = mix(p, q, t) * (1. + .22 * sin(3.14159 * t) * (own - .3)); n = mix(n, m, t);
	float flow = mix(aP.w, bP.w, step(.5, t)), cloud = mix(float(aN.w == 2.), float(bN.w == 2.), t); hot = mix(hot, hotter, t);
	// the dots come together out of a loose cloud
	float in_ = clamp(uEnter * 1.5 - .5 * other, 0., 1.); in_ = uVeil > .5 ? 1. : 1. - pow(1. - in_, 3.); float spread = 1. + (1. - in_) * (.12 + .5 * own); p *= spread;
	p = vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y); n = vec3(n.x * uTurn.x + n.z * uTurn.y, n.y, n.z * uTurn.x - n.x * uTurn.y);
	p = vec3(p.x, p.y * uTurn.z - p.z * uTurn.w, p.y * uTurn.w + p.z * uTurn.z); n = vec3(n.x, n.y * uTurn.z - n.z * uTurn.w, n.y * uTurn.w + n.z * uTurn.z);
	float k = 4.4 / (4.4 - p.z); vec2 s = uRes * .5 + vec2(p.x, -p.y) * k * uR;
	// the pointer parts them like sand
	vec2 away = s - uPointer; float near = uWarm * exp(-dot(away, away) / (uR * uR * .05));
	s += normalize(away + 1e-3) * near * uR * .13 * (.35 + own);
	gl_Position = vec4((s / uRes * 2. - 1.) * vec2(1., -1.), -p.z / spread * .4 - (spread - 1.) * .5, 1.); // hidden or not is settled by where a dot will land, with some leeway on the way there
	if (n.z < 0.) n = -n; n = normalize(n + vec3(0., 0., 1e-3));
	if (uVeil > .5) { // first pass: a veil of discs that lie in the surface and hide whatever is behind it
		gl_Position.z += .012 + near; gl_PointSize = uBig * uDot * k;
		if (cloud > .3) gl_Position = vec4(3., 3., 3., 1.);
		vInk = vec4(n, uBig / uR * .1); return; // its slope, and how much depth its radius is
	}
	float key = max(dot(n, normalize(vec3(-.52, .62, .58))), 0.), low = max(dot(n, normalize(vec3(.8, -.3, .4))), 0.), rim = pow(1. - n.z, 2.5);
	float light = .04 + .92 * key * key + .13 * low, deep = smoothstep(-1.1, .9, p.z);
	float wave = fract(flow - uTime * .055), glow = exp(-pow((wave - .5) / .13, 2.));
	float day = clamp(1.08 - light * .98 + .45 * rim, .12, 1.) * mix(.45, 1., deep), night = clamp(light * .95 + .30 * rim + .05, 0., 1.) * mix(.35, 1., deep);
	float crowd = .30 + .45 * deep + .2 * sin(flow * 6.28 * 3.);
	day = mix(day, crowd, cloud); night = mix(night, crowd, cloud);
	float ink = mix(night, day, uDay); ink = clamp(ink + uBold * mix(1.5, .8, uDay) * smoothstep(0., .2, ink) + .34 * hot + glow * .16 * (1. - cloud) * ink + near * .3, 0., 1.);
	float size = smoothstep(own - .10, own + .16, ink) * smoothstep(.3, 1., in_) * (1. - .65 * thin * thin); // a dot is faint until it lands
	vec3 white = mix(mix(vec3(.20,.56,.72), vec3(.10,.40,.55), smoothstep(.15, .7, ink)), vec3(.03,.20,.30), smoothstep(.7, 1., ink));
	vec3 dark = mix(vec3(.10,.42,.58), vec3(.90,.97,1.), smoothstep(.15, .95, ink));
	vInk = vec4(mix(dark, white, uDay), min(1., size * 1.6) * mix(.55, 1., deep));
	gl_PointSize = max(1., (.75 + .85 * size) * clamp(uR / 190., .7, 1.25) * k * uDot) + 1.;
	if (size < .03 || side != uSide) gl_Position = vec4(3., 3., 3., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vInk; uniform float uVeil; out vec4 o;
void main(){
	vec2 q = gl_PointCoord * 2. - 1.; float r = length(q);
	gl_FragDepth = gl_FragCoord.z;
	if (uVeil > .5) { // seen from the side a disc is narrow, so it never covers the surface beside it
		float up = (vInk.y * q.y - vInk.x * q.x) / max(vInk.z, .04);
		if (r * r + up * up > 1.) discard;
		gl_FragDepth -= up * vInk.w; o = vec4(0.); return;
	}
	float a = smoothstep(1., .45, r) * vInk.a; o = vec4(vInk.rgb, 1.) * a;
}`;

const MOST = 90_000; // dots at most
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
	#tilt;
	#share;
	#time = 4;
	#sorter = new Sorter();
	#yaw = 0.5;
	#pitch = 0;
	#speed = [0, 0];
	#held: { x: number; y: number; at: number } | null = null;
	#pointer = [-999, -999];
	#warm = 0;
	#day = 0;
	#moving = true;
	#seen = false;
	#age = 0;
	#last = 0;
	#request = 0;
	#scale = Math.min(2, devicePixelRatio || 1);
	#stop: (() => void)[] = [];

	static create(canvas: HTMLCanvasElement, name: FigureName) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
		return gl ? new FigureScene(gl, canvas, name) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, name: FigureName) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#name = name;
		const figure: Figure = figures[name];
		this.#tilt = figure.tilt;
		this.#yaw = figure.front ?? 0.5;
		this.#share = figure.share ?? 1;
		this.#program = new Program(gl, VERTEX, FRAGMENT, ['aP', 'aN', 'bP', 'bN']);
		this.#vao = gl.createVertexArray();
		gl.bindVertexArray(this.#vao);
		[this.#from, this.#to] = [0, 2].map((first) => {
			const buffer = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, dotsOf(name), gl.DYNAMIC_DRAW);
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
		this.#day = name === 'light' ? 1 : 0; // at once: the circle of the new theme is the transition
		this.wake();
	}
	set moving(on: boolean) {
		this.#moving = on;
		this.wake();
	}
	/** Scatters the dots and gathers them again as another figure. */
	set figure(name: FigureName) {
		if (name === this.#name) return;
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
		const figure: Figure = figures[this.#name];
		if (this.#moving) this.#time += dt;
		if (this.#moving && this.#name === 'sorting') this.#sorter.step(dt);
		this.#change = this.#moving ? Math.min(1, this.#change + dt / 1.1) : 1;
		this.#tilt += (figure.tilt - this.#tilt) * (this.#moving ? 1 - Math.exp(-dt * 4) : 1);
		this.#share += ((figure.share ?? 1) - this.#share) * (this.#moving ? 1 - Math.exp(-dt * 4) : 1);
		if (!this.#held) {
			if (this.#moving) this.#yaw += (figure.spin + this.#speed[0]) * dt;
			if (this.#moving && figure.front !== undefined) {
				const round = 2 * Math.PI;
				const goal = figure.front + 0.3 * Math.sin(this.#time * 0.45) + Math.round((this.#yaw - figure.front) / round) * round;
				this.#yaw += (goal - this.#yaw) * (1 - Math.exp(-dt * 1.4));
			}
			this.#pitch = this.#pitch * Math.exp(-dt * 0.7) + this.#speed[1] * dt * (this.#moving ? 1 : 0);
			this.#speed = this.#speed.map((v) => v * Math.exp(-dt * 2.2));
		}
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
		const n = Math.min(MOST, Math.round((16_000 + R * R * 1.9) * this.#share));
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
			'uColumns[0]': this.#sorter.values,
			uBold: (1 - this.#share) * 0.45, uChange: this.#change, uEnter: this.#moving ? Math.min(1, this.#age / 1.6) : 1, uR: R, uDot: this.#scale, uDay: this.#day, uWarm: this.#moving ? this.#warm : 0, uBig: Math.max(5, Math.min(10, R * 0.045))
		};
		// While one figure turns into another, the dots still near the first are hidden by its shape, the others
		// by the shape of the second. So the far side never shows through, whatever is on its way.
		for (const side of this.#change < 1 ? [0, 1] : [1]) {
			gl.depthMask(true);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			for (const veil of [1, 0]) {
				gl.colorMask(!veil, !veil, !veil, !veil);
				gl.depthMask(!!veil);
				this.#program.set({ ...values, uVeil: veil, uSide: side });
				gl.drawArrays(gl.POINTS, 0, n);
			}
		}
		gl.depthMask(true);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#stop.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

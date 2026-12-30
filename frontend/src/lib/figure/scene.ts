import { glslFloat, pixelRatio, Program } from '$lib/gl';
import { catchUp, clamp, MAX_STEP, TAU } from '$lib/maths';
import { CLOUD, figures, FIRST_COLUMN, NUMBERS_PER_DOT, RIPPLE, type Dots, type Figure, type FigureName } from './figures';
import { COLUMNS, Sorter } from './sorter';

// Drawn like an engraving: every dot has its own threshold and shows only where the figure is dark
// enough for it (on white) or light enough (at night). So the shading itself is made of grain.
// Names: a, u and v begin what comes in for every dot, for the whole picture, and from one shader to the next.
// The bare numbers in the light and the colours were chosen by eye.
const VERTEX = `#version 300 es
precision highp float;
// a dot in the figure that is left and in the one that comes: place and how far along, then normal and kind
in vec4 aFromPlace, aFromNormal, aToPlace, aToNormal;
uniform vec2 uSize, uPointer; uniform vec4 uTurn; // uTurn: cos and sin of the turn, cos and sin of the tilt
uniform float uTime, uChange, uEntered, uRadius, uPixelRatio, uLightMode, uPointerStrength, uHiding, uHalf, uDiscSize, uExtraInk;
uniform vec4 uColumns[${COLUMNS}];
out vec4 vInk;
const float PI = 3.14159265, CAMERA_DISTANCE = 4.4; // in radii of the figure
const vec4 NOWHERE = vec4(3., 3., 3., 1.); // outside of the picture
// A number from 0 to 1 that looks random, but is always the same for the same n (the usual one-line hash of shaders)
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
bool isKind(float kind, float wanted){ return abs(kind - wanted) < .5; }
void ripple(inout vec3 p, inout vec3 n, float kind){
	if (!isKind(kind, ${glslFloat(RIPPLE)})) return;
	const float WAVES = 15., FADE = 1.7;
	float r = length(p.xz), angle = r * WAVES - uTime * 1.5, height = .25 * exp(-r * FADE), y = height * cos(angle), slope = -FADE * y - WAVES * height * sin(angle);
	p.y = y; vec2 outward = p.xz / max(r, 1e-3); n = normalize(vec3(-slope * outward.x, 1., -slope * outward.y));
}
/** columns go to their places; gives how much one stands out */
float moveColumn(inout vec3 p, float kind){
	if (kind < ${glslFloat(FIRST_COLUMN)} - .5) return 0.;
	vec4 column = uColumns[int(kind - ${glslFloat(FIRST_COLUMN)} + .5)]; p += vec3(column.x, 0., column.y); return column.z;
}
/** turns round the upright axis, then tips towards the viewer */
vec3 turn(vec3 p){
	p = vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y);
	return vec3(p.x, p.y * uTurn.z - p.z * uTurn.w, p.y * uTurn.w + p.z * uTurn.z);
}
void main(){
	// two numbers of chance for every dot: when it shows, and when it sets off
	float threshold = hash(float(gl_VertexID % 65536) + .5), delay = hash(float(gl_VertexID % 65536) + 7.7);
	vec3 p = aFromPlace.xyz, n = aFromNormal.xyz, toP = aToPlace.xyz, toN = aToNormal.xyz; ripple(p, n, aFromNormal.w); ripple(toP, toN, aToNormal.w);
	float highlight = moveColumn(p, aFromNormal.w), toHighlight = moveColumn(toP, aToNormal.w);
	// from one figure to the other
	float t = clamp(uChange * 1.45 - .45 * delay, 0., 1.); t = t * t * (3. - 2. * t);
	float laterHalf = step(.5, t), underWay = sin(PI * t); if (uHiding > .5) t = uHalf; // what hides always has the shape of a finished figure
	p = mix(p, toP, t) * (1. + .22 * sin(PI * t) * (threshold - .3)); n = mix(n, toN, t);
	float along = mix(aFromPlace.w, aToPlace.w, step(.5, t)), cloud = mix(float(isKind(aFromNormal.w, ${glslFloat(CLOUD)})), float(isKind(aToNormal.w, ${glslFloat(CLOUD)})), t); highlight = mix(highlight, toHighlight, t);
	// the dots come together out of a loose cloud
	float landed = clamp(uEntered * 1.5 - .5 * delay, 0., 1.); landed = uHiding > .5 ? 1. : 1. - pow(1. - landed, 3.);
	float spread = 1. + (1. - landed) * (.12 + .5 * threshold); p *= spread;
	p = turn(p); n = turn(n);
	float zoom = CAMERA_DISTANCE / (CAMERA_DISTANCE - p.z); vec2 s = uSize * .5 + vec2(p.x, -p.y) * zoom * uRadius;
	// the pointer parts them like sand
	vec2 away = s - uPointer; float nearPointer = uPointerStrength * exp(-dot(away, away) / (uRadius * uRadius * .05));
	s += normalize(away + 1e-3) * nearPointer * uRadius * .13 * (.35 + threshold);
	gl_Position = vec4((s / uSize * 2. - 1.) * vec2(1., -1.), -p.z / spread * .4 - (spread - 1.) * .5, 1.); // hidden or not is settled by where a dot will land, with some leeway on the way there
	if (n.z < 0.) n = -n; n = normalize(n + vec3(0., 0., 1e-3));
	if (uHiding > .5) { // first pass: discs that lie in the surface and hide whatever is behind it
		gl_Position.z += .012 + nearPointer; gl_PointSize = uDiscSize * uPixelRatio * zoom;
		if (cloud > .3) gl_Position = NOWHERE;
		vInk = vec4(n, uDiscSize / uRadius * .1); return; // its slope, and how much depth its radius is
	}
	float mainLight = max(dot(n, normalize(vec3(-.52, .62, .58))), 0.), sideLight = max(dot(n, normalize(vec3(.8, -.3, .4))), 0.), rim = pow(1. - n.z, 2.5);
	float light = .04 + .92 * mainLight * mainLight + .13 * sideLight, nearness = smoothstep(-1.1, .9, p.z);
	float glint = exp(-pow((fract(along - uTime * .055) - .5) / .13, 2.)); // it runs along the figure
	float day = clamp(1.08 - light * .98 + .45 * rim, .12, 1.) * mix(.45, 1., nearness), night = clamp(light * .95 + .30 * rim + .05, 0., 1.) * mix(.35, 1., nearness);
	float cloudInk = .30 + .45 * nearness + .2 * sin(along * 2. * PI * 3.);
	day = mix(day, cloudInk, cloud); night = mix(night, cloudInk, cloud);
	float ink = mix(night, day, uLightMode); ink = clamp(ink + uExtraInk * mix(1.5, .8, uLightMode) * smoothstep(0., .2, ink) + .34 * highlight + glint * .16 * (1. - cloud) * ink + nearPointer * .3, 0., 1.);
	float strength = smoothstep(threshold - .10, threshold + .16, ink) * smoothstep(.3, 1., landed) * (1. - .65 * underWay * underWay); // a dot is faint until it lands
	vec3 onLight = mix(mix(vec3(.20,.56,.72), vec3(.10,.40,.55), smoothstep(.15, .7, ink)), vec3(.03,.20,.30), smoothstep(.7, 1., ink));
	vec3 onDark = mix(vec3(.10,.42,.58), vec3(.90,.97,1.), smoothstep(.15, .95, ink));
	vInk = vec4(mix(onDark, onLight, uLightMode), min(1., strength * 1.6) * mix(.55, 1., nearness));
	gl_PointSize = max(1., (.75 + .85 * strength) * clamp(uRadius / 190., .7, 1.25) * zoom * uPixelRatio) + 1.;
	if (strength < .03 || laterHalf != uHalf) gl_Position = NOWHERE;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vInk; uniform float uHiding; out vec4 fragColour;
void main(){
	vec2 place = gl_PointCoord * 2. - 1.; float r = length(place); // from the middle of the dot, in radii
	gl_FragDepth = gl_FragCoord.z;
	if (uHiding > .5) { // seen from the side a disc is narrow, so it never covers the surface beside it
		float rise = (vInk.y * place.y - vInk.x * place.x) / max(vInk.z, .04);
		if (r * r + rise * rise > 1.) discard;
		gl_FragDepth -= rise * vInk.w; fragColour = vec4(0.); return;
	}
	float alpha = smoothstep(1., .45, r) * vInk.a; fragColour = vec4(vInk.rgb, 1.) * alpha;
}`;

// A larger picture gets more dots
const FEWEST_DOTS = 16_000;
const DOTS_PER_PIXEL = 1.9; // for every pixel of its radius squared
const MAX_DOTS = 90_000;
const FIGURE_SIZE = 0.41; // radius of a figure, in widths of its picture
const CHANGE_SECONDS = 1.1; // from one figure to another
const ENTER_SECONDS = 1.6; // out of the loose cloud
const START_YAW = 0.5; // of figures without a front; all angles are in radians
const SWAY = 0.3; // of figures with a front, to either side
const SWAY_SPEED = 0.45;
const MAX_PITCH = 1.2;
const YAW_PER_PIXEL = 0.008; // when it is taken and turned
const PITCH_PER_PIXEL = 0.006;
const HELD_STILL_MS = 90; // before it is let go: then it doesn't fly on

const madeDots = new Map<FigureName, Dots>(); // a figure is worked out once and shared by all pictures
const dotsOf = (name: FigureName) => {
	let dots = madeDots.get(name);
	if (!dots) madeDots.set(name, (dots = figures[name].make(MAX_DOTS)));
	return dots;
};
/** One figure of dots. It can be taken and turned, parts round the pointer and turns into another figure. */
export class FigureScene {
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#name: FigureName;
	#program;
	#vao;
	#fromBuffer: WebGLBuffer;
	#toBuffer: WebGLBuffer;
	#change = 1; // how far one figure has turned into the next
	#tilt;
	#share;
	#time = 4;
	#sorter = new Sorter();
	#yaw = START_YAW;
	#pitch = 0;
	#speed = [0, 0];
	#drag: { x: number; y: number; time: number } | null = null;
	#pointer = [-999, -999]; // far away, until there is one
	#pointerStrength = 0;
	#lightMode = 0;
	#moving = true;
	#onScreen = false;
	#age = 0;
	#lastFrame = 0;
	#request = 0;
	#pixelRatio = pixelRatio();
	#cleanups: (() => void)[] = [];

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
		this.#yaw = figure.front ?? START_YAW;
		this.#share = figure.share ?? 1;
		this.#program = new Program(gl, VERTEX, FRAGMENT, ['aFromPlace', 'aFromNormal', 'aToPlace', 'aToNormal']);
		this.#vao = gl.createVertexArray();
		gl.bindVertexArray(this.#vao);
		const bytes = Float32Array.BYTES_PER_ELEMENT;
		[this.#fromBuffer, this.#toBuffer] = [0, 2].map((first) => {
			const buffer = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, dotsOf(name), gl.DYNAMIC_DRAW);
			for (const i of [0, 1]) {
				gl.enableVertexAttribArray(first + i);
				gl.vertexAttribPointer(first + i, 4, gl.FLOAT, false, NUMBERS_PER_DOT * bytes, i * 4 * bytes);
			}
			return buffer;
		});
		const on = (target: EventTarget, name: string, handler: (e: PointerEvent) => void) => {
			target.addEventListener(name, handler as EventListener, { passive: true });
			this.#cleanups.push(() => target.removeEventListener(name, handler as EventListener));
		};
		on(canvas, 'pointerdown', (e) => {
			canvas.setPointerCapture(e.pointerId);
			this.#drag = { x: e.clientX, y: e.clientY, time: performance.now() };
			this.#speed = [0, 0];
		});
		on(window, 'pointermove', (e) => {
			if (!this.#onScreen) return;
			const { left, top } = canvas.getBoundingClientRect();
			this.#pointer = [e.clientX - left, e.clientY - top];
			if (!this.#drag) return;
			const now = performance.now();
			const [dx, dy] = [(e.clientX - this.#drag.x) * YAW_PER_PIXEL, (e.clientY - this.#drag.y) * PITCH_PER_PIXEL];
			const dt = Math.max(0.008, (now - this.#drag.time) / 1000);
			this.#yaw += dx;
			this.#pitch = clamp(this.#pitch + dy, -MAX_PITCH, MAX_PITCH);
			this.#speed = [this.#speed[0] * 0.5 + (dx / dt) * 0.5, this.#speed[1] * 0.5 + (dy / dt) * 0.5];
			this.#drag = { x: e.clientX, y: e.clientY, time: now };
			this.wake();
		});
		const letGo = () => {
			if (this.#drag && performance.now() - this.#drag.time > HELD_STILL_MS) this.#speed = [0, 0];
			this.#drag = null;
		};
		on(window, 'pointerup', letGo);
		on(window, 'pointercancel', letGo);
		on(document, 'visibilitychange', () => this.wake());
		const resizes = new ResizeObserver(this.wake);
		resizes.observe(canvas);
		const visibility = new IntersectionObserver(([entry]) => {
			this.#onScreen = entry.isIntersecting;
			this.wake();
		});
		visibility.observe(canvas);
		this.#cleanups.push(() => (resizes.disconnect(), visibility.disconnect()));
	}

	set theme(name: 'light' | 'dark') {
		this.#lightMode = name === 'light' ? 1 : 0; // at once: the circle of the new theme is the transition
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
		load(this.#fromBuffer, this.#name);
		load(this.#toBuffer, name);
		this.#change = this.#moving && this.#age ? 0 : 1;
		this.#name = name;
		this.wake();
	}

	wake = () => {
		if (!this.#request) this.#request = requestAnimationFrame(this.#frame);
	};

	#frame = (now: number) => {
		this.#request = 0;
		if (document.hidden || !this.#onScreen) {
			this.#lastFrame = 0;
			return;
		}
		const gap = this.#lastFrame ? (now - this.#lastFrame) / 1000 : 1 / 60;
		const dt = Math.min(MAX_STEP, gap);
		this.#lastFrame = now;
		this.#age += Math.min(gap, 0.4);
		const figure: Figure = figures[this.#name];
		if (this.#moving) this.#time += dt;
		if (this.#moving && this.#name === 'sorting') this.#sorter.step(dt);
		this.#change = this.#moving ? Math.min(1, this.#change + dt / CHANGE_SECONDS) : 1;
		const step = this.#moving ? catchUp(dt, 4) : 1;
		this.#tilt += (figure.tilt - this.#tilt) * step;
		this.#share += ((figure.share ?? 1) - this.#share) * step;
		if (!this.#drag) {
			if (this.#moving) this.#yaw += (figure.spin + this.#speed[0]) * dt;
			if (this.#moving && figure.front !== undefined) {
				const wholeTurns = Math.round((this.#yaw - figure.front) / TAU) * TAU;
				const goal = figure.front + SWAY * Math.sin(this.#time * SWAY_SPEED) + wholeTurns;
				this.#yaw += (goal - this.#yaw) * catchUp(dt, 1.4);
			}
			this.#pitch = this.#pitch * Math.exp(-dt * 0.7) + this.#speed[1] * dt * (this.#moving ? 1 : 0);
			this.#speed = this.#speed.map((v) => v * Math.exp(-dt * 2.2));
		}
		const [width, height] = [this.#canvas.clientWidth, this.#canvas.clientHeight];
		const inside = this.#pointer[0] > 0 && this.#pointer[1] > 0 && this.#pointer[0] < width && this.#pointer[1] < height;
		this.#pointerStrength += ((inside ? 1 : 0) - this.#pointerStrength) * catchUp(dt, 6);
		this.#draw(width, height);
		if (this.#moving || this.#drag) this.wake();
		else this.#lastFrame = 0;
	};

	#draw(width: number, height: number) {
		const gl = this.#gl;
		const [dotsAcross, dotsDown] = [Math.round(width * this.#pixelRatio), Math.round(height * this.#pixelRatio)];
		if (!dotsAcross || !dotsDown) return;
		if (this.#canvas.width !== dotsAcross || this.#canvas.height !== dotsDown) {
			this.#canvas.width = dotsAcross;
			this.#canvas.height = dotsDown;
		}
		const radius = Math.min(width, height) * FIGURE_SIZE;
		const count = Math.min(MAX_DOTS, Math.round((FEWEST_DOTS + radius * radius * DOTS_PER_PIXEL) * this.#share));
		const pitch = this.#tilt + this.#pitch;
		gl.viewport(0, 0, dotsAcross, dotsDown);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.bindVertexArray(this.#vao);
		const values = {
			uSize: [width, height], uPointer: this.#pointer, uTurn: new Float32Array([Math.cos(this.#yaw), Math.sin(this.#yaw), Math.cos(pitch), Math.sin(pitch)]), uTime: this.#time,
			'uColumns[0]': this.#sorter.values,
			uExtraInk: (1 - this.#share) * 0.45, uChange: this.#change, uEntered: this.#moving ? Math.min(1, this.#age / ENTER_SECONDS) : 1, uRadius: radius, uPixelRatio: this.#pixelRatio, uLightMode: this.#lightMode, uPointerStrength: this.#moving ? this.#pointerStrength : 0, uDiscSize: clamp(radius * 0.045, 5, 10)
		};
		// While one figure turns into another, the dots still near the first are hidden by its shape, the others
		// by the shape of the second. So the far side never shows through, whatever is on its way.
		for (const half of this.#change < 1 ? [0, 1] : [1]) {
			gl.depthMask(true);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			for (const hiding of [1, 0]) {
				gl.colorMask(!hiding, !hiding, !hiding, !hiding);
				gl.depthMask(hiding === 1);
				this.#program.set({ ...values, uHiding: hiding, uHalf: half });
				gl.drawArrays(gl.POINTS, 0, count);
			}
		}
		gl.depthMask(true);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#cleanups.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

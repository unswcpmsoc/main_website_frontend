// One lit, ruled sheet in three shapes: a heaving cloth, a land of hills and a twisted ring.
// Every scene has its own canvas that lies in the page and scrolls with it.

import { pixelRatio, Program, type Values } from '$lib/gl';
import { catchUp, clamp, easeInOut, MAX_STEP, mix } from '$lib/maths';
import { BALL_FRAGMENT, BALL_VERTEX, FULL_CANVAS_VERTEX, GLOW_FRAGMENT, POSES, SHEET_FRAGMENT, SHEET_VERTEX, SPECK_SIZE } from './shaders';
import { CAMERA_DISTANCE, CLOTH_PITCH, CLOTH_SCALE, CLOTH_YAW, CLOTH_YAW_SPEED, CLOTH_YAW_SWAY, clothHeight, DEPTH_RANGE, MAX_HILLS, MAX_RIPPLES, RIPPLE_DECAY, RIPPLE_RISE, RIPPLE_SPEED, RIPPLE_WAVELENGTH, RIPPLE_WIDTH } from './shape';

const MESH_SQUARES = 168; // each way
// how long each sheet is, along and across, in widths of its picture; the specks of grain are counted by it
const SHEET_LENGTHS = { cloth: [0.9, 0.9], hills: [0.8, 0.66], ring: [2.6, 1.3] };
// The ruled lines: their width in pixels, and how wide a picture has to be for it. In a smaller one they are finer, but never
// less than so much of it, or they would vanish
const LINE_WIDTH = 0.65;
const FULL_WIDTHS = { cloth: 720, hills: 640, ring: 560 };
const FINEST_LINE = 0.55;
const FADE_IN_SECONDS = 0.8;
const SLOW_FRAME = 0.024; // seconds, or about 40 pictures a second
const SHARPEN_AFTER = 2; // seconds without trouble

/** `air` is the light alone, without a sheet. */
export type Pose = keyof typeof POSES | 'air';

/** How steeply the cloth rises at a point, along x and along y. */
const clothSlope = (x: number, y: number, time: number) => {
	const step = 0.004;
	return [(clothHeight(x + step, y, time) - clothHeight(x - step, y, time)) / (2 * step), (clothHeight(x, y + step, time) - clothHeight(x, y - step, time)) / (2 * step)];
};
/** Where a point of the cloth lies in its picture: right, down and towards the viewer. As `view` in the shader. */
const viewCloth = ([x, y, z]: number[], time: number) => {
	const yaw = CLOTH_YAW + CLOTH_YAW_SWAY * Math.sin(time * CLOTH_YAW_SPEED);
	const [cosYaw, sinYaw, cosPitch, sinPitch] = [Math.cos(yaw), Math.sin(yaw), Math.cos(CLOTH_PITCH), Math.sin(CLOTH_PITCH)];
	const [turnedX, turnedZ] = [x * cosYaw + z * sinYaw, z * cosYaw - x * sinYaw];
	return [turnedX, -(y * cosPitch - turnedZ * sinPitch), y * sinPitch + turnedZ * cosPitch];
};

/** A ball that rolls about on the cloth. */
interface Ball { x: number; y: number; speedX: number; speedY: number; size: number; glowing: number }
const BALLS: Pick<Ball, 'x' | 'y' | 'size' | 'glowing'>[] = [
	{ x: -0.3, y: 0.1, size: 1.5, glowing: 1 },
	{ x: 0.12, y: -0.28, size: 1, glowing: 0 },
	{ x: 0.3, y: 0.22, size: 1.25, glowing: 1 },
	{ x: -0.05, y: 0.3, size: 0.9, glowing: 0 },
	{ x: 0.02, y: 0.02, size: 1.7, glowing: 0 },
	{ x: 0.34, y: -0.12, size: 0.85, glowing: 1 },
	{ x: -0.22, y: -0.3, size: 1.1, glowing: 1 }
];
// Lengths on the cloth are in widths of it, which run from -0.5 to 0.5
const BALL_RADIUS = 0.0125; // of a ball of size 1
const BALL_ROOM = 0.0165; // the balls push one another away a little before they touch
const GRAVITY = 0.55;
const FRICTION = 0.55;
const RIM_START = 0.4; // from here on the balls are pushed back
const RIM_PUSH = 22;
const BALL_PUSH = 40;
const FARTHEST = 0.49;

const PRESS_DEPTH = 15; // of the ripple where the cloth is pressed, in pixels
const RIPPLE_SECONDS = 4; // then a ripple has faded away
// How the pointer stirs the cloth and the ring, in pixels
const POINTER_JUMP = 500; // so far at once is no movement: it came in from elsewhere
const RIPPLE_EVERY = 70;
const DEPTH_PER_PIXEL = 0.09; // a faster pointer makes deeper ripples
const DEEPEST_STROKE = 11;
const FULLY_STIRRED = 420;

export class ClothScene {
	/** the hills from left to right; 1 is one that is pointed at, 0 any other */
	hills = [0, 0];
	#balls: Ball[] = BALLS.map((ball) => ({ ...ball, speedX: 0, speedY: 0 }));
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#pose: Pose;
	#area: () => HTMLElement | undefined;
	#glowStrength: number;
	#sheetProgram;
	#glowProgram;
	#ballProgram;
	#mesh;
	#noMesh; // for what the shaders place by themselves
	#meshCorners = 0;
	#ripples = new Float32Array(MAX_RIPPLES * 4);
	#nextRipple = 0;
	#lastPointer = { x: -999, y: -999 }; // far away, until there is one
	#currentHills = new Float32Array(MAX_HILLS * 4);
	// how far the ring leans: where to, on the way there, and now. Two steps, so that it starts as softly as it stops
	#leanGoal = [0, 0];
	#leanHalfway = [0, 0];
	#lean = [0, 0];
	// how much the ring was stirred, and how much it wobbles for it; both 0..1
	#stirred = 0;
	#wobble = 0;
	#lightMode = 0;
	#moving = true;
	#time = 6;
	#lastFrame = 0;
	#age = 0;
	#request = 0;
	#onScreen = false;
	#pixelRatio = pixelRatio();
	#smoothTime = 0; // how long all has gone well, in seconds
	#sharpenAfter = SHARPEN_AFTER;
	#slowness = 0; // near 1 once most frames came late
	#cleanups: (() => void)[] = [];

	/** The picture is as large as the element `area` and lies where it lies; `glow` is the light behind it. */
	static create(canvas: HTMLCanvasElement, pose: Pose, area: () => HTMLElement | undefined, glow: number) {
		const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
		return gl ? new ClothScene(gl, canvas, pose, area, glow) : null;
	}

	private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, pose: Pose, area: () => HTMLElement | undefined, glow: number) {
		this.#gl = gl;
		this.#canvas = canvas;
		this.#pose = pose;
		this.#area = area;
		this.#glowStrength = glow;
		this.#sheetProgram = new Program(gl, SHEET_VERTEX, SHEET_FRAGMENT, ['aUv']);
		this.#glowProgram = new Program(gl, FULL_CANVAS_VERTEX, GLOW_FRAGMENT);
		this.#ballProgram = new Program(gl, BALL_VERTEX, BALL_FRAGMENT);
		this.#noMesh = gl.createVertexArray();

		this.#mesh = gl.createVertexArray();
		gl.bindVertexArray(this.#mesh);
		const rowLength = MESH_SQUARES + 1; // corners in a row
		const uv = new Float32Array(rowLength * rowLength * 2);
		for (let row = 0, k = 0; row < rowLength; row++) for (let i = 0; i < rowLength; i++, k += 2) uv.set([i / MESH_SQUARES, row / MESH_SQUARES], k);
		// every square is two triangles, so six corners
		const triangles = new Uint16Array(MESH_SQUARES * MESH_SQUARES * 6);
		for (let row = 0, k = 0; row < MESH_SQUARES; row++)
			for (let i = 0; i < MESH_SQUARES; i++, k += 6) {
				const corner = row * rowLength + i;
				triangles.set([corner, corner + rowLength, corner + 1, corner + 1, corner + rowLength, corner + rowLength + 1], k);
			}
		this.#meshCorners = triangles.length;
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);

		const on = <K extends keyof WindowEventMap>(name: K, handler: (e: WindowEventMap[K]) => void) => {
			addEventListener(name, handler, { passive: true });
			this.#cleanups.push(() => removeEventListener(name, handler));
		};
		on('resize', this.wake);
		on('pointermove', (e) => this.#onScreen && e.pointerType !== 'touch' && this.#movePointer(e.clientX, e.clientY));
		const stopLeaning = () => (this.#leanGoal = [0, 0]);
		document.documentElement.addEventListener('pointerleave', stopLeaning);
		this.#cleanups.push(() => document.documentElement.removeEventListener('pointerleave', stopLeaning));
		on('pointerdown', (e) => this.#onScreen && this.#startRipple(e.clientX, e.clientY, PRESS_DEPTH));
		document.addEventListener('visibilitychange', this.wake);
		const resizes = new ResizeObserver(this.wake);
		resizes.observe(canvas);
		const visibility = new IntersectionObserver(([entry]) => {
			this.#onScreen = entry.isIntersecting;
			this.wake();
		});
		visibility.observe(canvas);
		this.#cleanups.push(() => (document.removeEventListener('visibilitychange', this.wake), resizes.disconnect(), visibility.disconnect()));
		this.wake();
	}

	set theme(name: 'light' | 'dark') {
		// At once: the circle of the new theme is the transition. On the way from one to the other the grain would slide.
		this.#lightMode = name === 'light' ? 1 : 0;
		this.wake();
	}

	set moving(on: boolean) {
		this.#moving = on;
		if (!on) this.#ripples.fill(0);
		this.wake();
	}

	wake = () => {
		if (!this.#request) this.#request = requestAnimationFrame(this.#frame);
	};

	#movePointer(x: number, y: number) {
		const distance = Math.hypot(x - this.#lastPointer.x, y - this.#lastPointer.y);
		const jumped = distance >= POINTER_JUMP;
		if (this.#pose === 'ring') {
			const area = this.#area()?.getBoundingClientRect();
			if (!area) return;
			// the further away the pointer, the less another step of it matters
			this.#leanGoal = [(x - area.left) / area.width - 0.5, (y - area.top) / area.height - 0.5].map((d) => d / Math.hypot(1, d * 1.4));
			this.#lastPointer = { x, y };
			const overRing = Math.hypot(x - area.left - area.width / 2, y - area.top - area.height / 2) < area.width * 0.52;
			if (overRing && !jumped) this.#stirred = Math.min(1, this.#stirred + distance / FULLY_STIRRED);
			return;
		}
		if (distance < RIPPLE_EVERY) return;
		this.#lastPointer = { x, y };
		if (!jumped) this.#startRipple(x, y, Math.min(DEEPEST_STROKE, distance * DEPTH_PER_PIXEL));
	}

	#startRipple(x: number, y: number, depth: number) {
		if (!this.#moving || this.#pose === 'ring') return; // a solid thing does not ripple
		const canvas = this.#canvas.getBoundingClientRect();
		this.#ripples.set([x - canvas.left, y - canvas.top, 0, depth], this.#nextRipple * 4);
		this.#nextRipple = (this.#nextRipple + 1) % MAX_RIPPLES;
	}

	#frame = (now: number) => {
		this.#request = 0;
		if (document.hidden || !this.#onScreen) {
			this.#lastFrame = 0;
			return;
		}
		const gap = this.#lastFrame ? (now - this.#lastFrame) / 1000 : 1 / 60;
		const dt = Math.min(MAX_STEP, gap);
		this.#lastFrame = now;
		this.#age += Math.min(gap, 0.4); // by the clock, also where frames are rare
		if (this.#moving) {
			this.#time += dt;
			if (this.#pose === 'cloth') this.#rollBalls(dt);
			// A slow machine gets a coarser picture rather than a jerky one. It becomes sharp again once all goes well, as the
			// page may only have been busy loading; every time that was too early, the next try waits twice as long
			this.#slowness = mix(this.#slowness, gap > SLOW_FRAME && gap < 0.2 ? 1 : 0, 0.03);
			if (this.#slowness > 0.75 && this.#pixelRatio > 1) {
				this.#pixelRatio = Math.max(1, this.#pixelRatio * 0.8);
				this.#slowness = 0;
				this.#smoothTime = 0;
				this.#sharpenAfter *= 2;
			}
			this.#smoothTime = this.#slowness < 0.1 ? this.#smoothTime + dt : 0;
			if (this.#smoothTime > this.#sharpenAfter && this.#pixelRatio < pixelRatio()) {
				this.#pixelRatio = pixelRatio();
				this.#smoothTime = 0;
			}
		}
		for (let k = 0; k < this.#ripples.length; k += 4) {
			this.#ripples[k + 2] += dt;
			if (this.#ripples[k + 2] > RIPPLE_SECONDS) this.#ripples[k + 3] = 0;
		}
		const step = (rate: number) => (this.#moving ? catchUp(dt, rate) : 1);
		for (const axis of [0, 1]) {
			this.#leanHalfway[axis] = mix(this.#leanHalfway[axis], this.#moving ? this.#leanGoal[axis] : 0, step(4));
			this.#lean[axis] = mix(this.#lean[axis], this.#leanHalfway[axis], step(4));
		}
		this.#stirred *= Math.exp(-dt * 1.5);
		this.#wobble = mix(this.#wobble, this.#moving ? this.#stirred : 0, step(4));
		if (this.#pose === 'hills') this.#moveHills(step(5));
		this.#draw();
		if (this.#moving && (this.#pose !== 'air' || this.#age < 1.5)) this.#request = requestAnimationFrame(this.#frame);
		else this.#lastFrame = 0;
	};

	/** Lets the hills grow, sink and move to where they belong, by a share of the way. */
	#moveHills(share: number) {
		const count = Math.min(MAX_HILLS, this.hills.length);
		const narrow = Math.min(1, 2.6 / count); // from three on, every further hill makes them smaller
		for (let i = 0; i < MAX_HILLS; i++) {
			const [first, exists] = [i * 4, i < count];
			// side by side, more than two of them in a zigzag
			const inZigzag = count > 2;
			const x = ((i + 0.5) / count - 0.5) * 0.96 * (inZigzag ? 0.86 : 1);
			const y = inZigzag ? (i % 2 ? 0.07 : -0.1) : -0.05;
			const height = exists ? 0.27 * narrow ** 0.4 + 0.09 * this.hills[i] : 0; // higher while it is pointed at
			const goal = [x, y, height, 0.0135 * narrow];
			const isNew = this.#currentHills[first + 2] < 0.001; // a new hill grows where it stands
			goal.forEach((value, j) => {
				const isHeight = j === 2;
				if (exists || isHeight) this.#currentHills[first + j] = mix(this.#currentHills[first + j], value, isNew && !isHeight ? 1 : share);
			});
		}
	}

	/** Downhill along the cloth, off the rim and off one another. */
	#rollBalls(dt: number) {
		for (const ball of this.#balls) {
			const [slopeX, slopeY] = clothSlope(ball.x, ball.y, this.#time);
			const rimPush = (x: number) => (Math.abs(x) > RIM_START ? -Math.sign(x) * (Math.abs(x) - RIM_START) * RIM_PUSH : 0);
			ball.speedX += (rimPush(ball.x) - slopeX * GRAVITY) * dt;
			ball.speedY += (rimPush(ball.y) - slopeY * GRAVITY) * dt;
			for (const other of this.#balls) {
				const [dx, dy] = [ball.x - other.x, ball.y - other.y];
				const distance = Math.hypot(dx, dy);
				const room = BALL_ROOM * (ball.size + other.size);
				if (ball === other || distance >= room || distance === 0) continue;
				ball.speedX += (dx / distance) * (room - distance) * BALL_PUSH * dt;
				ball.speedY += (dy / distance) * (room - distance) * BALL_PUSH * dt;
			}
			const slowing = Math.exp(-dt * FRICTION);
			ball.x = clamp(ball.x + (ball.speedX *= slowing) * dt, -FARTHEST, FARTHEST);
			ball.y = clamp(ball.y + (ball.speedY *= slowing) * dt, -FARTHEST, FARTHEST);
		}
	}

	/** How high the ripples lift the cloth at a place, in pixels. As `ripple` in the shader. */
	#rippleHeight(x: number, y: number) {
		let height = 0;
		for (let k = 0; k < this.#ripples.length; k += 4) {
			const [startX, startY, age, depth] = this.#ripples.subarray(k, k + 4);
			const toRing = Math.hypot(x - startX, y - startY) - age * RIPPLE_SPEED;
			height += depth * Math.exp(-age * RIPPLE_DECAY) * Math.exp((-toRing * toRing) / RIPPLE_WIDTH) * Math.cos(toRing / RIPPLE_WAVELENGTH);
		}
		return height;
	}

	#draw() {
		const gl = this.#gl;
		const [width, height] = [this.#canvas.clientWidth, this.#canvas.clientHeight];
		const [dotsAcross, dotsDown] = [Math.round(width * this.#pixelRatio), Math.round(height * this.#pixelRatio)];
		if (!dotsAcross || !dotsDown) return;
		if (this.#canvas.width !== dotsAcross || this.#canvas.height !== dotsDown) {
			this.#canvas.width = dotsAcross;
			this.#canvas.height = dotsDown;
		}
		const canvas = this.#canvas.getBoundingClientRect();
		const areaRect = this.#area()?.getBoundingClientRect() ?? canvas;
		const [areaWidth, areaHeight] = [areaRect.width, areaRect.height];
		const [middleX, middleY] = [areaRect.left - canvas.left + areaWidth / 2, areaRect.top - canvas.top + areaHeight / 2];
		const pose = this.#pose;
		const shown = this.#moving ? easeInOut(clamp(this.#age / FADE_IN_SECONDS)) : 1;
		// A sheet is always drawn solid and its finished picture fades in. Were the sheet itself half
		// clear, its far side would show through the near one.
		if (pose !== 'air') this.#canvas.style.opacity = shown < 1 ? String(shown) : '';

		gl.viewport(0, 0, dotsAcross, dotsDown);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.DEPTH_TEST);
		const shared = { uPixelRatio: this.#pixelRatio, uLightMode: this.#lightMode, uSize: [width, height] };

		gl.bindVertexArray(this.#noMesh);
		const spread = pose === 'air' ? [areaWidth * 0.62, areaHeight * 0.8] : [areaWidth * 0.72, areaWidth * 0.5];
		this.#glowProgram.set({ ...shared, uMiddle: [middleX, middleY], uSpread: spread, uStrength: this.#glowStrength * (pose === 'air' ? shown : 1), uShade: pose === 'air' ? 0 : 1 });
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		if (pose === 'air') return;

		gl.enable(gl.DEPTH_TEST);
		gl.bindVertexArray(this.#mesh);
		const fineness = clamp(areaWidth / FULL_WIDTHS[pose], FINEST_LINE, 1);
		this.#sheetProgram.set({
			...shared, uPose: [POSES[pose]], uArea: [middleX, middleY, areaWidth, areaHeight], uTime: this.#time, uLean: [this.#lean[0] * 0.5, this.#lean[1] * 0.36], uWobble: this.#wobble * 0.04, uLineWidth: LINE_WIDTH * fineness * this.#pixelRatio,
			uSpecks: SHEET_LENGTHS[pose].map((length) => Math.round((length * areaWidth) / SPECK_SIZE)), 'uHills[0]': this.#currentHills, 'uRipples[0]': this.#ripples
		});
		gl.drawElements(gl.TRIANGLES, this.#meshCorners, gl.UNSIGNED_SHORT, 0);

		if (pose === 'cloth') this.#drawBalls(shared, width, height, middleX, middleY, areaWidth * CLOTH_SCALE);
		gl.disable(gl.DEPTH_TEST);
	}

	#drawBalls(shared: Values, width: number, height: number, middleX: number, middleY: number, clothSize: number) {
		const gl = this.#gl;
		const time = this.#time;
		gl.bindVertexArray(this.#noMesh);
		gl.depthMask(false);
		for (const ball of this.#balls) {
			const [slopeX, slopeY] = clothSlope(ball.x, ball.y, time);
			const normalLength = Math.hypot(slopeX, 1, slopeY);
			const radius = ball.size * BALL_RADIUS;
			// the ball lies on the cloth, so its middle is one radius away from it
			const middle = [ball.x - (slopeX / normalLength) * radius, clothHeight(ball.x, ball.y, time) + radius / normalLength, ball.y - (slopeY / normalLength) * radius];
			const [right, down, near] = viewCloth(middle, time).map((v) => v * clothSize);
			const lift = this.#rippleHeight(middleX + right, middleY + down);
			const [x, y, z] = [middleX + right, middleY + down - lift * RIPPLE_RISE, near + lift];
			const zoom = CAMERA_DISTANCE / (CAMERA_DISTANCE - z);
			const pixels = radius * clothSize; // its radius before the perspective
			this.#ballProgram.set({
				...shared, uBall: [width / 2 + (x - width / 2) * zoom, height / 2 + (y - height / 2) * zoom, pixels * zoom], uRadius: pixels * zoom * this.#pixelRatio,
				uGlowing: ball.glowing * 0.62, uDepth: -(z + pixels * 0.6) / DEPTH_RANGE
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		gl.depthMask(true);
	}

	destroy() {
		cancelAnimationFrame(this.#request);
		this.#cleanups.forEach((stop) => stop());
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

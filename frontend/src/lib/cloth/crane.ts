// A paper crane that can be folded. Its paper is a square whose four corners become the tail, the
// head and the two wings, as in the real thing: first all corners come up together (the "bird
// base"), then neck and tail lean out, the head bends down and the wings open and beat.
//
// Coordinates: x towards the head, y up, z towards the reader. The flat square lies in y = 0.

type V = [number, number, number];
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ease = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

const R = Math.SQRT1_2;
// corners in order round the square: tail, far wing, head, near wing
const CORNER: V[] = [[-R, 0, 0], [0, 0, -R], [R, 0, 0], [0, 0, R]];
const MIDDLE: V[] = CORNER.map((c, i) => mix(c, CORNER[(i + 1) % 4], 0.5));
const INNER: V[] = CORNER.map((c) => mix([0, 0, 0], c, 0.36));
const BREAK = [0.5, 0.52, 0.34, 0.52];

export const CRANE_VERTICES = 4 * 8 * 3;
/** position 3, normal 3, paper place 2, nearness to a crease 1 */
export const CRANE_STRIDE = 9;

export interface CranePose {
	fold: number;
	time: number;
	yaw: number;
	pitch: number;
	roll: number;
	x: number;
	y: number;
	size: number;
}

export function foldCrane(out: Float32Array, pose: CranePose) {
	const { fold, time } = pose;
	const up = ease(0, 0.5, fold);
	const lean = ease(0.3, 0.76, fold);
	const nod = ease(0.7, 0.95, fold);
	const open = ease(0.36, 0.96, fold);
	const alive = ease(0.8, 1, fold);
	const beat = Math.sin(time * 1.9);
	const late = Math.sin(time * 1.9 - 0.75);
	const angle = (k: number) => 1.42 + (0.5 + 0.36 * k * alive - 1.42) * open;
	const lift = -0.035 * beat * alive;

	const centre = mix([0, 0, 0], [0, 0.15, 0], up);
	const middle = MIDDLE.map((m) => mix(m, [Math.sign(m[0]) * (0.05 + 0.03 * lean), -0.26, Math.sign(m[2]) * 0.035], up));
	const wing = (side: number, far: number, a: number, x: number): V => [x, 0.06 + Math.sin(a) * far, side * (0.05 + Math.cos(a) * far)];

	const tips: V[] = [
		mix(mix(CORNER[0], [-0.05, 0.66, 0], up), [-0.8, 0.4, 0], lean),
		mix(CORNER[1], wing(-1, 0.76, angle(late), -0.1 * open), up),
		mix(mix(CORNER[2], [0.05, 0.66, 0], up), mix([0.62, 0.52, 0], [0.75, 0.24, 0], nod), lean),
		mix(CORNER[3], wing(1, 0.76, angle(late), -0.1 * open), up)
	];
	const inner: V[] = [
		mix(INNER[0], [-0.05 - 0.07 * lean, 0.04, 0], up),
		mix(INNER[1], [0, 0.1, -0.055], up),
		mix(INNER[2], [0.05 + 0.07 * lean, 0.04, 0], up),
		mix(INNER[3], [0, 0.1, 0.055], up)
	];
	const flat = { ring: CORNER.map((c, i) => [mix(c, MIDDLE[(i + 3) % 4], BREAK[i]), mix(c, INNER[i], BREAK[i]), mix(c, MIDDLE[i], BREAK[i])]) };
	const rings = CORNER.map((_, i) => {
		const straight: V[] = [mix(tips[i], middle[(i + 3) % 4], BREAK[i]), mix(tips[i], inner[i], BREAK[i]), mix(tips[i], middle[i], BREAK[i])];
		if (i === 2) {
			const neck: V[] = [[0.475, 0.355, 0.012], [0.455, 0.435, 0], [0.475, 0.355, -0.012]];
			neck[0][2] *= Math.sign(middle[1][2]);
			neck[2][2] *= Math.sign(middle[2][2]);
			return straight.map((p, k) => mix(p, neck[k], lean));
		}
		if (i === 1 || i === 3) {
			const side = i === 1 ? -1 : 1;
			const a = angle(beat);
			return straight.map((p, k) => {
				const wide = k === 1 ? -0.02 : Math.sign(k === 0 ? middle[(i + 3) % 4][0] : middle[i][0]) * 0.21;
				return mix(p, wing(side, 0.36, a, wide), open * 0.9);
			});
		}
		return straight;
	});

	const [cy, sy, cp, sp, cr, sr] = [Math.cos(pose.yaw), Math.sin(pose.yaw), Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.roll), Math.sin(pose.roll)];
	const look = (p: V): V => {
		const y0 = p[1] + lift;
		const x1 = p[0] * cr - y0 * sr;
		const y1 = p[0] * sr + y0 * cr;
		const x = x1 * cy + p[2] * sy;
		const z = p[2] * cy - x1 * sy;
		return [pose.x + x * pose.size, pose.y - (y1 * cp - z * sp) * pose.size, (y1 * sp + z * cp) * pose.size];
	};
	// the place on the square sheet that a point of the flat paper has
	const paper = (p: V) => [(p[0] - p[2]) * R + 0.5, (p[0] + p[2]) * R + 0.5];

	let at = 0;
	const face = (...points: [V, V, number][]) => {
		const [a, b, c] = points.map((p) => look(p[0]));
		const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
		const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
		[a, b, c].forEach((p, k) => {
			const uv = paper(points[k][1]);
			out.set([p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], points[k][2] * up], at);
			at += CRANE_STRIDE;
		});
	};
	for (let i = 0; i < 4; i++) {
		const j = (i + 3) % 4;
		const K: [V, V, number] = [tips[i], CORNER[i], 0];
		const O: [V, V, number] = [centre, [0, 0, 0], 0.55];
		const M1: [V, V, number] = [middle[j], MIDDLE[j], 0.95];
		const M2: [V, V, number] = [middle[i], MIDDLE[i], 0.95];
		const I: [V, V, number] = [inner[i], INNER[i], 0.9];
		const [r1, r2, r3] = rings[i].map((p, k): [V, V, number] => [p, flat.ring[i][k], i % 2 ? 0.25 : 0.4]);
		face(K, r1, r2);
		face(K, r2, r3);
		face(r1, M1, I);
		face(r1, I, r2);
		face(r2, I, M2);
		face(r2, M2, r3);
		face(M1, O, I);
		face(I, O, M2);
	}
}

/** The print on the paper: wires and logic gates, as on the crane that was drawn by hand. */
export function drawCircuits(size = 1024): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const c = canvas.getContext('2d')!;
	c.fillStyle = '#000';
	c.fillRect(0, 0, size, size);
	c.strokeStyle = c.fillStyle = '#fff';
	c.lineWidth = size / 520;
	c.lineJoin = 'round';
	c.font = `${size / 64}px "Instrument Sans", sans-serif`;
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	let seed = 7;
	const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const u = size / 28;
	for (let row = 0; row < 7; row++)
		for (let col = 0; col < 5; col++) {
			const x = (col * 5.7 + 1.2 + (row % 2) * 2.4) * u;
			const y = (row * 4 + 1.4 + Math.floor(any() * 2) * 0.5) * u;
			const kind = Math.floor(any() * 3);
			c.beginPath();
			if (kind === 0) {
				c.moveTo(x, y - u);
				c.lineTo(x + u, y - u);
				c.arc(x + u, y, u, -Math.PI / 2, Math.PI / 2);
				c.lineTo(x, y + u);
				c.closePath();
			} else if (kind === 1) {
				c.moveTo(x - 0.2 * u, y - u);
				c.quadraticCurveTo(x + 1.3 * u, y - u, x + 2 * u, y);
				c.quadraticCurveTo(x + 1.3 * u, y + u, x - 0.2 * u, y + u);
				c.quadraticCurveTo(x + 0.4 * u, y, x - 0.2 * u, y - u);
			} else {
				c.moveTo(x, y - u);
				c.lineTo(x + 1.7 * u, y);
				c.lineTo(x, y + u);
				c.closePath();
				c.moveTo(x + 2 * u, y);
				c.arc(x + 1.85 * u, y, 0.15 * u, 0, 7);
			}
			// out to the right, up or down, and on to the next gate
			const turn = x + (2.7 + Math.floor(any() * 3) * 0.4) * u;
			const goal = y + (any() < 0.5 ? -3.5 : 3.5) * u;
			c.moveTo(x + 2 * u, y);
			c.lineTo(turn, y);
			c.lineTo(turn, goal);
			c.lineTo(turn + 1.6 * u, goal);
			c.moveTo(x, y + 0.5 * u);
			c.lineTo(x - 1.2 * u, y + 0.5 * u);
			if (kind !== 2) {
				c.moveTo(x, y - 0.5 * u);
				c.lineTo(x - 1.8 * u, y - 0.5 * u);
			}
			c.stroke();
			c.beginPath();
			c.arc(turn, y, u * 0.13, 0, 7);
			c.fill();
			c.fillText(['AND', 'OR', 'NOT'][kind], x + [0.95, 0.85, 0.55][kind] * u, y);
		}
	return canvas;
}

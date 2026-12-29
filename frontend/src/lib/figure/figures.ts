// The figures of the site: surfaces out of mathematics, each given as a great many points spread
// evenly over it. The scene draws them as an engraver would, with nothing but fine dots.

import { COLUMNS, columnHeight } from './moves';

type P = [number, number, number];

/** Eight numbers a point: place, how far along the figure it lies (0..1), normal, kind. */
export type Dots = Float32Array;
/** solid hides what lies behind it, a ripple also moves, a cloud is only a crowd of points */
const SOLID = 0, RIPPLE = 1, CLOUD = 2;
/** and the columns, which the scene moves about: 10 + i */
const COLUMN = 10;

const TAU = Math.PI * 2;
const { sin, cos, sqrt, abs, floor, hypot } = Math;
const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: P): P => {
	const l = hypot(...a) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
/** Fills a square evenly, and so does every beginning of it, so any number of dots will do; the third number is chance. */
const chance = (i: number) => {
	let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const even = (i: number): P => [(0.5 + i * 0.7548776662466927) % 1, (0.5 + i * 0.5698402909980532) % 1, chance(i)];

/** A surface given by two numbers; places that are stretched wide get more of the dots. */
function surface(n: number, at: (u: number, v: number) => P, flow: (u: number, v: number) => number, kind = SOLID): Dots {
	const out = new Float32Array(n * 8);
	const e = 1e-3;
	const size = (u: number, v: number) => cross(less(at(u + e, v), at(u - e, v)), less(at(u, v + e), at(u, v - e)));
	let most = 0;
	for (let i = 0; i < 900; i++) most = Math.max(most, hypot(...size(...(even(i).slice(0, 2) as [number, number]))));
	for (let i = 0, k = 0; k < n && i < n * 40; i++) {
		const [u, v, w] = even(i);
		const s = size(u, v);
		if (hypot(...s) < w * most) continue;
		out.set([...at(u, v), flow(u, v), ...unit(s), kind], k++ * 8);
	}
	return out;
}

/** Tubes along closed or open lines. */
function tubes(n: number, lines: P[][], r: number, closed = true): Dots {
	const out = new Float32Array(n * 8);
	const parts = lines.map((line) => {
		const m = line.length;
		const next = (i: number) => (closed ? line[(i + 1) % m] : line[Math.min(m - 1, i + 1)]);
		const last = (i: number) => (closed ? line[(i - 1 + m) % m] : line[Math.max(0, i - 1)]);
		const long = [0];
		for (let i = 0; i < (closed ? m : m - 1); i++) long.push(long[i] + hypot(...less(next(i), line[i])));
		// a frame carried along the line without twisting
		let side: P = unit(cross(less(next(0), last(0)), [0.31, 0.87, 0.39]));
		const frames = line.map((_, i) => {
			const t = unit(less(next(i), last(i)));
			const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2];
			side = unit([side[0] - t[0] * d, side[1] - t[1] * d, side[2] - t[2] * d]);
			return [side, cross(t, side)];
		});
		return { line, long, frames, next };
	});
	const total = parts.reduce((sum, p) => sum + p.long[p.long.length - 1], 0);
	for (let k = 0; k < n; k++) {
		const [u, v] = even(k);
		let s = u * total;
		let part = parts[0];
		for (part of parts) {
			const l = part.long[part.long.length - 1];
			if (s <= l) break;
			s -= l;
		}
		let [lo, hi] = [0, part.long.length - 1];
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (part.long[mid] <= s) lo = mid;
			else hi = mid;
		}
		const f = (s - part.long[lo]) / (part.long[hi] - part.long[lo] || 1);
		const [a, b] = [part.line[lo], part.next(lo)];
		const [p, q] = part.frames[lo];
		const [c, d] = [cos(v * TAU), sin(v * TAU)];
		const normal: P = [p[0] * c + q[0] * d, p[1] * c + q[1] * d, p[2] * c + q[2] * d];
		out.set([a[0] + (b[0] - a[0]) * f + normal[0] * r, a[1] + (b[1] - a[1]) * f + normal[1] * r, a[2] + (b[2] - a[2]) * f + normal[2] * r, s / part.long[part.long.length - 1], ...normal, SOLID], k * 8);
	}
	return out;
}
const ring = (m: number, at: (a: number) => P): P[] => Array.from({ length: m }, (_, i) => at((i / m) * TAU));

/** Blog: a strange attractor, the path of one point that never comes back to where it was */
function attractor(n: number): Dots {
	const out = new Float32Array(n * 8);
	let [x, y, z] = [0.1, 0, 0];
	const step = 97; // the dots are dealt out in turn, so that any part of them shows the whole
	const place = Array.from({ length: n }, (_, i) => i).sort((a, b) => ((a * 0.6180339887) % 1) - ((b * 0.6180339887) % 1));
	for (let i = -400; i < n; i++) {
		for (let s = 0; s < (i < 0 ? 10 : 2); s++) {
			const d = 0.0061;
			const [dx, dy] = [(z - 0.7) * x - 3.5 * y, 3.5 * x + (z - 0.7) * y];
			const dz = 0.6 + 0.95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x ** 3;
			[x, y, z] = [x + dx * d, y + dy * d, z + dz * d];
		}
		if (i >= 0) out.set([x * 0.64, (z - 0.62) * 0.64, y * 0.64, ((i * step) / n) % 1, 0, 0, 0, CLOUD], place[i] * 8);
	}
	return out;
}

/** CP101: columns that are being sorted. Every column is made where it stands on its own; the scene moves it. */
function sorting(n: number): Dots {
	const out = new Float32Array(n * 8);
	const r = 0.106;
	const areas = Array.from({ length: COLUMNS }, (_, i) => columnHeight(i) + r / 2); // the side, and the lid
	const total = areas.reduce((a, b) => a + b, 0);
	for (let k = 0; k < n; k++) {
		const [u, v, w] = even(k);
		let s = u * total;
		let i = 0;
		while (i < COLUMNS - 1 && s > areas[i]) s -= areas[i++];
		const [c, d, high] = [cos(v * TAU), sin(v * TAU), columnHeight(i)];
		const lid = s > high;
		const far = lid ? r * sqrt(w) : r;
		out.set([c * far, (lid ? high : s) - 0.78, d * far, i / COLUMNS, ...(lid ? [0, 1, 0] : [c, 0, d]), COLUMN + i], k * 8);
	}
	return out;
}

/** Solid brush strokes: each is a line of places with a thickness, rounded at both ends. */
function strokes(n: number, lines: [number, number, number, number][][]): Dots {
	type Knot = { p: P; r: number };
	const parts = lines.map((line) => {
		const at = (i: number) => line[Math.max(0, Math.min(line.length - 1, i))];
		const knots: Knot[] = [];
		for (let i = 0; i < line.length - 1; i++) {
			for (let s = 0; s < 24; s++) {
				const f = s / 24;
				const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
				const v = b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3));
				knots.push({ p: [v[0], v[1], v[2]], r: v[3] });
			}
		}
		const last = line[line.length - 1];
		knots.push({ p: [last[0], last[1], last[2]], r: last[3] });
		/** half a ball closes an end */
		const cap = (end: Knot, before: Knot) => {
			const way = unit(less(end.p, before.p));
			return Array.from({ length: 12 }, (_, i): Knot => {
				const a = ((i + 1) / 12) * (TAU / 4);
				return { p: [0, 1, 2].map((k) => end.p[k] + way[k] * end.r * sin(a)) as P, r: Math.max(1e-4, end.r * cos(a)) };
			});
		};
		const body = [...cap(knots[0], knots[1]).reverse(), ...knots, ...cap(knots[knots.length - 1], knots[knots.length - 2])];
		const area = [0];
		for (let i = 1; i < body.length; i++) {
			const l = hypot(...less(body[i].p, body[i - 1].p));
			area.push(area[i - 1] + ((body[i].r + body[i - 1].r) / 2) * hypot(l, body[i].r - body[i - 1].r));
		}
		return { knots, body, area };
	});
	const total = parts.reduce((sum, p) => sum + p.area[p.area.length - 1], 0);
	const out = new Float32Array(n * 8);
	for (let i = 0, k = 0; k < n && i < n * 4; i++) {
		const [u, v] = even(i);
		let s = u * total;
		let part = parts[0];
		for (part of parts) {
			const all = part.area[part.area.length - 1];
			if (s <= all) break;
			s -= all;
		}
		let j = 1;
		while (j < part.area.length - 1 && part.area[j] < s) j++;
		const [a, b] = [part.body[j - 1], part.body[j]];
		const f = (s - part.area[j - 1]) / (part.area[j] - part.area[j - 1] || 1);
		const way = less(b.p, a.p);
		const l = hypot(...way) || 1e-6;
		const t = unit(way);
		const side = unit(cross(t, [0, 0, 1]));
		const up = cross(side, t);
		const [c, d, r] = [cos(v * TAU), sin(v * TAU), a.r + (b.r - a.r) * f];
		const round = side.map((x, m) => x * c + up[m] * d) as P;
		const p = a.p.map((x, m) => x + way[m] * f + round[m] * r) as P;
		// nothing is drawn where one stroke runs inside another
		if (parts.some((other) => other !== part && other.knots.some((o) => hypot(...less(p, o.p)) < o.r * 0.985))) continue;
		const normal = unit(round.map((x, m) => x - (t[m] * (b.r - a.r)) / l) as P);
		out.set([...p, (parts.indexOf(part) + s / part.area[part.area.length - 1]) / parts.length, ...normal, SOLID], k++ * 8);
	}
	return out;
}

/** CM101: the number that every circle knows, written with a full brush */
const pi = (n: number) =>
	strokes(n, [
		[[-0.9, 0.3, 0, 0.045], [-0.78, 0.55, 0, 0.11], [-0.5, 0.7, 0, 0.155], [0, 0.71, 0, 0.15], [0.5, 0.71, 0, 0.15], [0.88, 0.76, 0, 0.12]],
		[[-0.27, 0.66, 0, 0.115], [-0.29, 0.25, 0, 0.12], [-0.37, -0.25, 0, 0.14], [-0.6, -0.72, 0, 0.17]],
		[[0.33, 0.66, 0, 0.125], [0.3, 0.2, 0, 0.135], [0.29, -0.3, 0, 0.15], [0.4, -0.67, 0, 0.155], [0.66, -0.74, 0, 0.115], [0.86, -0.52, 0, 0.045]]
	]);

/** Workshops: balls piled as closely as balls can be, as Kepler guessed and Hales proved */
function pile(n: number): Dots {
	const r = 0.222;
	const balls: P[] = [];
	for (let row = 0; row < 4; row++)
		for (let i = 0; i <= row; i++)
			for (let j = 0; j <= i; j++) balls.push([(j - i / 2) * 2 * r, (1.5 - row) * r * 1.633 - 0.04, (i - row * (2 / 3)) * r * 1.732]);
	const out = new Float32Array(n * 8);
	for (let k = 0; k < n; k++) {
		const [u, v] = even(floor(k / balls.length)); // every ball gets its turn
		const y = 1 - 2 * u;
		const s = sqrt(1 - y * y);
		const normal: P = [s * cos(v * TAU), y, s * sin(v * TAU)];
		const c = balls[k % balls.length];
		out.set([c[0] + normal[0] * r, c[1] + normal[1] * r, c[2] + normal[2] * r, c[1] / 2 + 0.5, ...normal, SOLID], k * 8);
	}
	return out;
}

/** Competitions: Hopf's rings; each goes through every other one */
const fibres = (n: number) =>
	tubes(n, Array.from({ length: 16 }, (_, k) =>
		ring(160, (t) => {
			const f = (k / 16) * TAU;
			const w = 0.4 / (1 - Math.SQRT1_2 * sin(t + f));
			return [Math.SQRT1_2 * cos(t) * w, Math.SQRT1_2 * cos(t + f) * w * 1.15, Math.SQRT1_2 * sin(t) * w];
		})
	), 0.034);

/** Weekly talks: the skin of a drum */
const ripple = (n: number) =>
	surface(n, (u, v) => [sqrt(u) * cos(v * TAU), 0, sqrt(u) * sin(v * TAU)], (u) => sqrt(u), RIPPLE);

/** Upcoming events: a stair that winds round and round */
const helicoid = (n: number) =>
	surface(n, (u, v) => {
		const [a, r] = [(u - 0.5) * TAU * 2.1, (v - 0.5) * 1.36];
		return [r * cos(a), (u - 0.5) * 1.72, r * sin(a)];
	}, (u) => u);

/** Contact: Möbius' band, which has only one side */
const mobius = (n: number) =>
	surface(n, (u, v) => {
		const [a, w] = [u * TAU, (v - 0.5) * 0.56];
		const r = 0.7 + w * cos(a * 0.5);
		return [r * cos(a), w * sin(a * 0.5), r * sin(a)];
	}, (u) => u);

/** Constitution: the gyroid, a surface that divides space into two equal halves */
function gyroid(n: number): Dots {
	const out = new Float32Array(n * 8);
	const f = 5.6;
	for (let i = 0, k = 0; k < n && i < n * 60; i++) {
		let p = even(i).map((v) => v * 2 - 1) as P;
		if (hypot(...p) > 0.94) continue;
		const g = () => sin(f * p[0]) * cos(f * p[1]) + sin(f * p[1]) * cos(f * p[2]) + sin(f * p[2]) * cos(f * p[0]);
		const slope = (): P => [
			f * (cos(f * p[0]) * cos(f * p[1]) - sin(f * p[2]) * sin(f * p[0])),
			f * (cos(f * p[1]) * cos(f * p[2]) - sin(f * p[0]) * sin(f * p[1])),
			f * (cos(f * p[2]) * cos(f * p[0]) - sin(f * p[1]) * sin(f * p[2]))
		];
		let d = slope();
		if (abs(g()) > 0.03 * hypot(...d)) continue;
		for (let s = 0; s < 2; s++) {
			const step = g() / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
			p = p.map((v, j) => v - d[j] * step) as P;
			d = slope();
		}
		out.set([...p, p[1] / 1.9 + 0.5, ...unit(d), SOLID], k++ * 8);
	}
	return out;
}

/** Grievances: two rings, each passing through the other */
const rings = (n: number) =>
	tubes(n, [ring(200, (a) => [-0.3 + 0.56 * cos(a), 0.56 * sin(a), 0]), ring(200, (a) => [0.3 + 0.56 * cos(a), 0, 0.56 * sin(a)])], 0.135);

/** Sponsors: Dini's surface, a horn wound round itself that is curved the same everywhere */
const dini = (n: number) =>
	surface(n, (u, v) => {
		const [a, b] = [u * TAU * 2.15, 0.06 + v * 1.9];
		return [0.7 * cos(a) * sin(b), 0.36 * (cos(b) + Math.log(Math.tan(b / 2))) + 0.072 * a - 0.08, 0.7 * sin(a) * sin(b)];
	}, (u) => u);

/** Contests: a ball that swells into petals */
const bloom = (n: number) =>
	surface(n, (u, v) => {
		const [a, b] = [Math.acos(Math.max(-1, Math.min(1, 1 - 2 * u))), v * TAU];
		const r = 0.56 + 0.4 * abs(sin(3 * a) * cos(3 * b)) ** 1.2;
		return [r * sin(a) * cos(b), r * cos(a), r * sin(a) * sin(b)];
	}, (u, v) => v);

/** How a figure is made, how far it leans towards the viewer, and how fast it turns; one with a front only sways about it. */
export interface Figure { make: (n: number) => Dots; tilt: number; spin: number; front?: number; /** how much of the dots it needs; fewer dots are drawn stronger */ share?: number }
export const figures = {
	attractor: { make: attractor, tilt: 0.3, spin: 0.14 },
	sorting: { make: sorting, tilt: 0.34, spin: 0, front: -0.28, share: 0.7 },
	pi: { make: pi, tilt: 0.12, spin: 0, front: -0.1, share: 0.8 },
	pile: { make: pile, tilt: 0.42, spin: 0.14 },
	fibres: { make: fibres, tilt: 0.5, spin: 0.16 },
	ripple: { make: ripple, tilt: 0.72, spin: 0.05 },
	helicoid: { make: helicoid, tilt: 0.42, spin: 0.24 },
	mobius: { make: mobius, tilt: 0.55, spin: 0.2 },
	gyroid: { make: gyroid, tilt: 0.35, spin: 0.13 },
	rings: { make: rings, tilt: 0.4, spin: 0.2 },
	dini: { make: dini, tilt: 0.35, spin: 0.16 },
	bloom: { make: bloom, tilt: 0.4, spin: 0.15 }
} satisfies Record<string, Figure>;
export type FigureName = keyof typeof figures;

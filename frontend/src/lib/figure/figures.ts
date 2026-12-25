// The solid figures of the site, all built of balls and rods, after parts of the Lemma library.
// A figure is a function of time that puts its pieces into a list; every piece is a rod with two
// ends, and a ball is a rod without length. So one figure can turn into any other, piece by piece.

type P = [number, number, number];
/** end, radius, end, radius, light at both ends, strength, 1 where the rod goes on at its ends */
export type Piece = [number, number, number, number, number, number, number, number, number, number, number, number];
export interface Figure {
	make: (t: number, out: Piece[]) => void;
	/** turns per second in radians; 0 for figures that only sway */
	spin: number;
	tilt: number;
}

const TAU = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const bump = (x: number, w: number) => Math.exp((-x * x) / (w * w));
function dice(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};
}
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const ball = (out: Piece[], p: P, r: number, heat = 0, k = 1) => out.push([...p, r, ...p, r, heat, heat, k, 0]);
const rod = (out: Piece[], a: P, b: P, r: number, h = 0, g = h, k = 1, r2 = r) => out.push([...a, r, ...b, r2, h, g, k, 0]);
/** a tube through many points */
function tube(out: Piece[], n: number, at: (u: number) => P, r: number, heat: (u: number) => number, closed = true) {
	const p = Array.from({ length: n + 1 }, (_, i) => at(i / n));
	for (let i = 0; i < n; i++) out.push([...p[i], r, ...p[i + 1], r, heat(i / n), heat((i + 1) / n), 1, !closed && (i === 0 || i === n - 1) ? 0 : 1]);
}
/** points spread evenly over a sphere */
const spread = (n: number): P[] =>
	Array.from({ length: n }, (_, i) => {
		const y = 1 - (2 * (i + 0.5)) / n;
		const a = i * 2.399963;
		return [Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)];
	});

/** CP101: a graph that is searched breadth first, over and over, each time from another point */
const graph: Figure = (() => {
	const random = dice(11);
	const nodes: P[] = [];
	while (nodes.length < 40) {
		const p: P = [random() * 2 - 1, (random() * 2 - 1) * 0.86, random() * 2 - 1];
		if (Math.hypot(p[0], p[1] / 0.86, p[2]) < 1 && nodes.every((q) => far(p, q) > 0.34)) nodes.push(p);
		else if (random() < 0.0005) break;
	}
	const edges: [number, number][] = [];
	nodes.forEach((p, i) => {
		const near = nodes.map((q, j) => [far(p, q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
		for (const [, j] of near) if (!edges.some(([a, b]) => (a === j && b === i) || (a === i && b === j))) edges.push([i, j]);
	});
	const search = (from: number) => {
		const depth = nodes.map(() => 99);
		depth[from] = 0;
		for (let queue = [from]; queue.length; ) {
			const at = queue.shift()!;
			for (const [a, b] of edges) {
				const to = a === at ? b : b === at ? a : -1;
				if (to >= 0 && depth[to] === 99) (depth[to] = depth[at] + 1), queue.push(to);
			}
		}
		return depth;
	};
	const depths = nodes.map((_, i) => search(i));
	return {
		spin: 0.16,
		tilt: 0.25,
		make(t, out) {
			const round = 9;
			const depth = depths[(Math.floor(t / round) * 7) % nodes.length];
			const time = t % round;
			const front = time * 1.25 - 0.4;
			const gone = 1 - smooth(round - 1.4, round - 0.2, time);
			const lit = (d: number) => smooth(-0.1, 0.35, front - d) * gone;
			for (const [a, b] of edges) {
				const tree = Math.abs(depth[a] - depth[b]) === 1;
				rod(out, nodes[a], nodes[b], tree ? 0.013 + 0.006 * Math.min(lit(depth[a]), lit(depth[b])) : 0.011, lit(depth[a]) * (tree ? 0.8 : 0.3), lit(depth[b]) * (tree ? 0.8 : 0.3));
			}
			nodes.forEach((p, i) => ball(out, p, 0.058 + 0.026 * lit(depth[i]) + 0.03 * bump(front - depth[i] - 0.2, 0.3), lit(depth[i])));
		}
	};
})();

/** CM101: a trefoil knot with light running along it */
const knot: Figure = {
	spin: 0.3,
	tilt: 0.35,
	make(t, out) {
		const at = (u: number): P => {
			const a = u * TAU;
			const r = 0.62 + 0.27 * Math.cos(3 * a);
			return [r * Math.cos(2 * a), r * Math.sin(2 * a), 0.33 * Math.sin(3 * a)];
		};
		const heat = (u: number) => [0, 0.5].reduce((sum, k) => sum + bump(((((u - t * 0.07 + k) % 1) + 1) % 1) - 0.5, 0.09), 0);
		tube(out, 180, at, 0.105, heat);
	}
};

/** Workshops: a glass cube that fills with balls */
const packing: Figure = {
	spin: 0.2,
	tilt: 0.42,
	make(t, out) {
		const s = 0.66;
		const corner = (i: number): P => [i & 1 ? s : -s, i & 2 ? s : -s, i & 4 ? s : -s];
		for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) rod(out, corner(i), corner(i | bit), 0.011, 0.35);
		const time = t % 15;
		const n = 4;
		for (let k = 0; k < n * n * n; k++) {
			const [x, z, y] = [k % n, Math.floor(k / n) % n, Math.floor(k / n / n)];
			const start = 0.4 + y * 1.5 + ((x * 5 + z * 3) % 16) * 0.085;
			const down = clamp((time - start) / 0.62);
			const fall = down < 1 ? 1 - down * down : 0.05 * Math.abs(Math.sin((time - start - 0.62) * 9)) * Math.exp(-(time - start - 0.62) * 5);
			const out_ = smooth(12.2 + ((x + z + y) % 5) * 0.2, 13.2 + ((x + z + y) % 5) * 0.2, time);
			const step = (2 * s) / n;
			ball(out, [-s + (x + 0.5) * step, -s + (y + 0.5) * step + fall * 0.9, -s + (z + 0.5) * step], step * 0.485 * smooth(0, 0.25, down) * (1 - out_), (x + y + z) % 2 ? 0.75 : 0.05);
		}
	}
};

/** Competitions: a tournament; the winners' light climbs from the leaves to the top */
const tree: Figure = (() => {
	const rows = [16, 8, 4, 2, 1];
	const at = (row: number, i: number): P => {
		const r = [0.88, 0.64, 0.4, 0.2, 0][row];
		const a = ((i + 0.5) / rows[row]) * TAU;
		return [r * Math.cos(a), -0.6 + row * 0.35, r * Math.sin(a)];
	};
	return {
		spin: 0.22,
		tilt: 0.3,
		make(t, out) {
			const round = 8;
			const random = dice(7 + Math.floor(t / round) * 31);
			const time = t % round;
			const gone = 1 - smooth(round - 1.1, round - 0.1, time);
			const wins = rows.map((n, row) => Array.from({ length: n }, () => (row === 4 ? 0 : Math.floor(random() * 2))));
			for (let row = 0; row < 5; row++) {
				const reached = smooth(row * 1.05, row * 1.05 + 0.5, time) * gone;
				for (let i = 0; i < rows[row]; i++) {
					ball(out, at(row, i), 0.05 + row * 0.014 + 0.03 * bump(time - row * 1.05 - 0.45, 0.28) + (row === 4 ? 0.03 : 0), reached);
					if (row === 4) continue;
					const won = wins[row + 1][i >> 1] === (i & 1);
					const climb = won ? smooth(row * 1.05 + 0.35, row * 1.05 + 1.1, time) * gone : 0;
					const [a, b] = [at(row, i), at(row + 1, i >> 1)];
					rod(out, a, b, 0.014, won ? reached : 0.05, climb);
					if (climb > 0.01 && climb < 0.99 && gone === 1) ball(out, [a[0] + (b[0] - a[0]) * climb, a[1] + (b[1] - a[1]) * climb, a[2] + (b[2] - a[2]) * climb], 0.034, 1);
				}
			}
		}
	};
})();

/** Weekly talks: three tubes that swing against each other, like a voice on its way */
const waves: Figure = {
	spin: 0,
	tilt: 0.1,
	make(t, out) {
		for (let k = 0; k < 3; k++) {
			const phase = (k * TAU) / 3;
			const at = (u: number): P => {
				const x = u * 2 - 1;
				const loud = Math.cos((x * Math.PI) / 2) ** 0.8 * (0.42 + 0.16 * Math.sin(t * 0.9 + x * 2.2));
				const a = x * 7 - t * 1.1 + phase;
				return [x * 1.12, loud * Math.sin(a), loud * 0.8 * Math.cos(a)];
			};
			tube(out, 64, at, 0.05, (u) => bump((((u * 1.4 - t * 0.22 + k / 3) % 1) + 1) % 1 - 0.5, 0.16), false);
		}
	}
};

/** Contact: a globe with messages on their way round it */
const globe: Figure = (() => {
	const points = spread(64).map((p) => p.map((x) => x * 0.86) as P);
	const edges: [number, number][] = [];
	points.forEach((p, i) => points.forEach((q, j) => j > i && far(p, q) < 0.415 && edges.push([i, j])));
	const random = dice(3);
	const trips = Array.from({ length: 9 }, () => [Math.floor(random() * 64), Math.floor(random() * 64), random()]).filter(([a, b]) => a !== b && far(points[a], points[b]) < 1.6);
	const over = (a: P, b: P, u: number): P => {
		const p = a.map((x, i) => x + (b[i] - x) * u) as P;
		const l = Math.hypot(...p) || 1;
		const r = 0.88 + 0.32 * Math.sin(Math.PI * u) * Math.min(1, far(a, b));
		return p.map((x) => (x / l) * r) as P;
	};
	return {
		spin: 0.2,
		tilt: 0.35,
		make(t, out) {
			for (const [a, b] of edges) rod(out, points[a], points[b], 0.0075, 0.05);
			const heat = points.map(() => 0);
			for (const [a, b, off] of trips) {
				const u = ((t * 0.2 + off) % 1) * 1.5;
				const head = Math.min(1, u);
				const tail = clamp(u - 0.45);
				heat[a] = Math.max(heat[a], bump(u, 0.2));
				heat[b] = Math.max(heat[b], bump(u - 1.05, 0.2));
				for (let i = 0; i < 10; i++) {
					const [v, w] = [tail + ((head - tail) * i) / 10, tail + ((head - tail) * (i + 1)) / 10];
					out.push([...over(points[a], points[b], v), 0.006 + 0.01 * (i / 10), ...over(points[a], points[b], w), 0.006 + 0.01 * ((i + 1) / 10), 1, 1, head > tail + 0.01 ? 1 : 0, 1]);
				}
				ball(out, over(points[a], points[b], head), 0.034 * (1 - smooth(1.2, 1.45, u)), 1);
			}
			points.forEach((p, i) => ball(out, p, 0.026 + 0.045 * heat[i], heat[i]));
		}
	};
})();

/** Constitution: a lattice that leans and stands up again */
const lattice: Figure = {
	spin: 0.14,
	tilt: 0.32,
	make(t, out) {
		const n = 4;
		const lean = 0.32 * Math.sin(t * 0.5);
		const p = (i: number, j: number, k: number): P => {
			const y = (j / 3 - 0.5) * 1.24;
			return [(i / 3 - 0.5) * 1.24 + y * lean, y, (k / 3 - 0.5) * 1.24 + y * lean * 0.4];
		};
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++)
				for (let k = 0; k < n; k++) {
					const heat = (a: number, b: number, c: number) => bump((((a + b + c) / 9 - t * 0.16) % 1 + 1) % 1 - 0.5, 0.13);
					const h = heat(i, j, k);
					if (i < 3) rod(out, p(i, j, k), p(i + 1, j, k), 0.012, h * 0.7, heat(i + 1, j, k) * 0.7);
					if (j < 3) rod(out, p(i, j, k), p(i, j + 1, k), 0.012, h * 0.7, heat(i, j + 1, k) * 0.7);
					if (k < 3) rod(out, p(i, j, k), p(i, j, k + 1), 0.012, h * 0.7, heat(i, j, k + 1) * 0.7);
					ball(out, p(i, j, k), 0.05 + 0.022 * h, h);
				}
	}
};

/** Grievances: two rings, each passing through the other */
const rings: Figure = {
	spin: 0.26,
	tilt: 0.4,
	make(t, out) {
		const sway = 0.12 * Math.sin(t * 0.7);
		const heat = (s: number) => (u: number) => bump((((u * 2 + s * t * 0.16) % 1) + 1) % 1 - 0.5, 0.17);
		tube(out, 72, (u) => [-0.3 + 0.58 * Math.cos(u * TAU), 0.58 * Math.sin(u * TAU) * Math.cos(sway), 0.58 * Math.sin(u * TAU) * Math.sin(sway)], 0.1, heat(1));
		tube(out, 72, (u) => [0.3 + 0.58 * Math.cos(u * TAU), 0.58 * Math.sin(u * TAU) * Math.sin(sway), 0.58 * Math.sin(u * TAU) * Math.cos(sway)], 0.1, heat(-1));
	}
};

/** Sponsors: a cube of four dimensions, turning through the fourth */
const hypercube: Figure = {
	spin: 0.12,
	tilt: 0.3,
	make(t, out) {
		const [a, b] = [t * 0.42, t * 0.27];
		const p = Array.from({ length: 16 }, (_, i): P => {
			let [x, y, z, w]: number[] = [1, 2, 4, 8].map((bit) => (i & bit ? 1 : -1));
			[x, w] = [x * Math.cos(a) - w * Math.sin(a), x * Math.sin(a) + w * Math.cos(a)];
			[z, w] = [z * Math.cos(b) - w * Math.sin(b), z * Math.sin(b) + w * Math.cos(b)];
			const k = 1.32 / (3.1 - w);
			return [x * k, y * k, z * k];
		});
		for (let i = 0; i < 16; i++) for (const bit of [1, 2, 4, 8]) if (!(i & bit)) rod(out, p[i], p[i | bit], 0.021, bit === 8 ? 0.85 : 0.05);
		p.forEach((q, i) => ball(out, q, 0.062, i & 8 ? 0.85 : 0.1));
	}
};

/** Blog: the whole numbers wound up in a spiral; the primes light up as the light goes round */
const primes: Figure = (() => {
	const N = 340;
	const prime = (n: number) => {
		if (n < 2) return false;
		for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
		return true;
	};
	const list = Array.from({ length: N }, (_, i) => {
		const n = i + 1;
		const r = Math.sqrt(n / N);
		const a = Math.sqrt(n) * TAU;
		return { p: [r * Math.cos(a), 0, r * Math.sin(a)] as P, r, prime: prime(n) };
	});
	return {
		spin: 0.1,
		tilt: 0.95,
		make(t, out) {
			const ring = (t * 0.2) % 1.5;
			for (const n of list) {
				const pass = bump(n.r - ring, 0.09);
				ball(out, [n.p[0], 0.09 * Math.sin(n.r * 7 - t * 0.9) + pass * (n.prime ? 0.16 : 0.03), n.p[2]], (n.prime ? 0.03 : 0.0125) + 0.012 * pass * (n.prime ? 1 : 0), n.prime ? 0.72 + 0.28 * pass : 0);
			}
		}
	};
})();

/** Contests: a ball of needles that breathes */
const needles: Figure = (() => {
	const points = spread(300);
	return {
		spin: 0.2,
		tilt: 0.3,
		make(t, out) {
			for (const p of points) {
				const long = 0.74 + 0.13 * Math.sin(p[0] * 4 + t * 1.3) * Math.sin(p[1] * 5 - t) + 0.12 * Math.sin(p[2] * 6 + t * 0.7);
				rod(out, p.map((x) => x * 0.24) as P, p.map((x) => x * long) as P, 0.004, 0.95, smooth(0.7, 0.96, long), 1, 0.017);
			}
		}
	};
})();

/** Upcoming events: days going round on their orbits */
const orbits: Figure = {
	spin: 0.05,
	tilt: 0.5,
	make(t, out) {
		for (let k = 0; k < 4; k++) {
			const r = 0.3 + k * 0.21;
			const lean = 0.22 * Math.sin(t * 0.25 + k * 0.9);
			const at = (u: number): P => [r * Math.cos(u * TAU), r * Math.sin(u * TAU) * lean, r * Math.sin(u * TAU)];
			const pace = (t * 0.16) / (0.6 + k * 0.5);
			tube(out, 60, at, 0.0085, (u) => 0.9 * Math.exp(-((((pace - u) % 1) + 1) % 1) * 6));
			ball(out, at(pace), 0.052 + 0.012 * (k % 2), 1);
		}
		ball(out, [0, 0, 0], 0.13, 0.4);
	}
};

export const figures = { graph, knot, packing, tree, waves, globe, lattice, rings, hypercube, primes, needles, orbits };
export type FigureName = keyof typeof figures;

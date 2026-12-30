// The figures of the site: surfaces out of mathematics, each given as a great many points spread
// evenly over it. The scene draws them as an engraver would, with nothing but fine dots.

import { clamp, TAU } from '$lib/maths';
import { COLUMNS, columnHeight } from './sorter';

type Vector = [x: number, y: number, z: number];

/** The dots of a figure, eight numbers for each: place, how far along the figure it lies (0..1), normal, kind. */
export type Dots = Float32Array;
export const NUMBERS_PER_DOT = 8;
/** What kind of dot it is: SOLID hides what lies behind it, RIPPLE also moves, CLOUD is only a crowd of points. */
export const SOLID = 0, RIPPLE = 1, CLOUD = 2;
/** From here on the kind names a column, which the scene moves about: FIRST_COLUMN + its number. */
export const FIRST_COLUMN = 10;

const { sin, cos, sqrt, abs, floor, hypot } = Math;
const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const subtract = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const normalize = (a: Vector): Vector => {
	const length = hypot(...a) || 1;
	return [a[0] / length, a[1] / length, a[2] / length];
};

/** A number from 0 to 1 that looks random but is always the same for the same i. The constants are those of MurmurHash3 and the golden ratio (2^32 / 1.618...). */
const seededRandom = (i: number) => {
	let hash = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
	hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
	return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
};

/** The solution of x^3 = x + 1. Steps of 1/x and 1/x^2 spread points over a square without gaps or clumps (the "R2 sequence"), as steps of the golden ratio do along a line. */
const PLASTIC_NUMBER = 1.324717957244746;
const GOLDEN_RATIO = (1 + sqrt(5)) / 2;

/** The i-th of a row of points that fill a square evenly, however many are used; the third number is random. */
const evenlySpread = (i: number): Vector => [(0.5 + i / PLASTIC_NUMBER) % 1, (0.5 + i / PLASTIC_NUMBER ** 2) % 1, seededRandom(i)];

/** A surface given by two numbers from 0 to 1; places that are stretched wide get more of the dots. */
function surface(count: number, placeAt: (u: number, v: number) => Vector, alongAt: (u: number, v: number) => number, kind = SOLID): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const step = 1e-3;
	/** straight out of the surface, and the longer the more the surface is stretched there */
	const normalAt = (u: number, v: number) => cross(subtract(placeAt(u + step, v), placeAt(u - step, v)), subtract(placeAt(u, v + step), placeAt(u, v - step)));
	let longest = 0;
	const SAMPLES = 900;
	for (let i = 0; i < SAMPLES; i++) {
		const [u, v] = evenlySpread(i);
		longest = Math.max(longest, hypot(...normalAt(u, v)));
	}
	const maxTries = count * 40;
	for (let i = 0, made = 0; made < count && i < maxTries; i++) {
		const [u, v, random] = evenlySpread(i);
		const normal = normalAt(u, v);
		if (hypot(...normal) < random * longest) continue;
		dots.set([...placeAt(u, v), alongAt(u, v), ...normalize(normal), kind], made++ * NUMBERS_PER_DOT);
	}
	return dots;
}

/** Tubes along closed or open lines. */
function tubes(count: number, lines: Vector[][], radius: number, closed = true): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const parts = lines.map((line) => {
		const size = line.length;
		const next = (i: number) => (closed ? line[(i + 1) % size] : line[Math.min(size - 1, i + 1)]);
		const previous = (i: number) => (closed ? line[(i - 1 + size) % size] : line[Math.max(0, i - 1)]);
		const distances = [0]; // from the start of the line to each of its points
		for (let i = 0; i < (closed ? size : size - 1); i++) distances.push(distances[i] + hypot(...subtract(next(i), line[i])));
		// two directions across the line, carried along it without twisting; any first one will do that isn't along the line
		let side: Vector = normalize(cross(subtract(next(0), previous(0)), [0.31, 0.87, 0.39]));
		const frames = line.map((_, i) => {
			const forward = normalize(subtract(next(i), previous(i)));
			const lean = side[0] * forward[0] + side[1] * forward[1] + side[2] * forward[2];
			side = normalize([side[0] - forward[0] * lean, side[1] - forward[1] * lean, side[2] - forward[2] * lean]);
			return [side, cross(forward, side)];
		});
		return { line, distances, length: distances[distances.length - 1], frames, next };
	});
	const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
	for (let k = 0; k < count; k++) {
		const [u, v] = evenlySpread(k);
		let distance = u * totalLength;
		let part = parts[0];
		for (part of parts) {
			if (distance <= part.length) break;
			distance -= part.length;
		}
		// the stretch of the line that this distance falls in, by halving
		let [low, high] = [0, part.distances.length - 1];
		while (high - low > 1) {
			const middle = (low + high) >> 1;
			if (part.distances[middle] <= distance) low = middle;
			else high = middle;
		}
		const share = (distance - part.distances[low]) / (part.distances[high] - part.distances[low] || 1);
		const [start, end] = [part.line[low], part.next(low)];
		const [side, up] = part.frames[low];
		const [c, s] = [cos(v * TAU), sin(v * TAU)];
		const normal = [0, 1, 2].map((axis) => side[axis] * c + up[axis] * s);
		const place = [0, 1, 2].map((axis) => start[axis] + (end[axis] - start[axis]) * share + normal[axis] * radius);
		dots.set([...place, distance / part.length, ...normal, SOLID], k * NUMBERS_PER_DOT);
	}
	return dots;
}
/** A closed line: where it is at every angle of one turn. */
const loop = (steps: number, placeAt: (angle: number) => Vector): Vector[] => Array.from({ length: steps }, (_, i) => placeAt((i / steps) * TAU));

/** Blog: a strange attractor (Aizawa's), the path of one point that never comes back to where it was */
function attractor(count: number): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const TIME_STEP = 0.0061;
	const WARM_UP = 400; // the first points are still on their way to the attractor
	const SCALE = 0.64;
	const COLOUR_LAPS = 97; // how often "along the figure" starts anew on the way
	let [x, y, z] = [0.1, 0, 0];
	// the dots are dealt out in turn, so that any part of them shows the whole
	const dealt = (i: number) => (i / GOLDEN_RATIO) % 1;
	const slots = Array.from({ length: count }, (_, i) => i).sort((i, j) => dealt(i) - dealt(j));
	for (let i = -WARM_UP; i < count; i++) {
		for (let step = 0; step < (i < 0 ? 10 : 2); step++) {
			// Aizawa's equations with a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1
			const [dx, dy] = [(z - 0.7) * x - 3.5 * y, 3.5 * x + (z - 0.7) * y];
			const dz = 0.6 + 0.95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x ** 3;
			[x, y, z] = [x + dx * TIME_STEP, y + dy * TIME_STEP, z + dz * TIME_STEP];
		}
		if (i >= 0) dots.set([x * SCALE, (z - 0.62) * SCALE, y * SCALE, ((i * COLOUR_LAPS) / count) % 1, 0, 0, 0, CLOUD], slots[i] * NUMBERS_PER_DOT);
	}
	return dots;
}

/** CP101: columns that are being sorted. Every column is made where it stands on its own; the scene moves it. */
function sorting(count: number): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const radius = 0.106;
	const floorY = -0.78;
	const areas = Array.from({ length: COLUMNS }, (_, i) => columnHeight(i) + radius / 2); // the side, and the lid
	const totalArea = areas.reduce((a, b) => a + b, 0);
	for (let k = 0; k < count; k++) {
		const [u, v, random] = evenlySpread(k);
		let rest = u * totalArea;
		let column = 0;
		while (column < COLUMNS - 1 && rest > areas[column]) rest -= areas[column++];
		const [c, s, height] = [cos(v * TAU), sin(v * TAU), columnHeight(column)];
		const onLid = rest > height;
		const fromAxis = onLid ? radius * sqrt(random) : radius;
		dots.set([c * fromAxis, (onLid ? height : rest) + floorY, s * fromAxis, column / COLUMNS, ...(onLid ? [0, 1, 0] : [c, 0, s]), FIRST_COLUMN + column], k * NUMBERS_PER_DOT);
	}
	return dots;
}

/** CM101: the sign for what never ends, one loop that passes over itself */
const infinity = (count: number) =>
	tubes(count, [loop(320, (angle) => [0.96 * cos(angle), 0.86 * sin(angle) * cos(angle), 0.19 * sin(angle)])], 0.165);

/** Workshops: balls piled as closely as balls can be, as Kepler guessed and Hales proved */
function pile(count: number): Dots {
	const radius = 0.222;
	const LAYERS = 4;
	// how far apart the layers and the rows lie when the balls touch, in radii
	const LAYER_HEIGHT = 2 * sqrt(2 / 3);
	const ROW_DEPTH = sqrt(3);
	const balls: Vector[] = [];
	for (let layer = 0; layer < LAYERS; layer++)
		for (let row = 0; row <= layer; row++)
			for (let i = 0; i <= row; i++) balls.push([(i - row / 2) * 2 * radius, ((LAYERS - 1) / 2 - layer) * radius * LAYER_HEIGHT - 0.04, (row - layer * (2 / 3)) * radius * ROW_DEPTH]);
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	for (let k = 0; k < count; k++) {
		const [u, v] = evenlySpread(floor(k / balls.length)); // every ball gets its turn
		const y = 1 - 2 * u;
		const fromAxis = sqrt(1 - y * y);
		const normal: Vector = [fromAxis * cos(v * TAU), y, fromAxis * sin(v * TAU)];
		const ball = balls[k % balls.length];
		dots.set([ball[0] + normal[0] * radius, ball[1] + normal[1] * radius, ball[2] + normal[2] * radius, ball[1] / 2 + 0.5, ...normal, SOLID], k * NUMBERS_PER_DOT);
	}
	return dots;
}

/** A smooth line through a few places (a Catmull-Rom spline). */
function smoothLine(places: number[][], steps = 24): number[][] {
	const at = (i: number) => places[clamp(i, 0, places.length - 1)];
	const line: number[][] = [];
	for (let i = 0; i < places.length - 1; i++)
		for (let step = 0; step < steps; step++) {
			const t = step / steps;
			const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
			line.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
		}
	return [...line, places[places.length - 1]];
}

/** Turned on a lathe: outlines, each a line of (distance from the middle, height), go once round. With a lift, walls that lean over take light from above. */
function turned(count: number, outlines: number[][][], lift = 0): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const parts = outlines.flatMap((line) => line.slice(1).map((to, i) => ({ from: line[i], to })));
	const areas = [0]; // of all the parts before each one
	for (const { from, to } of parts) areas.push(areas[areas.length - 1] + ((from[0] + to[0]) / 2) * hypot(to[0] - from[0], to[1] - from[1]));
	for (let k = 0; k < count; k++) {
		const [u, v] = evenlySpread(k);
		const area = u * areas[parts.length];
		let part = 0;
		while (part < parts.length - 1 && areas[part + 1] < area) part++;
		const { from, to } = parts[part];
		const share = (area - areas[part]) / (areas[part + 1] - areas[part] || 1);
		const [radius, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
		const [c, s] = [cos(v * TAU), sin(v * TAU)];
		const [outward, upward] = [to[1] - from[1], from[0] - to[0]]; // straight out of the outline
		dots.set([radius * c, y, radius * s, y / 2 + 0.5, ...normalize([outward * c, upward + lift * abs(outward), outward * s]), SOLID], k * NUMBERS_PER_DOT);
	}
	return dots;
}

/** Competitions: the cup that goes to the winner, with two handles like the one in the society's logo */
function trophy(count: number): Dots {
	const HANDLE_EVERY = 5; // every fifth dot belongs to the handles, so that any number of dots shows the whole
	const cup = turned(count, [
		[[0.37, -0.9], [0.37, -0.74]],
		[[0.37, -0.74], [0.29, -0.74]],
		smoothLine([[0.29, -0.74], [0.27, -0.66], [0.13, -0.57], [0.08, -0.42], [0.085, -0.3], [0.2, -0.2], [0.39, -0.04], [0.49, 0.24], [0.53, 0.56], [0.57, 0.86]]),
		[[0.57, 0.86], [0.53, 0.86]],
		smoothLine([[0.53, 0.86], [0.49, 0.56], [0.45, 0.24], [0.35, 0], [0.02, -0.14]])
	], 0.42);
	const handle = (side: number) => smoothLine([[0.48, 0.66], [0.72, 0.74], [0.89, 0.62], [0.87, 0.38], [0.69, 0.18], [0.43, 0.08]]).map(([x, y]): Vector => [side * x, y, 0]);
	const handles = tubes(floor(count / HANDLE_EVERY) + 1, [handle(-1), handle(1)], 0.058, false);
	for (let k = 0; k < count; k += HANDLE_EVERY) {
		const i = k / HANDLE_EVERY;
		cup.set(handles.subarray(i * NUMBERS_PER_DOT, (i + 1) * NUMBERS_PER_DOT), k * NUMBERS_PER_DOT);
	}
	return cup;
}

/** Weekly talks: the skin of a drum */
const ripple = (count: number) =>
	surface(count, (u, v) => [sqrt(u) * cos(v * TAU), 0, sqrt(u) * sin(v * TAU)], (u) => sqrt(u), RIPPLE);

/** Upcoming events: a stair that winds round and round */
function helicoid(count: number): Dots {
	const [TURNS, WIDTH, HEIGHT] = [2.1, 1.36, 1.72];
	return surface(count, (u, v) => {
		const [angle, radius] = [(u - 0.5) * TAU * TURNS, (v - 0.5) * WIDTH];
		return [radius * cos(angle), (u - 0.5) * HEIGHT, radius * sin(angle)];
	}, (u) => u);
}

/** Contact: Möbius' band, which has only one side */
function mobius(count: number): Dots {
	const [RADIUS, WIDTH] = [0.7, 0.56];
	return surface(count, (u, v) => {
		const [angle, across] = [u * TAU, (v - 0.5) * WIDTH];
		const radius = RADIUS + across * cos(angle / 2); // half a twist on the way round
		return [radius * cos(angle), across * sin(angle / 2), radius * sin(angle)];
	}, (u) => u);
}

/** Constitution: the gyroid, a surface that divides space into two equal halves */
function gyroid(count: number): Dots {
	const dots = new Float32Array(count * NUMBERS_PER_DOT);
	const frequency = 5.6; // of its waves, in radians
	const RADIUS = 0.94; // of the ball that is cut out of it
	/** The gyroid is where this is 0. */
	const valueAt = ([x, y, z]: Vector) => sin(frequency * x) * cos(frequency * y) + sin(frequency * y) * cos(frequency * z) + sin(frequency * z) * cos(frequency * x);
	const slopeAt = ([x, y, z]: Vector): Vector => [
		frequency * (cos(frequency * x) * cos(frequency * y) - sin(frequency * z) * sin(frequency * x)),
		frequency * (cos(frequency * y) * cos(frequency * z) - sin(frequency * x) * sin(frequency * y)),
		frequency * (cos(frequency * z) * cos(frequency * x) - sin(frequency * y) * sin(frequency * z))
	];
	const maxTries = count * 60;
	for (let i = 0, made = 0; made < count && i < maxTries; i++) {
		let place = evenlySpread(i).map((v) => v * 2 - 1) as Vector;
		if (hypot(...place) > RADIUS) continue;
		let slope = slopeAt(place);
		if (abs(valueAt(place)) > 0.03 * hypot(...slope)) continue; // too far from the surface
		// two steps of Newton's method bring it onto the surface
		for (let step = 0; step < 2; step++) {
			const move = valueAt(place) / (slope[0] ** 2 + slope[1] ** 2 + slope[2] ** 2);
			place = place.map((v, axis) => v - slope[axis] * move) as Vector;
			slope = slopeAt(place);
		}
		dots.set([...place, place[1] / 1.9 + 0.5, ...normalize(slope), SOLID], made++ * NUMBERS_PER_DOT);
	}
	return dots;
}

/** Grievances: two rings, each passing through the other */
function rings(count: number): Dots {
	const [RADIUS, THICKNESS, OFFSET, STEPS] = [0.56, 0.135, 0.3, 200];
	const upright = loop(STEPS, (angle) => [-OFFSET + RADIUS * cos(angle), RADIUS * sin(angle), 0]);
	const lying = loop(STEPS, (angle) => [OFFSET + RADIUS * cos(angle), 0, RADIUS * sin(angle)]);
	return tubes(count, [upright, lying], THICKNESS);
}

/** Sponsors: Dini's surface, a horn wound round itself that is curved the same everywhere */
function dini(count: number): Dots {
	const [TURNS, RADIUS, LENGTH, RISE] = [2.15, 0.7, 0.36, 0.072]; // RISE is how far it climbs while it turns by one radian
	return surface(count, (u, v) => {
		const [a, b] = [u * TAU * TURNS, 0.06 + v * 1.5]; // up to its sharp edge, where it would turn back
		return [RADIUS * cos(a) * sin(b), LENGTH * (cos(b) + Math.log(Math.tan(b / 2))) + RISE * a - 0.08, RADIUS * sin(a) * sin(b)];
	}, (u) => u);
}

/** Past executives: an ammonite, where every turn grows out of the one before it, larger by the same factor */
function shell(count: number): Dots {
	const TURNS = 4.6;
	const GROWTH = 1.82; // each turn is so many times the last, so that they touch
	return surface(count, (u, v) => {
		const [a, b] = [u * TAU * TURNS, v * TAU]; // along the shell, and round its tube
		const size = 0.72 * GROWTH ** (a / TAU - TURNS);
		const radius = size * (1 + 0.3 * cos(b));
		return [radius * cos(a + 0.5) - 0.1, radius * sin(a + 0.5) + 0.06, size * 0.36 * sin(b)];
	}, (u) => u);
}

/** Contests: a ball that swells into petals */
const bloom = (count: number) =>
	surface(count, (u, v) => {
		const [a, b] = [Math.acos(clamp(1 - 2 * u, -1, 1)), v * TAU]; // evenly over the ball: from pole to pole, and round
		const radius = 0.56 + 0.4 * abs(sin(3 * a) * cos(3 * b)) ** 1.2;
		return [radius * sin(a) * cos(b), radius * cos(a), radius * sin(a) * sin(b)];
	}, (u, v) => v);

// The measures of the figures were chosen by eye, so that each fills its picture: a ball of radius 1 round the middle.

/** How a figure is made, how far it leans towards the viewer, and how fast it turns; one with a front only sways about it. */
export interface Figure { make: (count: number) => Dots; tilt: number; spin: number; front?: number; /** how much of the dots it needs; fewer dots are drawn stronger */ share?: number }
export const figures = {
	attractor: { make: attractor, tilt: 0.3, spin: 0.14 },
	sorting: { make: sorting, tilt: 0.34, spin: 0, front: -0.28, share: 0.7 },
	infinity: { make: infinity, tilt: 0.12, spin: 0, front: -0.1, share: 0.8 },
	pile: { make: pile, tilt: 0.42, spin: 0.14 },
	trophy: { make: trophy, tilt: 0.24, spin: 0, front: 0.08, share: 0.9 },
	ripple: { make: ripple, tilt: 0.72, spin: 0.05 },
	helicoid: { make: helicoid, tilt: 0.42, spin: 0.24 },
	mobius: { make: mobius, tilt: 0.55, spin: 0.2 },
	gyroid: { make: gyroid, tilt: 0.35, spin: 0.13 },
	rings: { make: rings, tilt: 0.4, spin: 0.2 },
	dini: { make: dini, tilt: 0.35, spin: 0.16 },
	shell: { make: shell, tilt: 0.16, spin: 0, front: -0.42, share: 0.9 },
	bloom: { make: bloom, tilt: 0.4, spin: 0.15 }
} satisfies Record<string, Figure>;
export type FigureName = keyof typeof figures;

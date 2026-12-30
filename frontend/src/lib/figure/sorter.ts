// What moves inside a figure, worked out for every frame: columns that are being sorted.

import { catchUp, easeInOut } from '$lib/maths';

export const COLUMNS = 9;
export const columnHeight = (i: number) => 0.24 + i * 0.158;
const COLUMN_SPACING = 0.25;
/** Where a place in the row lies, from left to right. */
const placeX = (place: number) => (place - (COLUMNS - 1) / 2) * COLUMN_SPACING;

// How long each part takes, in seconds
const LOOK_SECONDS = 0.45;
const SWAP_SECONDS = 0.8;
const SORTED_SECONDS = 3.2;
const MIX_SECONDS = 1.3;
// Once sorted, the columns light up one after the other
const WAVE_START = 0.25;
const WAVE_LENGTH = 0.35;
const WAVE_DELAY = 0.09;
// How far the columns step out of the row to pass one another
const SWAP_DEPTH = 0.34;
const MIX_DEPTH = 0.42;

/** Sorts the columns by selection: the lowest one left is found and changes places; then they are mixed again. */
export class Sorter {
	/** for every column: place, depth, how much it stands out */
	readonly values = new Float32Array(COLUMNS * 4);
	#order = [5, 2, 7, 0, 8, 3, 6, 1, 4]; // which column stands in each place
	#startX: number[] = [];
	#pair: number[] = [];
	#sortedCount = 0;
	#phase: 'look' | 'swap' | 'sorted' | 'mix' = 'look';
	#phaseTime = 0;

	constructor() {
		this.#order.forEach((column, place) => (this.values[column * 4] = placeX(place)));
		this.#nextPair();
	}
	/** The next two that have to change places. */
	#nextPair() {
		while (this.#sortedCount < COLUMNS && this.#order[this.#sortedCount] === this.#sortedCount) this.#sortedCount++;
		this.#phaseTime = 0;
		if (this.#sortedCount === COLUMNS) return void (this.#phase = 'sorted');
		this.#phase = 'look';
		this.#pair = [this.#order[this.#sortedCount], this.#sortedCount]; // the one that stands there, the one that belongs there
	}
	#startMoving(phase: 'swap' | 'mix') {
		this.#startX = Array.from({ length: COLUMNS }, (_, i) => this.values[i * 4]);
		[this.#phase, this.#phaseTime] = [phase, 0];
	}
	step(dt: number) {
		const values = this.values;
		this.#phaseTime += dt;
		const time = this.#phaseTime;
		const highlight = (i: number, goal: number) => (values[i * 4 + 2] += (goal - values[i * 4 + 2]) * catchUp(dt, 9));
		/** moves columns to where the order wants them, some round the front and some round the back */
		const moveColumns = (progress: number, depth: number) => {
			const eased = easeInOut(Math.min(1, progress));
			this.#order.forEach((i, place) => {
				const distance = placeX(place) - this.#startX[i];
				values[i * 4] = this.#startX[i] + distance * eased;
				values[i * 4 + 1] = Math.abs(distance) < 1e-4 ? 0 : (distance > 0 ? -1 : 1) * depth * Math.sin(Math.PI * eased);
			});
		};
		for (let i = 0; i < COLUMNS; i++) {
			const waveStart = WAVE_START + i * WAVE_DELAY;
			const inWave = this.#phase === 'sorted' && time > waveStart && time < waveStart + WAVE_LENGTH;
			const inPair = (this.#phase === 'look' || this.#phase === 'swap') && this.#pair.includes(i);
			highlight(i, inWave || inPair ? 1 : 0);
		}
		if (this.#phase === 'look' && time > LOOK_SECONDS) {
			const [standing, belonging] = this.#pair;
			const from = this.#order.indexOf(belonging);
			[this.#order[this.#sortedCount], this.#order[from]] = [belonging, standing];
			this.#startMoving('swap');
		} else if (this.#phase === 'swap') {
			moveColumns(time / SWAP_SECONDS, SWAP_DEPTH);
			if (time > SWAP_SECONDS) this.#nextPair();
		} else if (this.#phase === 'sorted' && time > SORTED_SECONDS) {
			for (let i = COLUMNS - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[this.#order[i], this.#order[j]] = [this.#order[j], this.#order[i]];
			}
			this.#startMoving('mix');
		} else if (this.#phase === 'mix') {
			moveColumns(time / MIX_SECONDS, MIX_DEPTH);
			if (time > MIX_SECONDS) {
				this.#sortedCount = 0;
				this.#nextPair();
			}
		}
	}
}

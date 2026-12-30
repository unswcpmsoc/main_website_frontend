// What moves inside a figure, worked out for every frame: columns that are being sorted.

const { sin, PI, min } = Math;
const smooth = (t: number) => t * t * (3 - 2 * t);

export const COLUMNS = 9;
export const columnHeight = (i: number) => 0.24 + i * 0.158;
const slot = (s: number) => (s - (COLUMNS - 1) / 2) * 0.25;

/** Sorts the columns by selection: the lowest one left is found and changes places; then they are mixed again. */
export class Sorter {
	/** for every column: place, depth, how much it stands out */
	readonly values = new Float32Array(COLUMNS * 4);
	#order = [5, 2, 7, 0, 8, 3, 6, 1, 4]; // which column stands in each place
	#from: number[] = [];
	#pair: number[] = [];
	#done = 0;
	#phase: 'look' | 'swap' | 'sorted' | 'mix' = 'look';
	#t = 0;

	constructor() {
		this.#order.forEach((column, s) => (this.values[column * 4] = slot(s)));
		this.#next();
	}
	/** The next two that have to change places. */
	#next() {
		while (this.#done < COLUMNS && this.#order[this.#done] === this.#done) this.#done++;
		this.#t = 0;
		if (this.#done === COLUMNS) return void (this.#phase = 'sorted');
		this.#phase = 'look';
		this.#pair = [this.#order[this.#done], this.#done]; // the one that stands there, the one that belongs there
	}
	#start(phase: 'swap' | 'mix') {
		this.#from = Array.from({ length: COLUMNS }, (_, i) => this.values[i * 4]);
		[this.#phase, this.#t] = [phase, 0];
	}
	step(dt: number) {
		const v = this.values;
		this.#t += dt;
		const t = this.#t;
		const heat = (i: number, goal: number) => (v[i * 4 + 2] += (goal - v[i * 4 + 2]) * (1 - Math.exp(-dt * 9)));
		/** moves columns to where the order wants them, some round the front and some round the back */
		const go = (part: number, deep: number) => {
			const k = smooth(min(1, part));
			this.#order.forEach((i, s) => {
				const way = slot(s) - this.#from[i];
				v[i * 4] = this.#from[i] + way * k;
				v[i * 4 + 1] = Math.abs(way) < 1e-4 ? 0 : (way > 0 ? -1 : 1) * deep * sin(PI * k);
			});
		};
		for (let i = 0; i < COLUMNS; i++) {
			const wave = this.#phase === 'sorted' && t > 0.25 + i * 0.09 && t < 0.6 + i * 0.09;
			heat(i, wave || ((this.#phase === 'look' || this.#phase === 'swap') && this.#pair.includes(i)) ? 1 : 0);
		}
		if (this.#phase === 'look' && t > 0.45) {
			const [here, low] = this.#pair;
			const from = this.#order.indexOf(low);
			[this.#order[this.#done], this.#order[from]] = [low, here];
			this.#start('swap');
		} else if (this.#phase === 'swap') {
			go(t / 0.8, 0.34);
			if (t > 0.8) this.#next();
		} else if (this.#phase === 'sorted' && t > 3.2) {
			for (let i = COLUMNS - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[this.#order[i], this.#order[j]] = [this.#order[j], this.#order[i]];
			}
			this.#start('mix');
		} else if (this.#phase === 'mix') {
			go(t / 1.3, 0.42);
			if (t > 1.3) {
				this.#done = 0;
				this.#next();
			}
		}
	}
}

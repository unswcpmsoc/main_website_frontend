import type { Draw } from './stage';

// The two climbs of "Get Started", drawn over the evening mountains.

let grain: HTMLCanvasElement | null = null;
function specks() {
	if (grain) return grain;
	grain = document.createElement('canvas');
	grain.width = grain.height = 256;
	const c = grain.getContext('2d')!;
	const im = c.createImageData(256, 256);
	for (let i = 0; i < 65536; i++) {
		const v = Math.random();
		im.data.set(v > 0.5 ? [255, 190, 210, (v - 0.5) * 70] : [8, 4, 24, (0.5 - v) * 130], i * 4);
	}
	c.putImageData(im, 0, 0);
	return grain;
}

/** Stirs the specks into whatever has been drawn so far, and only there. */
function stir(c: CanvasRenderingContext2D, w: number, h: number, dx = 0, dy = 0) {
	c.save();
	c.globalCompositeOperation = 'source-atop';
	c.translate(dx, dy);
	c.fillStyle = c.createPattern(specks(), 'repeat')!;
	c.fillRect(-dx, -dy, w, h);
	c.restore();
}

interface Node {
	x: number;
	y: number;
	near: { to: number; far: number }[];
}

/** A mountain that is a network. Dijkstra's search floods it from the foot until it meets the
 *  summit, then the shortest way up lights. Then it starts again from another foot. */
export function network(canvas: HTMLCanvasElement): () => Draw | null {
	return () => {
		const c = canvas.getContext('2d');
		if (!c) return null;
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		const nodes: Node[] = [];
		const rows = 9;
		const ids: number[][] = [];
		for (let r = 0; r < rows; r++) {
			const f = r / (rows - 1);
			const many = rows + 3 - r;
			const half = 0.5 * (0.7 * Math.pow(1 - f, 1.25) + 0.3 * (1 - f)) + (r === rows - 1 ? 0 : 0.01 * (1 + Math.sin(r * 2.3)));
			ids[r] = [];
			const count = r === rows - 1 ? 1 : many;
			for (let i = 0; i < count; i++) {
				const u = count === 1 ? 0.5 : i / (count - 1);
				ids[r].push(nodes.length);
				nodes.push({
					x: 0.5 + (u - 0.5) * 2 * half * 0.96 + (count > 1 ? (rnd() - 0.5) * 0.05 * (1 - 0.5 * f) : 0),
					y: f * 0.94 + (r > 0 && r < rows - 1 ? (rnd() - 0.5) * 0.07 : 0),
					near: []
				});
			}
		}
		const faces: number[][] = [];
		const join = (a: number, b: number) => {
			if (nodes[a].near.some((e) => e.to === b)) return;
			const far = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
			nodes[a].near.push({ to: b, far });
			nodes[b].near.push({ to: a, far });
		};
		const face = (a: number, b: number, d: number) => {
			faces.push([a, b, d]);
			join(a, b);
			join(b, d);
			join(a, d);
		};
		for (let r = 0; r < rows - 1; r++) {
			const lower = ids[r];
			const upper = ids[r + 1];
			let i = 0;
			let j = 0;
			while (i < lower.length - 1 || j < upper.length - 1) {
				const goLow =
					j >= upper.length - 1 ||
					(i < lower.length - 1 && i / (lower.length - 1) <= j / (upper.length - 1));
				if (goLow) face(lower[i], lower[++i], upper[j]);
				else face(upper[j], upper[++j], lower[i]);
			}
		}
		const summit = nodes.length - 1;

		function search(from: number, turn: number) {
			// each round the ways take different times, so the best way up differs
			const cost = (a: number, b: number, far: number) =>
				far * (0.55 + 1.5 * Math.abs(Math.sin((a + b) * 12.9898 + a * b * 0.37 + turn * 4.7)));
			const best = nodes.map(() => Infinity);
			const via = nodes.map(() => -1);
			const done = new Set<number>();
			best[from] = 0;
			while (done.size < nodes.length) {
				let at = -1;
				best.forEach((b, i) => {
					if (!done.has(i) && b < Infinity && (at < 0 || b < best[at])) at = i;
				});
				done.add(at);
				for (const e of nodes[at].near) {
					const b = best[at] + cost(Math.min(at, e.to), Math.max(at, e.to), e.far);
					if (b < best[e.to]) {
						best[e.to] = b;
						via[e.to] = at;
					}
				}
			}
			const way = [summit];
			while (way[0] !== from) way.unshift(via[way[0]]);
			return { best, via, way };
		}

		const foot = ids[0];
		const starts = [foot[1], foot[foot.length - 2], foot[4], foot[foot.length - 4]];
		let round = -1;
		let found = search(starts[0], 0);
		const LAST = 9;

		return ({ t, w, h, px }) => {
			const now = Math.floor(t / LAST);
			if (now !== round) {
				round = now;
				found = search(starts[now % starts.length], now);
			}
			const s = t % LAST;
			const { best, via, way } = found;
			const reach = Math.min(1, s / 4.2) * best[summit]; // how far the search has come
			const lead = Math.max(0, Math.min(1, (s - 4.3) / 1.5)) * (way.length - 1);
			const fade = Math.min(1, (LAST - s) / 0.8);
			const X = (n: Node) => (0.03 + n.x * 0.94) * w;
			const Y = (n: Node) => h * (0.99 - n.y * 0.86);
			c.clearRect(0, 0, w, h);
			c.lineJoin = c.lineCap = 'round';

			for (const [a, b, d] of faces) {
				const [p, q, r] = [nodes[a], nodes[b], nodes[d]];
				const lean = ((p.x + q.x + r.x) / 3 - 0.5) * 1.4 + Math.sin(a * 7.3 + d * 3.1) * 0.22;
				const l = Math.max(0, Math.min(1, 0.32 + lean));
				c.beginPath();
				c.moveTo(X(p), Y(p));
				c.lineTo(X(q), Y(q));
				c.lineTo(X(r), Y(r));
				c.closePath();
				c.fillStyle = `rgb(${22 + 84 * l},${15 + 34 * l},${50 + 62 * l})`;
				c.fill();
				c.strokeStyle = c.fillStyle;
				c.lineWidth = px;
				c.stroke();
			}
			stir(c, w, h);

			const line = (a: number, b: number, part: number, colour: string, wide: number) => {
				const [p, q] = [nodes[a], nodes[b]];
				c.beginPath();
				c.moveTo(X(p), Y(p));
				c.lineTo(X(p) + (X(q) - X(p)) * part, Y(p) + (Y(q) - Y(p)) * part);
				c.strokeStyle = colour;
				c.lineWidth = wide * px;
				c.stroke();
			};
			nodes.forEach((n, i) => {
				for (const e of n.near) if (e.to > i) line(i, e.to, 1, 'rgba(170,160,255,.30)', 0.9);
			});
			nodes.forEach((n, i) => {
				const from = via[i];
				if (from < 0 || reach <= best[from]) return;
				line(from, i, Math.min(1, (reach - best[from]) / (best[i] - best[from])), `rgba(150,190,255,${0.85 * fade})`, 1.7);
			});
			c.globalCompositeOperation = 'lighter';
			for (let i = 0; i < way.length - 1; i++) {
				const part = Math.min(1, lead - i);
				if (part <= 0) break;
				line(way[i], way[i + 1], part, `rgba(255,110,90,${0.2 * fade})`, 13);
				line(way[i], way[i + 1], part, `rgba(255,130,96,${0.4 * fade})`, 6.5);
				line(way[i], way[i + 1], part, `rgba(255,232,196,${fade})`, 2.6);
			}
			nodes.forEach((n, i) => {
				const met = reach >= best[i] ? fade : 0;
				const step = way.indexOf(i);
				const on = step >= 0 && lead >= step && lead > 0 ? fade : 0;
				const R = (2.6 + 1.2 * met + 2 * on + (i === summit ? 1.6 : 0)) * px;
				const glow = c.createRadialGradient(X(n), Y(n), 0, X(n), Y(n), R * 4.5);
				const tint = on ? '255,130,96' : '120,150,255';
				glow.addColorStop(0, `rgba(${tint},${0.16 + 0.34 * met + 0.3 * on})`);
				glow.addColorStop(1, `rgba(${tint},0)`);
				c.fillStyle = glow;
				c.fillRect(X(n) - R * 5, Y(n) - R * 5, R * 10, R * 10);
				c.fillStyle = on ? '#fff1da' : `rgba(${168 + 70 * met},${176 + 60 * met},255,1)`;
				c.beginPath();
				c.arc(X(n), Y(n), R * 0.72, 0, 7);
				c.fill();
			});
			c.globalCompositeOperation = 'source-over';
		};
	};
}

const isPrime = (n: number) => {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
};
const primes: number[] = [];
for (let n = 2; primes.length < 220; n++) if (isPrime(n)) primes.push(n);

/** The staircase of the primes: level ground along the numbers, one step up at every prime.
 *  A ball climbs it for ever, the view goes along. */
export function staircase(canvas: HTMLCanvasElement): () => Draw | null {
	return () => {
		const c = canvas.getContext('2d');
		if (!c) return null;
		const HOP = 0.62;
		const REST = 0.5;
		// when the ball leaves each step: it rolls along the level, then hops
		const leave: number[] = [];
		primes.forEach((p, i) => {
			const next = primes[i + 1] ?? p + 2;
			leave.push((leave[i - 1] ?? 0) + (i ? HOP : 0) + REST + (next - p) * 0.16);
		});
		const whole = leave[150];

		return ({ t, w, h, px }) => {
			const T = t % whole;
			let i = leave.findIndex((l) => T < l + HOP);
			if (i < 0) i = 0;
			const began = i ? leave[i - 1] + HOP : 0;
			const p = primes[i];
			const q = primes[i + 1];
			const unit = Math.max(w / 21, 17 * px);
			const rise = Math.min(h * 0.082, unit * 1.5);
			let x: number;
			let y = i + 1;
			let hop = 0;
			if (T < leave[i]) {
				const f = Math.min(1, Math.max(0, (T - began) / (leave[i] - began)));
				x = p + 0.5 + (q - p - 1) * f * f * (3 - 2 * f);
			} else {
				hop = (T - leave[i]) / HOP;
				x = q - 0.5 + hop;
				y += hop + 1.15 * 4 * hop * (1 - hop) * 0.55;
			}
			// the camera follows smoothly along the trend of the stairs, not along each hop
			const camX = p + (q - p) * Math.min(1, Math.max(0, (T - began) / (leave[i] + HOP - began)));
			const camY = i + 1 + Math.min(1, Math.max(0, (T - began) / (leave[i] + HOP - began)));
			const X = (n: number) => w * 0.5 + (n - camX) * unit;
			const Y = (n: number) => h * 0.56 - (n - camY) * rise;

			c.clearRect(0, 0, w, h);
			for (let k = Math.max(0, i - 16); k < i + 16; k++) {
				const left = X(primes[k]);
				const right = X(primes[k + 1]);
				if (right < -unit || left > w + unit) continue;
				const top = Y(k + 1);
				const lit_ = c.createLinearGradient(0, top, 0, top + h * 0.6);
				lit_.addColorStop(0, '#4a2358');
				lit_.addColorStop(0.16, '#2a1642');
				lit_.addColorStop(1, '#120b24');
				c.fillStyle = lit_;
				c.fillRect(left, top, right - left + 1, h - top + 2);
				const riser = c.createLinearGradient(left, 0, left + unit * 0.55, 0);
				riser.addColorStop(0, 'rgba(8,4,20,.55)');
				riser.addColorStop(1, 'rgba(8,4,20,0)');
				c.fillStyle = riser;
				c.fillRect(left, top, unit * 0.55, h - top);
			}
			stir(c, w, h, (-camX * unit) % 256, (camY * rise) % 256);

			c.textAlign = 'left';
			for (let k = Math.max(0, i - 16); k < i + 16; k++) {
				const left = X(primes[k]);
				const right = X(primes[k + 1]);
				if (right < -unit || left > w + unit) continue;
				const top = Y(k + 1);
				const here = k === i || (k === i + 1 && hop > 0.9);
				c.fillStyle = here ? '#ffe9cf' : k <= i ? '#ff9c86' : '#c47bb0';
				c.fillRect(left, top - px, right - left, 2.2 * px);
				c.font = `${here ? 700 : 400} ${Math.round(Math.max(12, unit / px / 2.3) * px)}px "Space Mono", monospace`;
				c.fillStyle = here ? '#ffe9cf' : 'rgba(240,190,220,.75)';
				c.fillText(String(primes[k]), left + 7 * px, top + rise * 0.62);
			}
			const R = unit * 0.36;
			const squash = hop > 0 && hop < 1 ? 1 + 0.12 * Math.sin(hop * Math.PI) : 1;
			const bx = X(x);
			const by = Y(y) - R * squash - px;
			c.fillStyle = 'rgba(6,3,16,.45)';
			c.beginPath();
			const ground = Y(hop > 0.5 ? i + 2 : i + 1);
			c.ellipse(bx, ground, R * 0.9, R * 0.16, 0, 0, 7);
			c.fill();
			const ball = c.createRadialGradient(bx + R * 0.35, by - R * 0.4, R * 0.1, bx, by, R * 1.05);
			ball.addColorStop(0, '#fff0d8');
			ball.addColorStop(0.4, '#ff8d74');
			ball.addColorStop(1, '#a72f76');
			c.fillStyle = ball;
			c.beginPath();
			c.ellipse(bx, by, R / squash, R * squash, 0, 0, 7);
			c.fill();
		};
	};
}

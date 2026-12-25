// Runs one picture on one canvas: sizes it, draws it only while it can be seen, slows down
// gracefully on weak graphics chips, and stands still when motion is switched off.

export interface Frame {
	/** seconds the picture has been running */
	t: number;
	/** seconds since the last frame */
	dt: number;
	/** size of the drawing buffer in device pixels */
	w: number;
	h: number;
	/** device pixels per CSS pixel */
	px: number;
	/** pointer inside the canvas, -1..1, eased; `inside` goes 0..1 as it enters */
	pointer: { x: number; y: number; inside: number };
}

export type Draw = (frame: Frame) => void;

interface Options {
	/** the element the pointer is read from (defaults to the canvas) */
	area?: HTMLElement;
	/** the moment that is shown when nothing may move */
	still?: number;
	/** sharpest resolution, in device pixels per CSS pixel */
	sharp?: number;
	moving: () => boolean;
}

export function run(canvas: HTMLCanvasElement, make: () => Draw | null, options: Options) {
	const area = options.area ?? canvas;
	const pointer = { x: 0, y: 0, inside: 0 };
	const goal = { x: 0, y: 0, inside: 0 };
	let draw = make();
	let scale = Math.min(window.devicePixelRatio || 1, options.sharp ?? 1.5);
	let seen = false;
	let request = 0;
	let last = 0;
	let t = options.still ?? 6;
	let slow = 0;
	let counted = 0;

	if (!draw) {
		canvas.style.visibility = 'hidden'; // the colours behind the canvas stay
		return { destroy() {}, refresh() {} };
	}

	function size() {
		const box = canvas.getBoundingClientRect();
		const w = Math.max(2, Math.round(box.width * scale));
		const h = Math.max(2, Math.round(box.height * scale));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
	}

	function paint(dt: number) {
		size();
		draw?.({ t, dt, w: canvas.width, h: canvas.height, px: scale, pointer });
	}

	function loop(now: number) {
		request = 0;
		if (!seen || document.hidden || !options.moving()) return;
		const gap = last ? (now - last) / 1000 : 1 / 60;
		last = now;
		const dt = Math.min(gap, 0.05);
		t += dt;
		const k = 1 - Math.exp(-dt * 5);
		pointer.x += (goal.x - pointer.x) * k;
		pointer.y += (goal.y - pointer.y) * k;
		pointer.inside += (goal.inside - pointer.inside) * k;
		paint(dt);

		// a second of frames under 40 a second: draw fewer dots from now on
		if (gap < 0.2) {
			counted++;
			if (gap > 0.025) slow++;
		}
		if (counted >= 60) {
			if (slow > 40 && scale > 0.6) scale = Math.max(0.6, scale * 0.78);
			counted = slow = 0;
		}
		request = requestAnimationFrame(loop);
	}

	function refresh() {
		cancelAnimationFrame(request);
		request = 0;
		last = 0;
		if (!seen || document.hidden) return;
		if (options.moving()) request = requestAnimationFrame(loop);
		else paint(0);
	}

	const move = (e: PointerEvent) => {
		if (e.pointerType === 'touch' && e.type === 'pointermove') return;
		const box = canvas.getBoundingClientRect();
		goal.x = ((e.clientX - box.left) / box.width) * 2 - 1;
		goal.y = 1 - ((e.clientY - box.top) / box.height) * 2;
		if (goal.inside === 0 && pointer.inside < 0.05) {
			pointer.x = goal.x;
			pointer.y = goal.y;
		}
		goal.inside = 1;
	};
	const leave = () => (goal.inside = 0);
	const lost = (e: Event) => {
		e.preventDefault();
		draw = null;
	};
	const restored = () => {
		draw = make();
		refresh();
	};

	const watcher = new IntersectionObserver(
		([entry]) => {
			seen = entry.isIntersecting;
			refresh();
		},
		{ rootMargin: '80px' }
	);
	const sizer = new ResizeObserver(() => {
		if (seen && !options.moving()) paint(0);
	});
	watcher.observe(canvas);
	sizer.observe(canvas);
	area.addEventListener('pointermove', move);
	area.addEventListener('pointerleave', leave);
	canvas.addEventListener('webglcontextlost', lost);
	canvas.addEventListener('webglcontextrestored', restored);
	document.addEventListener('visibilitychange', refresh);

	return {
		refresh,
		destroy() {
			cancelAnimationFrame(request);
			watcher.disconnect();
			sizer.disconnect();
			area.removeEventListener('pointermove', move);
			area.removeEventListener('pointerleave', leave);
			canvas.removeEventListener('webglcontextlost', lost);
			canvas.removeEventListener('webglcontextrestored', restored);
			document.removeEventListener('visibilitychange', refresh);
			canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}

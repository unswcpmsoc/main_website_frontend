// Whoever goes back to a page finds it as they left it: at the same height, with the same parts opened.
export interface Place {
	y: number;
	open: number[]; // which of the parts that fold are open
}

const folds = () => [...document.querySelectorAll<HTMLDetailsElement>('#content details')];

export const here = (): Place => ({
	y: scrollY,
	open: folds().flatMap((fold, i) => (fold.open ? [i] : []))
});

const TOUCHES = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
let stop = () => {};

/** Goes to a place, and holds it while late content still changes the page's height, or until the reader moves. */
export function goTo({ y, open }: Place) {
	leave();
	const closed = new Set(open);
	const hold = () => {
		const all = folds();
		for (const i of closed) {
			if (!all[i]) continue;
			all[i].open = true;
			closed.delete(i);
		}
		scrollTo({ top: y, behavior: 'instant' });
	};
	const size = new ResizeObserver(hold);
	const timer = setTimeout(() => leave(), 4000);
	stop = () => {
		size.disconnect();
		clearTimeout(timer);
		for (const touch of TOUCHES) removeEventListener(touch, leave);
	};
	for (const touch of TOUCHES) addEventListener(touch, leave, { passive: true });
	hold();
	size.observe(document.body);
}

export function leave() {
	stop();
	stop = () => {};
}

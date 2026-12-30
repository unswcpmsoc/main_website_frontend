// Whoever goes back to a page finds it as they left it: at the same height, with the same parts opened.
export interface Place {
	y: number;
	openFolds: number[]; // which of the parts that fold are open
}

const allFolds = () => [...document.querySelectorAll<HTMLDetailsElement>('#content details')];

export const currentPlace = (): Place => ({
	y: scrollY,
	openFolds: allFolds().flatMap((fold, i) => (fold.open ? [i] : []))
});

const READER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
const HOLD_MS = 4000;
let stopHolding = () => {};

/** Goes to a place, and holds it while late content still changes the page's height, or until the reader moves. */
export function returnTo({ y, openFolds }: Place) {
	letGo();
	const stillClosed = new Set(openFolds);
	const hold = () => {
		const folds = allFolds();
		for (const i of stillClosed) {
			if (!folds[i]) continue;
			folds[i].open = true;
			stillClosed.delete(i);
		}
		scrollTo({ top: y, behavior: 'instant' });
	};
	const resizes = new ResizeObserver(hold);
	const timer = setTimeout(() => letGo(), HOLD_MS);
	stopHolding = () => {
		resizes.disconnect();
		clearTimeout(timer);
		for (const event of READER_EVENTS) removeEventListener(event, letGo);
	};
	for (const event of READER_EVENTS) addEventListener(event, letGo, { passive: true });
	hold();
	resizes.observe(document.body);
}

/** Ends the holding: from now on the reader scrolls. */
export function letGo() {
	stopHolding();
	stopHolding = () => {};
}

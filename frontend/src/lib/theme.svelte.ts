import { browser } from '$app/env';

// Light or dark. The first choice comes from the system; app.html sets it before anything is
// painted, so the page never flashes. The button in the header changes and remembers it.
const STORAGE_KEY = 'cpmsoc-theme';
type ThemeName = 'light' | 'dark';

const SPREAD_MS = 620;

class Theme {
	name = $state<ThemeName>('light');
	#transition: ViewTransition | null = null;

	constructor() {
		if (!browser) return;
		this.name = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
		matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
			if (!this.#saved()) this.#set(e.matches ? 'dark' : 'light');
		});
	}

	#saved() {
		try {
			return localStorage.getItem(STORAGE_KEY);
		} catch {
			return null;
		}
	}

	#set(name: ThemeName) {
		this.name = name;
		document.documentElement.dataset.theme = name;
	}

	/** The new theme spreads from the given place of the window. */
	toggle([x, y]: number[] = [innerWidth / 2, 0]) {
		const next = this.name === 'dark' ? 'light' : 'dark';
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// not remembered, still switched
		}
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!document.startViewTransition || reducedMotion) return this.#set(next);
		const root = document.documentElement;
		root.dataset.turning = '';
		const transition = (this.#transition = document.startViewTransition(() => this.#set(next)));
		const farthestCorner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
		transition.ready
			.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${farthestCorner}px at ${x}px ${y}px)`] }, { duration: SPREAD_MS, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }))
			.catch(() => {}); // the change was skipped, the theme is set all the same
		transition.finished.finally(() => {
			if (this.#transition === transition) delete root.dataset.turning; // else a newer turn is under way
		});
	}
}

export const theme = new Theme();

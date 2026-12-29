import { browser } from '$app/environment';

// Light or dark. The first choice comes from the system; app.html sets it before anything is
// painted, so the page never flashes. The button in the header changes and remembers it.
const KEY = 'cpmsoc-theme';
type Name = 'light' | 'dark';

class Theme {
	name = $state<Name>('light');
	#change: ViewTransition | null = null;

	constructor() {
		if (!browser) return;
		this.name = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
		matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
			if (!this.#saved()) this.#set(e.matches ? 'dark' : 'light');
		});
	}

	#saved() {
		try {
			return localStorage.getItem(KEY);
		} catch {
			return null;
		}
	}

	#set(name: Name) {
		this.name = name;
		document.documentElement.dataset.theme = name;
	}

	/** The new theme spreads from the given place of the window. */
	toggle([x, y]: number[] = [innerWidth / 2, 0]) {
		const next = this.name === 'dark' ? 'light' : 'dark';
		try {
			localStorage.setItem(KEY, next);
		} catch {
			// not remembered, still switched
		}
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!document.startViewTransition || calm) return this.#set(next);
		const root = document.documentElement;
		root.dataset.turning = '';
		const change = (this.#change = document.startViewTransition(() => this.#set(next)));
		const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
		change.ready
			.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }))
			.catch(() => {}); // the change was skipped, the theme is set all the same
		change.finished.finally(() => {
			if (this.#change === change) delete root.dataset.turning; // else a newer turn is under way
		});
	}
}

export const theme = new Theme();

import { browser } from '$app/environment';
import { turn } from '$lib/turn';

// Light or dark. The first choice comes from the system; app.html sets it before anything is
// painted, so the page never flashes. The button in the header changes and remembers it.
const KEY = 'cpmsoc-theme';
type Name = 'light' | 'dark';

class Theme {
	name = $state<Name>('light');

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

	/** Night spreads from the given place of the window, or draws back into it. */
	toggle(at: [number, number] = [innerWidth / 2, 0], button?: HTMLElement) {
		const next = this.name === 'dark' ? 'light' : 'dark';
		try {
			localStorage.setItem(KEY, next);
		} catch {
			// not remembered, still switched
		}
		if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return this.#set(next);
		turn(() => this.#set(next), next === 'dark', at, button);
	}
}

export const theme = new Theme();

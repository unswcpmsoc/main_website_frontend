import { browser } from '$app/environment';

// Whether things may move. Follows the system's setting; the button in the footer overrules it.
const KEY = 'cpmsoc-motion';

class Motion {
	on = $state(true);

	constructor() {
		if (!browser) return;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(KEY);
		} catch {
			// nothing remembered
		}
		this.on = saved ? saved === 'on' : !calm.matches;
		calm.addEventListener('change', (e) => (this.on = !e.matches));
	}

	toggle() {
		this.on = !this.on;
		try {
			localStorage.setItem(KEY, this.on ? 'on' : 'off');
		} catch {
			// not remembered, still switched
		}
	}
}

export const motion = new Motion();

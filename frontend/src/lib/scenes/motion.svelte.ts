import { browser } from '$app/environment';

// One switch for every moving picture on the site. It starts from the visitor's system setting
// and can be changed with the button in the footer.
const KEY = 'cpmsoc-motion';

class Motion {
	on = $state(true);

	constructor() {
		if (!browser) return;
		const query = matchMedia('(prefers-reduced-motion: reduce)');
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(KEY);
		} catch {
			// storage unavailable: follow the system setting
		}
		this.on = saved ? saved === 'on' : !query.matches;
		query.addEventListener('change', () => (this.on = !query.matches));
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

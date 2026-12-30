import { browser } from '$app/env';

// Whether things may move. Follows the system's setting.
class Motion {
	on = $state(true);

	constructor() {
		if (!browser) return;
		const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
		this.on = !reducedMotion.matches;
		reducedMotion.addEventListener('change', (e) => (this.on = !e.matches));
	}
}

export const motion = new Motion();

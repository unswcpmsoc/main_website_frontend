import { browser } from '$app/environment';

// Whether things may move. Follows the system's setting.
class Motion {
	on = $state(true);

	constructor() {
		if (!browser) return;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		this.on = !calm.matches;
		calm.addEventListener('change', (e) => (this.on = !e.matches));
	}
}

export const motion = new Motion();

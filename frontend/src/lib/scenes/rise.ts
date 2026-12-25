import { motion } from './motion.svelte';

/** Lets an element come up when the page reaches it. `late` delays it, in seconds. */
export function rise(node: HTMLElement, late = 0) {
	node.dataset.rise = '';
	node.style.setProperty('--late', `${late}s`);
	if (!motion.on) {
		node.classList.add('risen');
		return {};
	}
	const watcher = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.add('risen');
			watcher.disconnect();
		},
		{ rootMargin: '0px 0px -8% 0px' }
	);
	watcher.observe(node);
	return { destroy: () => watcher.disconnect() };
}

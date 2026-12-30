<script lang="ts">
	import './layout.css';
	import AnnouncementBanner from '$lib/ui/AnnouncementBanner.svelte';
	import CPMSoc_Logo from '$lib/assets/CPMSoc_Logo.svg';
    import Navigation from '$lib/ui/Navigation.svelte'
    import Footer from "$lib/ui/Footer.svelte";

	import { afterNavigate, beforeNavigate, onNavigate } from '$app/navigation';
	import { currentPlace, letGo, returnTo, type Place } from '$lib/readingPlace';
	import type { Snapshot } from './$types';

	let { children } = $props();

	// Back, forward and reload return to the place on the page
	export const snapshot: Snapshot<Place> = { capture: currentPlace, restore: returnTo };

	// So does a link from a page to the list it belongs to, as from a blog post to the blog
	const places = new Map<string, Place>();
	beforeNavigate(({ from }) => {
		letGo();
		if (from) places.set(from.url.pathname, currentPlace());
	});
	afterNavigate(({ type, from, to }) => {
		if (type !== 'link' || !from || !to || to.url.hash) return;
		const target = to.url.pathname;
		const place = places.get(target);
		if (place && target !== '/' && target !== from.url.pathname && from.url.pathname.startsWith(target)) returnTo(place);
	});

	// one page dissolves into the next
	onNavigate((navigation) => {
		if (!document.startViewTransition || navigation.from?.url.pathname === navigation.to?.url.pathname) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
    <link rel="icon" href={CPMSoc_Logo} />
</svelte:head>

<a href="#content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:p-3">Skip to content</a>
<div class="flex min-h-screen flex-col">
    <AnnouncementBanner />
    <Navigation />

    <main id="content" class="flex-1 overflow-x-clip">
        {@render children()}
    </main>

    <Footer />
</div>

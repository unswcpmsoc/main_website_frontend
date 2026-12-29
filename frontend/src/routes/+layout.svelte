<script lang="ts">
	import './layout.css';
	import AnnouncementBanner from '$lib/ui/AnnouncementBanner.svelte';
	import CPMSoc_Logo from '$lib/assets/CPMSoc_Logo.svg';
    import Navigation from '$lib/ui/Navigation.svelte'
    import Footer from "$lib/ui/Footer.svelte";

	import { browser } from '$app/environment';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';

	let { children } = $props();

	// only while the look of the top bar is being chosen: /?bar=1, 2 or 3
	const look = (['pale', 'bits', 'deep'] as const)[Number((browser && new URLSearchParams(location.search).get('bar')) || 2) - 1] ?? 'bits';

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
    <title>UNSW CPMSoc</title>
    <link rel="icon" href={CPMSoc_Logo} />
</svelte:head>

<a href="#content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-face focus:p-3">Skip to content</a>
<div class="flex min-h-screen flex-col">
    {#if !page.url.pathname.startsWith('/bars')}<AnnouncementBanner {look} />{/if}
    <Navigation />

    <main id="content" class="flex-1 overflow-x-clip">
        {@render children()}
    </main>

    <Footer />
</div>

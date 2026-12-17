<script lang="ts">
	import './layout.css';
	import AnnouncementBanner from '$lib/ui/AnnouncementBanner.svelte';
	import CPMSoc_Logo from '$lib/assets/CPMSoc_Logo.svg';
    import Navbar from '$lib/ui/Navbar.svelte';
    import Footer from "$lib/ui/Footer.svelte";

	let { children } = $props();
</script>

<svelte:head>
    <title>UNSW CPMSoc</title>
    <link rel="icon" href={CPMSoc_Logo} />
</svelte:head>

<div class="min-h-screen flex flex-col">
    <header class="sticky top-0 z-100">
        <AnnouncementBanner />
        <Navbar />
    </header>

    <main class="flex-1 h-full">
        {@render children()}
    </main>

    <Footer />
</div>

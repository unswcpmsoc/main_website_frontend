<script lang="ts">
    import type { Snippet } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'

    // The title of a page, in the grainy light that falls in from the upper right.
    let { title, children }: { title: string; children?: Snippet } = $props()
    let light = $state<HTMLElement>()
</script>

<div class="head">
    <Cloth class="air" pose="air" at={() => light} glow={0.9} />
    <div bind:this={light} class="light"></div>
    <div class="wrap relative">
        <h1 class="display" class:long={title.length > 24}>{title}</h1>
        {#if children}<div class="lede mt-6">{@render children()}</div>{/if}
    </div>
</div>

<style>
    .head { position: relative; padding-block: 72px 48px; }
    h1 { max-width: 14ch; }
    .long { max-width: 18ch; font-size: clamp(2.25rem, 4.6vw, 3.75rem); }
    .head > :global(.air) { position: absolute; left: 0; top: -112px; width: 100%; height: calc(100% + 160px); mask-image: linear-gradient(transparent 40px, #000 190px, transparent); }
    :global([data-theme='dark']) .head > :global(.air) { opacity: .6; }
    .light { position: absolute; left: 62%; right: -20%; top: -120px; height: 400px; }
    @media (min-width: 900px) { .head { padding-block: 128px 80px; } }
</style>

<script lang="ts">
    import type { Snippet } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'
    import Figure from '$lib/figure/Figure.svelte'
    import type { FigureName } from '$lib/figure/figures'

    // The title of a page beside the page's own figure; pages without one have only the grainy light.
    let { title, figure, children }: { title: string; figure?: FigureName; children?: Snippet } = $props()
    let light = $state<HTMLElement>()
</script>

<div class="head" class:plain={!figure}>
    {#if !figure}
        <Cloth class="air" pose="air" at={() => light} glow={0.9} />
        <div bind:this={light} class="light"></div>
    {/if}
    <div class="wrap relative">
        <div class="words">
            <h1 class="display" class:long={title.length > 24}>{title}</h1>
            {#if children}<div class="lede mt-6">{@render children()}</div>{/if}
        </div>
        {#if figure}<Figure name={figure} glow={0.9} class="figure" />{/if}
    </div>
</div>

<style>
    .head { position: relative; padding-block: 48px; }
    h1 { max-width: 14ch; }
    .long { max-width: 18ch; font-size: clamp(2.25rem, 4.6vw, 3.75rem); }
    .head > :global(.air) { position: absolute; left: 0; top: -112px; width: 100%; height: calc(100% + 160px); mask-image: linear-gradient(transparent 40px, #000 190px, transparent); }
    :global([data-theme='dark']) .head > :global(.air) { opacity: .6; }
    .light { position: absolute; left: 62%; right: -20%; top: -120px; height: 400px; }
    .head :global(.figure) { display: block; width: 100%; height: 320px; margin-top: 24px; }
    @media (min-width: 900px) {
        .plain { padding-block: 128px 80px; }
        .head:not(.plain) { padding-block: 24px 64px; }
        .head:not(.plain) .wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: center; }
        .head :global(.figure) { height: 460px; margin: 0; }
    }
</style>

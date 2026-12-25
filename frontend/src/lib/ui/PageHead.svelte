<script lang="ts">
    import type { Snippet } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'
    import type { Pose } from '$lib/cloth/scene'

    // The title of a page. Where a page has a scene, it fills the whole width behind the title,
    // under the header, and dissolves into the page.
    let { title, scene, children }: { title: string; scene?: Pose; children?: Snippet } = $props()
    let place = $state<HTMLElement>()
</script>

<div class="head" class:scenic={scene}>
    {#if scene}
        <div class="scenery"><Cloth class="h-full w-full" stops={[{ pose: scene, at: () => place, glow: scene === 'wave' || scene === 'flock' ? 0.55 : 0.85 }]} /></div>
        <div bind:this={place} class="place {scene}"></div>
    {/if}
    <div class="wrap relative">
        <h1 class="display" class:long={title.length > 24}>{title}</h1>
        {#if children}<div class="lede mt-6">{@render children()}</div>{/if}
    </div>
</div>

<style>
    .head { position: relative; padding-block: 72px 48px; }
    h1 { max-width: 14ch; }
    .long { max-width: 18ch; font-size: clamp(2.25rem, 4.6vw, 3.75rem); }
    .scenic { display: flex; align-items: flex-end; min-height: 420px; margin-top: -72px; padding-block: 160px 72px; }
    .scenery { position: absolute; inset: 0; mask-image: linear-gradient(transparent, #000 104px, #000 56%, transparent 98%); }
    .place { position: absolute; }
    .cloth, .saddle { left: 34%; right: -14%; top: 10%; bottom: 14%; }
    .hills { left: 26%; right: -8%; top: 6%; bottom: 26%; }
    .wave { left: 0; right: 0; top: 34%; bottom: 14%; }
    .flock { left: 8%; right: 0; top: 12%; bottom: 0; }
    @media (min-width: 900px) { .scenic { min-height: 520px; } .head:not(.scenic) { padding-block: 112px 72px; } }
    @media (max-width: 899px) {
        .scenic { min-height: 460px; padding-bottom: 40px; }
        .cloth, .saddle, .hills { left: 6%; right: -22%; top: 8%; bottom: 34%; }
        .wave { top: 22%; bottom: 50%; }
        .flock { bottom: 40%; }
    }
</style>

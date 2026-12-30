<script lang="ts">
    import { onMount } from 'svelte';
    import { slide } from 'svelte/transition';
    import X from 'phosphor-svelte/lib/X';
    import { announcement } from '$lib/announcement';
    import { motion } from '$lib/motion.svelte';
    import Silk from './Silk.svelte';

    // Closing it is not remembered: it is back on every load of the page.
    let dismissed = $state(false);
    let bar = $state<HTMLElement>();
    let link = $state<HTMLElement>();
    let wordsEnd = $state(0); // where the words end, in pixels

    onMount(() => {
        if (!bar || !link) return;
        const [strip, words] = [bar, link];
        const resizes = new ResizeObserver(() => (wordsEnd = words.getBoundingClientRect().right - strip.getBoundingClientRect().left));
        resizes.observe(strip);
        resizes.observe(words);
        return () => resizes.disconnect();
    });
</script>

{#if announcement && !dismissed}
    <div bind:this={bar} class="relative z-30 overflow-hidden" out:slide={{ duration: motion.on ? 320 : 0 }}>
        {#if wordsEnd}<Silk {wordsEnd} />{/if}
        <div class="wrap relative flex min-h-11 items-center justify-between gap-4 text-sm text-ink-2">
            <a bind:this={link} href={announcement.href} class="message py-2.5">
                {announcement.message}
                <span class="apply">{announcement.cta}</span>
            </a>
            <button type="button" onclick={() => (dismissed = true)} aria-label="Dismiss announcement" class="icon small close">
                <X size={16} />
            </button>
        </div>
    </div>
{/if}

<style>
    .apply { margin-left: 8px; padding-bottom: 2px; color: var(--accent); white-space: nowrap; background: linear-gradient(currentcolor, currentcolor) 0 100% / 100% 1px no-repeat; }
    .message:hover .apply { animation: draw .5s var(--ease); }
    @keyframes draw { from { background-size: 0 1px; } }

    .close { margin-right: -8px; color: var(--ink); }
    .close:is(:hover, :focus-visible) { background: color-mix(in srgb, var(--surface) 60%, transparent); }
    .close :global(svg) { display: block; }
    @media (prefers-reduced-motion: reduce) { .message:hover .apply { animation: none; } }
</style>

<script lang="ts">
    import { theme } from '$lib/theme.svelte'

    // The sun becomes the moon: a disc slides over it and the rays go in. The new theme spreads from here.
    const id = $props.id()
    const night = $derived(theme.name === 'dark')
    const press = (e: MouseEvent) => {
        const b = (e.currentTarget as HTMLElement).getBoundingClientRect()
        theme.toggle([b.left + b.width / 2, b.top + b.height / 2])
    }
</script>

<button type="button" onclick={press} class:night aria-label={night ? 'Use light mode' : 'Use dark mode'}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
        <mask id={id}><rect width="24" height="24" fill="#fff" stroke="none" /><circle class="bite" cx="17" cy="7.5" r="6.6" fill="#000" stroke="none" /></mask>
        <circle class="disc" cx="12" cy="12" r="8" fill="currentColor" stroke="none" mask="url(#{id})" />
        <g class="rays">{#each Array(8) as _, i (i)}<path d="M12 2.4v1.9" transform="rotate({i * 45} 12 12)" />{/each}</g>
    </svg>
</button>

<style>
    button { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    button:hover { background: var(--raised); color: var(--ink); }
    .disc, .rays, .bite { transform-origin: 12px 12px; transition: transform .5s var(--ease), opacity .3s var(--ease); }
    .disc { transform: scale(.52); }
    .bite { transform: translate(12px, -10px); }
    .night .disc { transform: scale(1); }
    .night .bite { transform: none; }
    .night .rays { transform: rotate(60deg) scale(.4); opacity: 0; }
    @media (prefers-reduced-motion: reduce) { .disc, .rays, .bite { transition: none; } }
</style>

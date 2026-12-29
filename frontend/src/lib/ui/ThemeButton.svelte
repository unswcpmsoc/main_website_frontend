<script lang="ts">
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'

    // The sun becomes the moon: a disc slides over it and the rays go in. The new theme spreads from here.
    const id = $props.id()
    const night = $derived(theme.name === 'dark')

    // a pinch of confetti on every press: dots, and dashes like the rays of the sun
    type Speck = { turn: number; far: number; size: number; long: number; wait: number; lasts: number; tone: number }
    let burst = $state.raw<{ id: number; specks: Speck[] }>({ id: 0, specks: [] })
    const COUNT = 16
    const throwSpecks = () => {
        const any = (from: number, to: number) => from + Math.random() * (to - from)
        const specks = Array.from({ length: COUNT }, (_, i) => {
            const size = any(2.5, 4.5)
            return { turn: ((i + any(-0.35, 0.35)) * 360) / COUNT, far: i % 2 ? any(26, 36) : any(18, 27), size, long: i % 3 ? size : size * 2.4, wait: any(70, 120), lasts: any(480, 720), tone: i % 3 }
        })
        burst = { id: burst.id + 1, specks }
    }

    const press = (e: MouseEvent) => {
        if (motion.on) throwSpecks()
        const b = (e.currentTarget as HTMLElement).getBoundingClientRect()
        theme.toggle([b.left + b.width / 2, b.top + b.height / 2])
    }
</script>

<button type="button" onclick={press} class:night aria-label={night ? 'Use light mode' : 'Use dark mode'}>
    <svg class:pop={burst.id > 0 && burst.id % 2 === 1} class:pop-again={burst.id > 0 && burst.id % 2 === 0} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
        <mask id={id}><rect width="24" height="24" fill="#fff" stroke="none" /><circle class="bite" cx="17" cy="7.5" r="6.6" fill="#000" stroke="none" /></mask>
        <circle class="disc" cx="12" cy="12" r="8" fill="currentColor" stroke="none" mask="url(#{id})" />
        <g class="rays">{#each Array(8) as _, i (i)}<path d="M12 2.4v1.9" transform="rotate({i * 45} 12 12)" />{/each}</g>
    </svg>
    {#key burst.id}
        {#each burst.specks as { turn, far, size, long, wait, lasts, tone }, i (i)}
            <span class="speck tone-{tone}" aria-hidden="true" style="--turn: {turn}deg; --far: {far}px; width: {long}px; height: {size}px; margin: {-size / 2}px {-long / 2}px; animation-duration: {lasts}ms; animation-delay: {wait}ms"></span>
        {/each}
    {/key}
</button>

<style>
    button { position: relative; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    button:hover { background: var(--raised); color: var(--ink); }
    .disc, .rays, .bite { transform-origin: 12px 12px; transition: transform .5s var(--ease), opacity .3s var(--ease); }
    .disc { transform: scale(.52); }
    .bite { transform: translate(12px, -10px); }
    .night .disc { transform: scale(1); }
    .night .bite { transform: none; }
    .night .rays { transform: rotate(60deg) scale(.4); opacity: 0; }
    .pop { animation: pop .52s var(--ease); }
    .pop-again { animation: pop-again .52s var(--ease); } /* the same under another name, so that it starts anew */
    @keyframes pop { 0% { transform: scale(.7); } 45% { transform: scale(1.18); } 100% { transform: none; } }
    @keyframes pop-again { 0% { transform: scale(.7); } 45% { transform: scale(1.18); } 100% { transform: none; } }
    /* the specks keep their colour and shrink away at the end of their path */
    .speck { position: absolute; left: 50%; top: 50%; border-radius: 9px; pointer-events: none; transform: rotate(var(--turn)) translateX(8px) scale(0); animation: fly linear; }
    .tone-0 { background: var(--accent); }
    .tone-1 { background: #4da9cf; }
    .tone-2 { background: color-mix(in srgb, var(--accent) 45%, var(--bg)); }
    @keyframes fly {
        0% { transform: rotate(var(--turn)) translateX(8px) scale(.4); animation-timing-function: cubic-bezier(.12, .75, .35, 1); }
        60% { transform: rotate(var(--turn)) translateX(calc(var(--far) * .94)) scale(1); animation-timing-function: ease-in; }
        100% { transform: rotate(var(--turn)) translateX(var(--far)) scale(0); }
    }
    @media (prefers-reduced-motion: reduce) { .disc, .rays, .bite { transition: none; } .pop, .pop-again, .speck { animation: none; } }
</style>

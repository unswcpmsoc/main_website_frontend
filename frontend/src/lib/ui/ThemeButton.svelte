<script lang="ts">
    import { theme } from '$lib/theme.svelte'

    // A small sky with one ball in it, shaded like those on the cloth. At night the sun draws in
    // its rays, rolls to the other side and comes to rest as a moon; by day it rolls back, and the
    // rays spring out one after another once the night is back in the button.
    const id = $props.id()
    const night = $derived(theme.name === 'dark')
    let pointed = $state(false) // pressed with a pointer: no ring round it, that is for the keyboard
    const press = (e: MouseEvent) => {
        const button = e.currentTarget as HTMLElement
        const b = button.getBoundingClientRect()
        theme.toggle([b.left + b.width / 2, b.top + b.height / 2], button)
    }
</script>

<button type="button" class:night class:pointed onclick={press} onpointerdown={() => (pointed = true)} onkeydown={() => (pointed = false)} onblur={() => (pointed = false)} aria-label={night ? 'Use light mode' : 'Use dark mode'}>
    <svg viewBox="0 0 56 30" width="56" height="30" aria-hidden="true">
        <defs>
            <radialGradient id="{id}-sun" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#9fd3ea" /><stop offset=".45" stop-color="#2f8bb4" /><stop offset="1" stop-color="#124f6c" /></radialGradient>
            <radialGradient id="{id}-moon" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="#fff" /><stop offset=".5" stop-color="#cfe8f3" /><stop offset="1" stop-color="#6fb2d0" /></radialGradient>
            <clipPath id="{id}-ball"><circle r="9" /></clipPath>
        </defs>
        <rect class="sky" x=".5" y=".5" width="55" height="29" rx="14.5" />
        <g class="stars">
            <circle style="--i: 0" cx="12" cy="10.5" r="1" /><circle style="--i: 1" cx="20.5" cy="18.5" r="1.3" /><circle style="--i: 2" cx="25.5" cy="8.5" r=".8" />
        </g>
        <g class="ball">
            {#each Array(8) as _, i (i)}<g transform="rotate({i * 45})"><path class="ray" style="--i: {i}" d="M0 -8.6v2" /></g>{/each}
            <g class="size">
                <circle r="9" fill="url(#{id}-sun)" />
                <g class="moon" clip-path="url(#{id}-ball)">
                    <circle r="9" fill="url(#{id}-moon)" />
                    <g class="marks"><circle cx="-2.6" cy="-1.6" r="2.1" /><circle cx="3.4" cy="2.4" r="1.6" /><circle cx="-1.4" cy="4.8" r="1.1" /></g>
                </g>
            </g>
        </g>
    </svg>
</button>

<style>
    button { --spring: linear(0, .32 9%, .82 19%, 1.12 28%, 1.18 34%, 1.12 42%, .97 54%, .94 61%, 1.01 76%, 1); --roll: cubic-bezier(.34, 1.3, .5, 1); display: grid; place-items: center; width: 60px; height: 40px; border-radius: 20px; cursor: pointer; }
    button:focus-visible { outline-offset: 0; border-radius: 20px; }
    button.pointed { outline: none; }
    svg { display: block; overflow: visible; transition: transform .2s var(--ease); }
    button:active svg { transform: scale(.92); }

    .sky { fill: #dcedf4; stroke: rgb(18 79 108 / .22); transition: fill .4s var(--ease), stroke .16s var(--ease); }
    .night .sky { fill: #0e2c3b; stroke: rgb(160 212 234 / .28); }
    button:hover .sky { stroke: #2079a1; }
    .night:hover .sky { stroke: #7cc4e3; }

    .ball { transform: translate(15px, 15px); transition: transform .62s var(--roll) .1s; }
    .night .ball { transform: translate(41px, 15px); transition-delay: .06s; }
    button:hover .ball { transform: translate(17px, 15px); transition: transform .3s var(--ease); }
    .night:hover .ball { transform: translate(39px, 15px); }
    :global([data-turning]) button .ball { transition: transform .62s var(--roll) .1s; }

    .size { transform: scale(.56); transition: transform .5s var(--spring) .5s; }
    .night .size { transform: scale(1); transition: transform .6s var(--spring) .1s; }
    .moon { opacity: 0; transition: opacity .3s linear .3s; }
    .night .moon { opacity: 1; transition: opacity .25s linear .1s; }
    .marks { fill: #5fa3c2; opacity: .5; transform: rotate(-200deg); transition: transform .62s var(--ease) .1s; }
    .night .marks { transform: none; transition: transform .9s var(--roll) .06s; }

    .ray { fill: none; stroke: #1a6b90; stroke-width: 1.5; stroke-linecap: round; transition: transform .5s var(--spring) calc(.62s + var(--i) * 34ms), opacity .1s linear calc(.62s + var(--i) * 34ms); }
    .night .ray { transform: translateY(5px); opacity: 0; transition: transform .16s var(--ease), opacity .12s linear .04s; }

    .stars circle { fill: #d6eef8; transform-box: fill-box; transform-origin: center; transform: scale(0); transition: transform .2s var(--ease); }
    .night .stars circle { transform: scale(1); transition: transform .5s var(--spring) calc(.42s + var(--i) * 90ms); }

    @media (prefers-reduced-motion: reduce) { svg, .sky, .ball, .size, .moon, .marks, .ray, .stars circle, .night :is(.ball, .size, .moon, .marks, .ray, .stars circle) { transition: none; } }
</style>

<script lang="ts">
    import Drawing from '$lib/scenes/Drawing.svelte'
    import Picture from '$lib/scenes/Picture.svelte'
    import { network, staircase } from '$lib/scenes/climbs'
    import { rise } from '$lib/scenes/rise'

    const guides = [
        { name: 'CP101', href: '/cp101', what: 'Competitive programming', make: network, still: 6.6, note: 'A shortest path search finds its way up.', label: 'A mountain made of a network of points. A search spreads from its foot until the shortest way to the summit lights up.' },
        { name: 'CM101', href: '/cm101', what: 'Competitive maths', make: staircase, still: 12.2, note: 'One step up for every prime number.', label: 'A ball climbs a staircase that has one step for every prime number.' }
    ]
</script>

<section id="get-started" class="relative isolate w-full scroll-mt-28 overflow-hidden bg-night text-cream">
    <Picture name="evening" class="-z-10" values={({ w, h }) => ({ uSun: w > h ? [0.5, 0.47, 1] : [0.82, 0.6, 1], uShift: 2.1, uHigh: 0.42 })} />

    <div class="mx-auto flex max-w-[1500px] flex-col items-center px-6 pt-20 text-center md:pt-24">
        <h2 class="text-6xl font-semibold tracking-[-.035em] md:text-8xl" use:rise>Get Started</h2>
        <p class="mt-6 max-w-[38rem] text-lg leading-relaxed" use:rise={0.1}>
            If you're new to all this, check out our beginner guides CP101 for competitive
            programming, and CM101 for competitive maths.
        </p>
    </div>

    <div class="grid md:mt-4 md:grid-cols-2">
        {#each guides as guide}
            <a href={guide.href} class="climb group relative block" aria-label="{guide.name}, the beginner guide to {guide.what.toLowerCase()}">
                <Drawing make={guide.make} still={guide.still} label={guide.label} class="block h-full w-full" />
                <span class="plate">
                    <span class="flex items-baseline justify-between gap-4">
                        <span class="text-4xl font-semibold tracking-tight md:text-5xl">{guide.name}</span>
                        <span class="key shrink-0 group-hover:bg-coral">Read the guide</span>
                    </span>
                    <span class="mt-2 block text-base text-cream/85">{guide.what}. {guide.note}</span>
                </span>
            </a>
        {/each}
    </div>
</section>

<style>
    .climb { height: clamp(420px, 66vh, 660px); overflow: hidden; }
    .climb :global(canvas) { mask-image: linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent); }
    .plate { position: absolute; inset: auto 0 0; padding: 7rem clamp(1.5rem, 4vw, 4rem) 2.25rem; background: linear-gradient(transparent, rgb(14 8 25 / .86) 52%); }
    @media (min-width: 768px) { .climb + .climb { margin-left: -1px; } }
</style>

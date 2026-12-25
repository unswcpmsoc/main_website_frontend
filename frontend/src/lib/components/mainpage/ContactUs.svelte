<script lang="ts">
    import Picture from '$lib/scenes/Picture.svelte'
    import { rise } from '$lib/scenes/rise'

    let w = $state(1200)
    // the ring is wide enough to hold the words on every screen
    let ring = $derived([Math.min(w * 0.46, 430), Math.min(w * 0.46, 430) * (w < 640 ? 0.98 : 0.74)])
</script>

<section bind:clientWidth={w} class="relative isolate flex h-[860px] w-full items-center justify-center overflow-hidden bg-night px-6 text-cream">
    <Picture name="hole" class="-z-10" values={() => ({ uAt: [0.5, 0.5], uRing: ring })} />
    <div class="flex max-w-[480px] flex-col items-center text-center" use:rise>
        <h2 class="text-5xl font-semibold tracking-[-.035em] md:text-7xl">Questions?</h2>
        <p class="mt-5 max-w-[19rem] leading-relaxed md:max-w-none md:text-lg">
            We're always happy to help you out in any way we can!
            Message us on Facebook or Discord, or shoot us an email!
        </p>
        <a href="/contact" class="key mt-7">Contact</a>
    </div>
</section>

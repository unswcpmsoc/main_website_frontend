<script lang="ts">
    import { onMount } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'
    import Figure from '$lib/figure/Figure.svelte'
    import { fetchUpcoming, formatWhen, type Upcoming } from '$lib/home/events'
    import Atlas from '$lib/ui/Atlas.svelte'
    import Formulas from '$lib/ui/Formulas.svelte'
    import Typed from '$lib/ui/Typed.svelte'
    import { DISCORD, FACEBOOK, INSTAGRAM } from '$lib/ui/links'

    let upcoming = $state<Upcoming | null>(null)
    let now = $state(0)
    let chosen = $state(-1)
    let lift = $state(0)
    let places: HTMLElement[] = $state([])

    onMount(() => {
        now = Date.now()
        fetchUpcoming().then((found) => (upcoming = found))
    })

    const DAY = 86_400_000
    const START = 0.09 // where today would stand on the wave
    const events = $derived(upcoming?.events ?? [])
    // the wave reaches from today to the last event on show, and four weeks at least
    const marks = $derived.by(() => {
        const days = events.map((event) => Math.max(0, (new Date(event.start).getTime() - now) / DAY))
        const reach = Math.max(28, ...days.filter(Number.isFinite))
        return days.map((d) => START + (Number.isFinite(d) ? d / reach : 0) * (0.94 - START))
    })
    const balls = $derived([
        ...marks.map((at, i) => ({ at, hot: true, big: chosen === i }))
    ])
    const shortDay = (start: string) => new Date(start).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' })
    // a date is written below its ball only where it has room beside the one before
    let wide = $state(1000)
    const written = $derived.by(() => {
        let last = -1
        return marks.map((at) => {
            if ((at - last) * wide < 60) return false
            last = at
            return true
        })
    })

</script>

<div class="relative z-10">
    <section class="hero">
        <Cloth class="scene" pose="cloth" at={() => places[0]} />
        <div bind:this={places[0]} class="hero-cloth"></div>
        <div class="wrap">
            <p class="code"><Typed text="#include <math.h>" /></p>
            <h1 class="display mt-4">UNSW CPMSoc</h1>
            <p class="lede mt-6 max-w-[32rem]">
                Hi! We're the UNSW Competitive Programming and Mathematics Society,
                a student society run by and for people who love problem solving.
            </p>
            <p class="lede mt-6 max-w-[32rem]">
                We run regular workshops and competitions, as well as social and
                professional events. Everyone is welcome, regardless of prior
                experience!
            </p>
        </div>
    </section>

    <Formulas />

    <section id="upcoming-events" class="wrap events">
        <Cloth class="scene" pose="wave" at={() => places[1]} glow={0.42} {balls} />
        <div class="events-head">
            <div>
                <h2 class="title">Upcoming Events</h2>
                {#if !upcoming}
                    <p class="lede mt-4">Loading events…</p>
                {:else if upcoming.failed}
                    <p class="lede mt-4">Events are unavailable right now. Subscribe to the calendar above to stay in the loop.</p>
                {:else if !events.length}
                    <p class="lede mt-4">No upcoming events listed yet — check back soon.</p>
                {/if}
            {#if upcoming?.google || upcoming?.ics}
                <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    {#if upcoming.google}<a href={upcoming.google} target="_blank" rel="noreferrer noopener" class="button quiet">Add to Google Calendar</a>{/if}
                    {#if upcoming.ics}<a href={upcoming.ics} target="_blank" rel="noreferrer noopener" class="link">Add to other calendar (ICS)</a>{/if}
                </div>
            {/if}
            </div>
            <Figure name="orbits" glow={0} class="orbits" />
        </div>

        <div bind:this={places[1]} bind:clientWidth={wide} class="wave"></div>
        <div class="dates" aria-hidden="true">
            {#each events as event, i (event.start + event.title)}
                {#if written[i]}<span class="date" class:chosen={chosen === i} style="left: {marks[i] * 100}%">{shortDay(event.start)}</span>{/if}
            {/each}
        </div>

        {#if events.length}
            <ul class="list">
                {#each events as event, i (event.start + event.title)}
                    <li onpointerenter={() => (chosen = i)} onpointerleave={() => (chosen = -1)}>
                        <p class="when"><time datetime={event.start}>{formatWhen(event)}</time></p>
                        <h3 class="mt-1 text-xl tracking-[-.01em]">{event.title}</h3>
                        {#if event.recurrence}<p class="mt-1 text-[.9375rem] text-ink-3">{event.recurrence}</p>{/if}
                        {#if event.location}<p class="mt-1 text-[.9375rem] text-ink-3">{event.location}</p>{/if}
                        {#if event.description}
                            <p class="mt-3 text-[.9375rem] text-ink-2">
                                {event.description.length > 180 ? `${event.description.slice(0, 180).trimEnd()}…` : event.description}
                            </p>
                        {/if}
                    </li>
                {/each}
            </ul>
        {/if}
    </section>

    <section id="get-started" class="wrap start">
        <Cloth class="scene" pose="hills" at={() => places[2]} glow={0.5} {lift} />
        <div class="text-center">
            <h2 class="title">Get Started</h2>
            <p class="lede mx-auto mt-4 text-balance">
                If you're new to all this, check out our beginner
                guides CP101 for competitive programming, and
                CM101 for competitive maths.
            </p>
        </div>
        <div bind:this={places[2]} class="hills">
            <Figure name="graph" glow={0} class="over left" />
            <Figure name="knot" glow={0} class="over right" />
        </div>
        <div class="guides">
            {#each ['CP101', 'CM101'] as guide, i (guide)}
                <a href="/{guide.toLowerCase()}" class="button" onpointerenter={() => (lift = i + 1)} onpointerleave={() => (lift = 0)} onfocus={() => (lift = i + 1)} onblur={() => (lift = 0)}>{guide}</a>
            {/each}
        </div>
    </section>

    <section class="wrap atlas">
        <Atlas />
    </section>

    <section class="wrap updates">
        <Cloth class="scene" pose="flower" at={() => places[3]} glow={0.7} />
        <div>
            <div bind:this={places[3]} class="flower"></div>
            <div class="code mt-6 text-center">
                <p>10001010101110101101010101</p>
                <p>float Q_rsqrt(void) &#123; i  = 0x5f3759df - ( i >> 1 ); &#125;</p>
                <p>0100001101001111010011010101000001010011</p>
            </div>
        </div>
        <div class="max-w-xl">
            <h2 class="title">Stay Updated</h2>
            <p class="lede mt-6">
                Follow us on Facebook and subscribe to our Google
                Calendar to hear about all our exciting events. On our
                Discord server, you can receive event updates as well as chat
                with other members!
            </p>
            <ul class="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg">
                <li><a href={FACEBOOK} target="_blank" rel="noreferrer noopener" class="link">Facebook</a></li>
                <li><a href={INSTAGRAM} target="_blank" rel="noreferrer noopener" class="link">Instagram</a></li>
                {#if upcoming?.google}<li><a href={upcoming.google} target="_blank" rel="noreferrer noopener" class="link">Google Calendar</a></li>{/if}
                <li><a href={DISCORD} target="_blank" rel="noreferrer noopener" class="link">Discord</a></li>
            </ul>
            <h2 class="mt-20 text-2xl tracking-[-.015em]">Questions?</h2>
            <p class="lede mt-3">
                We're always happy to help you out in any way we can!
                Message us on Facebook or Discord, or shoot us an email!
            </p>
            <a href="/contact" class="button quiet mt-6">Contact</a>
        </div>
    </section>
</div>

<style>
    section { position: relative; }
    /* the pictures lie below all the words and thin out above and below, so that no section has an edge */
    section > :global(.scene) { position: absolute; z-index: -1; left: 50%; top: -64px; width: 100vw; height: calc(100% + 128px); transform: translateX(-50%); mask-image: linear-gradient(transparent, #000 128px, #000 calc(100% - 128px), transparent); }
    .hero > :global(.scene) { top: -112px; height: calc(100% + 176px); mask-image: linear-gradient(#000 calc(100% - 128px), transparent); }
    .hero { display: flex; align-items: center; min-height: calc(100svh - 208px); padding-bottom: 32px; }
    .hero .wrap { position: relative; }
    .hero-cloth { position: absolute; left: 53%; width: 55%; top: 0; bottom: 3%; }
    .events { padding-block: 72px 128px; scroll-margin-top: 0; }
    .events-head { display: grid; gap: 24px; align-items: center; }
    .events-head :global(.orbits) { display: block; width: 100%; height: 300px; }
    @media (min-width: 900px) { .events-head { grid-template-columns: 1fr 1fr; gap: 48px; } .events-head :global(.orbits) { height: 380px; } }
    .wave { height: 190px; margin-top: 24px; }
    .dates { position: relative; height: 24px; margin-top: 20px; font-size: .875rem; color: var(--ink-3); font-variant-numeric: tabular-nums; }
    .dates span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .date { color: var(--accent); }
    .list { display: grid; gap: 40px 48px; margin-top: 56px; }
    .when { font-size: .9375rem; color: var(--accent); font-variant-numeric: tabular-nums; }
    .start { padding-block: 128px 96px; scroll-margin-top: 0; }
    .hills { position: relative; width: min(100%, 880px); height: 440px; margin: 200px auto 0; }
    .hills :global(.over) { position: absolute; top: -190px; width: 38%; height: 270px; }
    .hills :global(.left) { left: 6%; }
    .hills :global(.right) { right: 6%; }
    .atlas { padding-block: 96px; }
    .guides { display: grid; grid-template-columns: 1fr 1fr; justify-items: center; max-width: 480px; margin: 32px auto 0; }
    .code { font-family: var(--font-mono); font-size: clamp(.625rem, 2.9vw, .8125rem); line-height: 1.9; color: var(--ink-3); overflow-wrap: anywhere; }
    .updates { display: grid; gap: 48px; align-items: center; padding-block: 128px 64px; }
    .flower { width: min(100%, 560px); aspect-ratio: 1; margin-inline: auto; }
    @media (min-width: 640px) { .list { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 1024px) { .list { grid-template-columns: repeat(4, 1fr); } .updates { grid-template-columns: 1.1fr 1fr; gap: 80px; } }
    @media (max-width: 899px) {
        .hero { flex-direction: column-reverse; align-items: stretch; padding-block: 40px 24px; }
        .hero-cloth { position: static; width: min(100%, 480px); height: clamp(340px, 60vw, 440px); margin: 56px auto 0; }
        .wave { height: 120px; }
        .hills { height: 260px; margin-top: 130px; }
        .hills :global(.over) { top: -120px; width: 46%; height: 170px; }
        .hills :global(.left) { left: 0; }
        .hills :global(.right) { right: 0; }
        .events { padding-block: 48px 88px; } .start { padding-block: 88px; }
    }
</style>

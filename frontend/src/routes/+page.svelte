<script lang="ts">
    import { onMount } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'
    import Figure from '$lib/figure/Figure.svelte'
    import { fetchUpcoming, formatWhen, type Upcoming } from '$lib/home/events'
    import Typed from '$lib/ui/Typed.svelte'
    import { DISCORD, FACEBOOK, INSTAGRAM } from '$lib/ui/links'

    let upcoming = $state<Upcoming | null>(null)
    let pointed = $state(-1) // the event pointed at
    let written = $state('') // the guide whose figure writes its name
    let touched = 0
    let places: HTMLElement[] = $state([])

    onMount(() => {
        fetchUpcoming().then((found) => (upcoming = found))
    })

    const events = $derived(upcoming?.events ?? [])
    // every event is a hill of the land beside them
    const hills = $derived(events.length ? events.slice(0, 6).map((_, i) => +(i === pointed)) : [0, 0])
    const guides = [{ name: 'CP101', figure: 'hilbert' }, { name: 'CM101', figure: 'knot' }] as const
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

    <section id="upcoming-events" class="wrap events">
        <Cloth class="scene" pose="hills" at={() => places[1]} glow={0.5} {hills} />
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
            <div bind:this={places[1]} class="land"></div>
        </div>

        {#if events.length}
            <ul class="list">
                {#each events as event, i (event.start + event.title)}
                    <li onpointerenter={() => (pointed = i)} onpointerleave={() => (pointed = -1)}>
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
        <Cloth class="scene" pose="air" at={() => places[3]} glow={0.6} />
        <div class="text-center">
            <h2 class="title">Get Started</h2>
            <p class="lede mx-auto mt-4 text-balance">
                If you're new to all this, check out our beginner
                guides CP101 for competitive programming, and
                CM101 for competitive maths.
            </p>
        </div>
        <div bind:this={places[3]} class="guides">
            {#each guides as { name, figure } (name)}
                <div
                    class="guide"
                    onpointerenter={(e) => e.pointerType !== 'touch' && (written = name)}
                    onpointerleave={(e) => e.pointerType !== 'touch' && (written = '')}
                    onpointerdown={(e) => (touched = e.clientX)}
                    onpointerup={(e) => e.pointerType === 'touch' && Math.abs(e.clientX - touched) < 10 && (written = written === name ? '' : name)}
                >
                    <Figure name={figure} word={name} writes={written === name} class="figure" />
                    <a href="/{name.toLowerCase()}" class="button" onfocus={() => (written = name)} onblur={() => (written = '')}>{name}</a>
                </div>
            {/each}
        </div>
    </section>

    <section class="wrap updates">
        <Cloth class="scene" pose="flower" at={() => places[2]} glow={0.7} />
        <div>
            <div bind:this={places[2]} class="flower"></div>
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
    .hero { display: flex; align-items: center; min-height: calc(100svh - 112px); padding-bottom: 64px; }
    .hero .wrap { position: relative; }
    /* never so far left that the sheet's corner runs under the words */
    .hero-cloth { position: absolute; left: max(53%, 660px); width: 55%; top: 0; bottom: 3%; }
    .events { padding-block: 72px 96px; scroll-margin-top: 0; }
    .events-head { display: grid; gap: 24px; align-items: center; }
    .land { width: min(100%, 480px); height: 300px; margin-inline: auto; }
    @media (min-width: 900px) { .events-head { grid-template-columns: 1fr 1.25fr; gap: 48px; } .land { width: 100%; height: 420px; } }
    @media (min-width: 1280px) { .land { width: 116%; } }
    .list { display: grid; gap: 40px 48px; margin-top: 56px; }
    .when { font-size: .9375rem; color: var(--accent); font-variant-numeric: tabular-nums; }
    .start { padding-block: 128px 96px; scroll-margin-top: 0; }
    .guides { display: grid; gap: 48px; max-width: 960px; margin: 32px auto 0; }
    .guide { display: grid; justify-items: center; gap: 16px; }
    .guide :global(.figure) { display: block; width: 100%; max-width: 440px; height: 280px; }
    @media (min-width: 640px) { .guides { grid-template-columns: 1fr 1fr; } .guide :global(.figure) { height: 340px; } }
    .code { font-family: var(--font-mono); font-size: clamp(.625rem, 2.9vw, .8125rem); line-height: 1.9; color: var(--ink-3); overflow-wrap: anywhere; }
    .updates { display: grid; gap: 48px; align-items: center; padding-block: 128px 64px; }
    .flower { width: min(100%, 560px); aspect-ratio: 1; margin-inline: auto; }
    @media (min-width: 640px) { .list { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 1024px) { .list { grid-template-columns: repeat(4, 1fr); } .updates { grid-template-columns: 1.1fr 1fr; gap: 80px; } }
    @media (max-width: 1099px) {
        .hero { flex-direction: column-reverse; align-items: stretch; padding-block: 40px 48px; }
        .hero-cloth { position: static; width: min(100%, 480px); height: clamp(340px, 60vw, 440px); margin: 56px auto 0; }
    }
    @media (max-width: 899px) {
        .events { padding-block: 48px 88px; } .start { padding-block: 88px; }
    }
</style>

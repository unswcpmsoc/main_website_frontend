<script lang="ts">
    import { onMount } from 'svelte'
    import Cloth from '$lib/cloth/Cloth.svelte'
    import { fetchUpcoming, formatWhen, type Upcoming } from '$lib/home/events'
    import { DISCORD, FACEBOOK, INSTAGRAM } from '$lib/ui/links'

    let upcoming = $state<Upcoming | null>(null)
    let now = $state(0)
    let chosen = $state(-1)
    let all = $state(false)
    let lift = $state(0)
    let places: HTMLElement[] = $state([])

    onMount(() => {
        now = Date.now()
        fetchUpcoming().then((found) => (upcoming = found))
    })

    const DAY = 86_400_000
    const START = 0.09 // where today stands on the wave
    const events = $derived(upcoming?.events ?? [])
    const shown = $derived(all ? events : events.slice(0, 4))
    // the wave reaches from today to the last event on show, and four weeks at least
    const marks = $derived.by(() => {
        const days = shown.map((event) => Math.max(0, (new Date(event.start).getTime() - now) / DAY))
        const reach = Math.max(28, ...days.filter(Number.isFinite))
        return days.map((d) => START + (Number.isFinite(d) ? d / reach : 0) * (0.94 - START))
    })
    const balls = $derived([
        { at: START, hot: false, big: false },
        ...marks.map((at, i) => ({ at, hot: true, big: chosen === i }))
    ])
    const shortDay = (start: string) => new Date(start).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' })
    // a date is written below its ball only where it has room beside the one before
    let wide = $state(1000)
    const written = $derived.by(() => {
        let last = START
        return marks.map((at) => {
            if ((at - last) * wide < 60) return false
            last = at
            return true
        })
    })

    const guides = [
        { name: 'CP101', href: '/cp101', what: 'Competitive programming', line: 'Solve well-defined problems with code, against the clock.' },
        { name: 'CM101', href: '/cm101', what: 'Competitive mathematics', line: 'Solve problems from all over mathematics, against the clock.' }
    ]
</script>

<div class="relative z-10">
    <section class="hero">
        <Cloth class="scene" pose="cloth" at={() => places[0]} />
        <div bind:this={places[0]} class="hero-cloth"></div>
        <div class="wrap">
            <h1 class="display max-w-[12ch]">Competitive programming and mathematics at UNSW</h1>
            <p class="lede mt-6 max-w-[30rem]">
                We're a student society run by and for people who love problem solving. We run
                regular workshops and competitions, as well as social and professional events.
                Everyone is welcome, regardless of prior experience.
            </p>
            <div class="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
                <a href={DISCORD} target="_blank" rel="noreferrer noopener" class="button">Join us on Discord</a>
                <a href="#get-started" class="link">New to this? Start here</a>
            </div>
        </div>
    </section>

    <section id="upcoming-events" class="wrap events">
        <Cloth class="scene" pose="wave" at={() => places[1]} glow={0.42} {balls} />
        <div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <div>
                <h2 class="title">Upcoming events</h2>
                {#if !upcoming}
                    <p class="lede mt-4">Loading events</p>
                {:else if upcoming.failed}
                    <p class="lede mt-4">The events can't be loaded right now. You can still find them on our Discord and Facebook page.</p>
                {:else if !events.length}
                    <p class="lede mt-4">Nothing is scheduled yet. Add our calendar to yours and new events will show up there on their own.</p>
                {/if}
            </div>
            {#if upcoming?.google || upcoming?.ics}
                <div class="flex flex-wrap items-center gap-x-6 gap-y-4">
                    {#if upcoming.google}<a href={upcoming.google} target="_blank" rel="noreferrer noopener" class="button quiet">Add to Google Calendar</a>{/if}
                    {#if upcoming.ics}<a href={upcoming.ics} target="_blank" rel="noreferrer noopener" class="link">Other calendars (ICS)</a>{/if}
                </div>
            {/if}
        </div>

        <div bind:this={places[1]} bind:clientWidth={wide} class="wave"></div>
        <div class="dates" aria-hidden="true">
            <span style="left: {START * 100}%">Today</span>
            {#each shown as event, i (event.start + event.title)}
                {#if written[i]}<span class="date" class:chosen={chosen === i} style="left: {marks[i] * 100}%">{shortDay(event.start)}</span>{/if}
            {/each}
        </div>

        {#if events.length}
            <ul class="list">
                {#each shown as event, i (event.start + event.title)}
                    <li onpointerenter={() => (chosen = i)} onpointerleave={() => (chosen = -1)}>
                        <p class="when"><time datetime={event.start}>{formatWhen(event)}</time></p>
                        <h3 class="mt-1 text-xl tracking-[-.01em]">{event.title}</h3>
                        <p class="mt-1 text-[.9375rem] text-ink-3">{[event.location, event.recurrence?.toLowerCase()].filter(Boolean).join(', ')}</p>
                        {#if event.description}
                            <p class="mt-3 text-[.9375rem] text-ink-2">
                                {event.description.length > 140 ? `${event.description.slice(0, 140).trimEnd()}…` : event.description}
                            </p>
                        {/if}
                    </li>
                {/each}
            </ul>
            {#if events.length > shown.length}
                <button type="button" class="link mt-10 cursor-pointer" onclick={() => (all = true)}>Show all {events.length} events</button>
            {/if}
        {/if}
    </section>

    <section id="get-started" class="wrap start">
        <Cloth class="scene" pose="hills" at={() => places[2]} glow={0.5} {lift} />
        <div class="text-center">
            <h2 class="title">Two ways to get started</h2>
            <p class="lede mx-auto mt-4 text-balance">If you're new to all this, one of our beginner guides is the place to begin.</p>
        </div>
        <div bind:this={places[2]} class="hills"></div>
        <div class="guides">
            {#each guides as guide, i (guide.name)}
                <a href={guide.href} onpointerenter={() => (lift = i + 1)} onpointerleave={() => (lift = 0)} onfocus={() => (lift = i + 1)} onblur={() => (lift = 0)}>
                    <h3 class="text-2xl tracking-[-.015em]">{guide.what}</h3>
                    <p class="mt-2 text-ink-2">{guide.line}</p>
                    <span class="link mt-4 inline-block">Read {guide.name}</span>
                </a>
            {/each}
        </div>
    </section>

    <section class="wrap updates">
        <Cloth class="scene" pose="flower" at={() => places[3]} glow={0.7} />
        <div bind:this={places[3]} class="flower"></div>
        <div class="max-w-xl">
            <h2 class="title">Stay updated</h2>
            <p class="lede mt-6">
                Follow us on Facebook and subscribe to our Google Calendar to hear about all our
                exciting events. On our Discord server, you can receive event updates as well as
                chat with other members.
            </p>
            <ul class="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg">
                <li><a href={DISCORD} target="_blank" rel="noreferrer noopener" class="link">Discord</a></li>
                <li><a href={FACEBOOK} target="_blank" rel="noreferrer noopener" class="link">Facebook</a></li>
                <li><a href={INSTAGRAM} target="_blank" rel="noreferrer noopener" class="link">Instagram</a></li>
                {#if upcoming?.google}<li><a href={upcoming.google} target="_blank" rel="noreferrer noopener" class="link">Google Calendar</a></li>{/if}
            </ul>
            <h2 class="mt-20 text-2xl tracking-[-.015em]">Questions?</h2>
            <p class="lede mt-3">
                We're always happy to help you out in any way we can. Message us on Facebook or
                Discord, or shoot us an email.
            </p>
            <a href="/contact" class="button quiet mt-6">Contact us</a>
        </div>
    </section>
</div>

<style>
    section { position: relative; }
    /* the pictures lie below all the words and thin out above and below, so that no section has an edge */
    section > :global(.scene) { position: absolute; z-index: -1; left: 50%; top: -64px; width: 100vw; height: calc(100% + 128px); transform: translateX(-50%); mask-image: linear-gradient(transparent, #000 128px, #000 calc(100% - 128px), transparent); }
    .hero > :global(.scene) { top: -112px; height: calc(100% + 176px); mask-image: linear-gradient(#000 calc(100% - 128px), transparent); }
    .hero { display: flex; align-items: center; min-height: calc(100svh - 112px); padding-bottom: 72px; }
    .hero .wrap { position: relative; }
    .hero-cloth { position: absolute; left: 53%; width: 55%; top: 0; bottom: 3%; }
    .events { padding-block: 128px; scroll-margin-top: 0; }
    .wave { height: 190px; margin-top: 72px; }
    .dates { position: relative; height: 24px; margin-top: 20px; font-size: .875rem; color: var(--ink-3); font-variant-numeric: tabular-nums; }
    .dates span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .date { color: var(--accent); }
    .list { display: grid; gap: 40px 48px; margin-top: 56px; }
    .when { font-size: .9375rem; color: var(--accent); font-variant-numeric: tabular-nums; }
    .start { padding-block: 128px 96px; scroll-margin-top: 0; }
    .hills { width: min(100%, 880px); height: 440px; margin: 0 auto; }
    .guides { display: grid; gap: 40px; max-width: 880px; margin: 32px auto 0; }
    .updates { display: grid; gap: 48px; align-items: center; padding-block: 128px 64px; }
    .flower { width: min(100%, 560px); aspect-ratio: 1; margin-inline: auto; }
    @media (min-width: 640px) { .list { grid-template-columns: repeat(2, 1fr); } .guides { grid-template-columns: 1fr 1fr; gap: 64px; text-align: center; } }
    @media (min-width: 1024px) { .list { grid-template-columns: repeat(4, 1fr); } .updates { grid-template-columns: 1.1fr 1fr; gap: 80px; } }
    @media (max-width: 899px) {
        .hero { flex-direction: column-reverse; align-items: stretch; padding-block: 40px 24px; }
        .hero-cloth { position: static; width: min(100%, 480px); height: clamp(340px, 60vw, 440px); margin: 56px auto 0; }
        .wave { height: 120px; }
        .hills { height: 260px; }
        .events, .start { padding-block: 88px; }
    }
</style>

<script lang="ts">
    import { onMount } from 'svelte'
    import Crane from '$lib/assets/stayupdated/PaperSwan.webp'
    import Calendar from '$lib/home/Calendar.svelte'
    import { fetchUpcoming, formatWhen, sydneyDay, type Upcoming } from '$lib/home/events'
    import { Sheet } from '$lib/paper/sheet'
    import { theme } from '$lib/theme.svelte'
    import { DISCORD, FACEBOOK, INSTAGRAM } from '$lib/ui/links'

    let upcoming = $state<Upcoming | null>(null)
    let today = $state('')
    let chosen = $state(-1)
    let all = $state(false)
    const shown = $derived(upcoming ? (all ? upcoming.events : upcoming.events.slice(0, 4)) : [])

    let canvas: HTMLCanvasElement
    let places: HTMLElement[] = $state([])
    let sheet: Sheet | null = $state.raw(null)
    // without the moving sheet the calendar and the crane are simply there
    let landed = $state(true)
    let crane = $state(1)

    const guides = [
        { name: 'CP101', href: '/cp101', what: 'Competitive programming', line: 'Solve well-defined problems with code, against the clock.' },
        { name: 'CM101', href: '/cm101', what: 'Competitive mathematics', line: 'Solve problems from all over mathematics, against the clock.' }
    ]

    onMount(() => {
        today = sydneyDay(new Date())
        fetchUpcoming().then((found) => (upcoming = found))

        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        const made = Sheet.create(
            canvas,
            (['wave', 'flat', 'hills', 'crane'] as const).map((pose, i) => ({ pose, at: places[i] })),
            (report) => {
                landed = report.landed
                crane = report.crane
            },
            calm
        )
        if (!made) return
        sheet = made
        made.wake()
        const first = setTimeout(() => scrollY < 200 && made.drop(0.62, 0.45, 0.05), 1300)
        const move = (e: PointerEvent) => e.pointerType !== 'touch' && made.point(e.clientX, e.clientY)
        const tap = (e: PointerEvent) => e.pointerType === 'touch' && made.point(e.clientX, e.clientY)
        const size = new ResizeObserver(made.wake)
        size.observe(document.body)
        addEventListener('scroll', made.wake, { passive: true })
        addEventListener('resize', made.wake)
        addEventListener('pointermove', move, { passive: true })
        addEventListener('pointerdown', tap, { passive: true })
        document.addEventListener('visibilitychange', made.wake)
        return () => {
            clearTimeout(first)
            size.disconnect()
            removeEventListener('scroll', made.wake)
            removeEventListener('resize', made.wake)
            removeEventListener('pointermove', move)
            removeEventListener('pointerdown', tap)
            document.removeEventListener('visibilitychange', made.wake)
            made.destroy()
        }
    })

    $effect(() => {
        const name = theme.name
        if (sheet) sheet.theme = name
    })

    function lift(which: number) {
        if (!sheet) return
        sheet.lift = which
        sheet.wake()
    }
</script>

<canvas bind:this={canvas} class="pointer-events-none fixed inset-0 z-0 h-full w-full" aria-hidden="true"></canvas>

<div class="relative z-10">
    <section class="wrap hero">
        <div class="hero-words">
            <h1 class="display">Competitive programming and mathematics at UNSW</h1>
            <p class="lede mt-6">
                We're a student society run by and for people who love problem solving. We run
                regular workshops and competitions, as well as social and professional events.
                Everyone is welcome, regardless of prior experience.
            </p>
            <div class="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
                <a href={DISCORD} target="_blank" rel="noreferrer noopener" class="button">Join us on Discord</a>
                <a href="#get-started" class="link">New to this? Start here</a>
            </div>
        </div>
        <div bind:this={places[0]} class="hero-sheet"></div>
    </section>

    <section id="upcoming-events" class="wrap events scroll-mt-24">
        <div class="max-w-xl">
            <h2 class="title">Upcoming events</h2>
            {#if !upcoming}
                <p class="lede mt-6">Loading events</p>
            {:else if upcoming.failed}
                <p class="lede mt-6">The events can't be loaded right now. You can still find them on our Discord and Facebook page.</p>
            {:else if upcoming.events.length === 0}
                <p class="lede mt-6">Nothing is scheduled yet. Add our calendar to yours and new events will show up there on their own.</p>
            {:else}
                <ul class="mt-8">
                    {#each shown as event, i (event.start + event.title)}
                        <li class="event" class:chosen={chosen === i} onpointerenter={() => (chosen = i)} onpointerleave={() => (chosen = -1)}>
                            <h3 class="text-lg">{event.title}</h3>
                            <p class="text-[.9375rem] text-ink-3">
                                <time datetime={event.start}>{formatWhen(event)}</time>{event.location ? `, ${event.location}` : ''}{event.recurrence ? `, ${event.recurrence.toLowerCase()}` : ''}
                            </p>
                            {#if event.description}
                                <p class="mt-1 text-[.9375rem] text-ink-2">
                                    {event.description.length > 180 ? `${event.description.slice(0, 180).trimEnd()}…` : event.description}
                                </p>
                            {/if}
                        </li>
                    {/each}
                </ul>
                {#if upcoming.events.length > shown.length}
                    <button type="button" class="link mt-4 cursor-pointer" onclick={() => (all = true)}>Show all {upcoming.events.length} events</button>
                {/if}
            {/if}
            {#if upcoming?.google || upcoming?.ics}
                <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    {#if upcoming.google}<a href={upcoming.google} target="_blank" rel="noreferrer noopener" class="button quiet">Add to Google Calendar</a>{/if}
                    {#if upcoming.ics}<a href={upcoming.ics} target="_blank" rel="noreferrer noopener" class="link">Other calendars (ICS)</a>{/if}
                </div>
            {/if}
        </div>
        <div bind:this={places[1]} class="month">
            {#if today}<Calendar {today} {landed} events={upcoming?.events ?? []} bind:chosen />{/if}
        </div>
    </section>

    <section id="get-started" class="wrap start scroll-mt-24">
        <div class="text-center">
            <h2 class="title">Two ways to get started</h2>
            <p class="lede mx-auto mt-4 text-balance">If you're new to all this, one of our beginner guides is the place to begin.</p>
        </div>
        <div bind:this={places[2]} class="hills"></div>
        <div class="guides">
            {#each guides as guide, i (guide.name)}
                <a href={guide.href} class="guide" onpointerenter={() => lift(i + 1)} onpointerleave={() => lift(0)} onfocus={() => lift(i + 1)} onblur={() => lift(0)}>
                    <h3 class="text-2xl tracking-[-.015em]">{guide.what}</h3>
                    <p class="mt-2 text-ink-2">{guide.line}</p>
                    <span class="link mt-4 inline-block">Read {guide.name}</span>
                </a>
            {/each}
        </div>
    </section>

    <section class="wrap updates">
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
        </div>
        <div bind:this={places[3]} class="crane">
            <img src={Crane} alt="A crane folded from paper printed with circuits" width="1000" height="1000" style="opacity: {crane}; transform: scale({0.86 + 0.14 * crane}) rotate({(1 - crane) * -8}deg)" />
        </div>
    </section>

    <section class="wrap questions">
        <h2 class="title">Questions?</h2>
        <p class="lede mt-4">
            We're always happy to help you out in any way we can. Message us on Facebook or
            Discord, or shoot us an email.
        </p>
        <a href="/contact" class="button quiet mt-8">Contact us</a>
    </section>
</div>

<style>
    .hero { display: grid; align-items: center; gap: 32px; min-height: calc(100svh - 112px); padding-block: 48px 96px; }
    .hero-sheet { width: min(100%, 62svh); aspect-ratio: 1.12; margin-inline: auto; }
    .events, .updates { display: grid; gap: 56px; align-items: center; padding-block: 96px; }
    .month { width: min(100%, 560px); margin-inline: auto; }
    .event { padding: 12px 0; transition: color .16s var(--ease); }
    .event h3 { transition: color .16s var(--ease); }
    .event.chosen h3 { color: var(--pencil); }
    .start { padding-block: 160px 96px; }
    .hills { width: min(100%, 760px); aspect-ratio: 1.35; margin: 0 auto; }
    .guides { display: grid; gap: 40px; max-width: 760px; margin: 8px auto 0; }
    .guide { display: block; }
    .crane { width: min(100%, 480px); aspect-ratio: 1; margin-inline: auto; }
    .crane img { width: 100%; height: auto; will-change: transform, opacity; }
    .questions { padding-block: 96px 64px; text-align: center; }
    .questions .lede { margin-inline: auto; text-wrap: balance; }
    @media (min-width: 640px) { .guides { grid-template-columns: 1fr 1fr; gap: 64px; text-align: center; } }
    @media (min-width: 900px) {
        .hero { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); padding-block: 24px 96px; }
        .hero-sheet { width: 100%; aspect-ratio: 1; }
        .events { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 100svh; }
        .updates { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 100svh; padding-top: 28svh; }
        .month { margin-right: 0; }
    }
</style>

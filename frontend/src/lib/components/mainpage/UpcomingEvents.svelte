<script lang="ts">
    import { onMount } from 'svelte'
    import axios from 'axios'
    import { env } from '$env/dynamic/public'
    import Picture from '$lib/scenes/Picture.svelte'
    import { motion } from '$lib/scenes/motion.svelte'
    import { rise } from '$lib/scenes/rise'

    const API_BASE = env.PUBLIC_API_BASE_URL

    interface UpcomingEvent {
        title: string
        description: string
        location: string
        start: string
        end: string
        all_day: boolean
        recurrence: string | null
    }

    interface UpcomingEventsResponse {
        events: UpcomingEvent[]
        subscribe: {
            google: string
            ics: string
        }
    }

    let events = $state<UpcomingEvent[]>([])
    let googleCalendarUrl = $state('')
    let icsCalendarUrl = $state('')
    let isLoading = $state(true)
    let failed = $state(false)

    function formatWhen(event: UpcomingEvent): string {
        const start = new Date(event.start)
        if (Number.isNaN(start.getTime())) return ''

        if (event.all_day) {
            return start.toLocaleDateString('en-AU', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                timeZone: 'Australia/Sydney'
            })
        }

        const datePart = start.toLocaleDateString('en-AU', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            timeZone: 'Australia/Sydney'
        })
        const timePart = start.toLocaleTimeString('en-AU', {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: 'Australia/Sydney'
        })
        return `${datePart} · ${timePart}`
    }

    async function fetchEvents() {
        if (!API_BASE) {
            failed = true
            isLoading = false
            return
        }

        try {
            const response = await axios.get<UpcomingEventsResponse>(`${API_BASE}/api/events/upcoming/`)
            const data = response.data
            events = Array.isArray(data?.events) ? data.events : []
            googleCalendarUrl = data?.subscribe?.google ?? ''
            icsCalendarUrl = data?.subscribe?.ics ?? ''
        } catch {
            failed = true
            events = []
            googleCalendarUrl = ''
            icsCalendarUrl = ''
        } finally {
            isLoading = false
        }
    }

    // Every ring of the dish is a week. An event is a marble on its ring; the nearer to the
    // middle, the sooner it happens. The size and place of the dish match the shader `dish`.
    const LOW = 0.36
    let w = $state(1200)
    let h = $state(560)
    let turn = $state(0)
    let chosen = $state(-1)

    let dish = $derived.by(() => {
        const r = (h / 2) * Math.min(1, (w / h) * 1.12) * 0.74
        return { x: w * 0.5, y: h * (1 - LOW), r }
    })
    let marbles = $derived.by(() => {
        const now = Date.now()
        return events.flatMap((event, i) => {
            const start = new Date(event.start).getTime()
            const days = (start - now) / 86400000
            if (Number.isNaN(days) || days > 36) return []
            const week = Math.max(1, Math.min(5, Math.floor(Math.max(0, days) / 7) + 1))
            const angle = turn * (0.16 / week + 0.05) + i * 2.4 + 0.6
            const r = week * 0.165 * dish.r
            return [{ i, x: dish.x + Math.cos(angle) * r, y: dish.y + Math.sin(angle) * r * 0.3, near: 0.8 + 0.2 * Math.sin(angle) }]
        })
    })

    let stage: HTMLElement | undefined = $state()
    onMount(() => {
        fetchEvents()
        let seen = false
        let request = 0
        let last = 0
        const step = (now: number) => {
            request = requestAnimationFrame(step)
            if (motion.on && seen && last && chosen < 0) turn += Math.min(0.05, (now - last) / 1000)
            last = now
        }
        const watcher = new IntersectionObserver(([entry]) => {
            seen = entry.isIntersecting
            cancelAnimationFrame(request)
            last = 0
            if (seen) request = requestAnimationFrame(step)
        })
        if (stage) watcher.observe(stage)
        return () => {
            watcher.disconnect()
            cancelAnimationFrame(request)
        }
    })
</script>

<section id="upcoming-events" class="relative w-full scroll-mt-28 overflow-hidden bg-night text-cream">
    <div bind:this={stage} bind:clientWidth={w} bind:clientHeight={h} class="relative isolate h-[clamp(500px,72vh,720px)] w-full overflow-hidden">
        <Picture name="dish" class="-z-10" values={() => ({ uLow: LOW, uSide: 0.5 })} />
        <div class="absolute inset-x-0 bottom-0 -z-[5] h-28 bg-linear-to-b from-transparent to-night"></div>
        <h2 class="px-6 pt-14 text-center text-5xl font-semibold tracking-[-.035em] md:pt-16 md:text-8xl" use:rise>Upcoming Events</h2>
        {#each marbles as marble (marble.i)}
            <a
                href="#event-{marble.i}"
                class="marble"
                class:chosen={chosen === marble.i}
                style="left: {marble.x}px; top: {marble.y}px; --s: {marble.near}; z-index: {Math.round(marble.near * 100)}"
                aria-label={events[marble.i].title}
                onpointerenter={() => (chosen = marble.i)}
                onpointerleave={() => (chosen = -1)}
                onfocus={() => (chosen = marble.i)}
                onblur={() => (chosen = -1)}
            ><span class="tag">{events[marble.i].title}</span></a>
        {/each}
    </div>

    <div class="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 pb-24 md:px-12">
        <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p class="max-w-md text-lg leading-relaxed text-cream/85">
                {#if isLoading}
                    Loading events…
                {:else if failed}
                    Events are unavailable right now. Subscribe to the calendar to stay in the loop.
                {:else if events.length === 0}
                    No upcoming events listed yet. Check back soon, or add the calendar and they come to you.
                {:else if marbles.length > 0}
                    Every ring is a week, every marble an event. The nearer to the middle, the sooner.
                {/if}
            </p>

            <div class="flex shrink-0 flex-wrap gap-3">
                {#if googleCalendarUrl}
                    <a
                        href={googleCalendarUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="key"
                    >
                        Add to Google Calendar
                    </a>
                {/if}
                {#if icsCalendarUrl}
                    <a
                        href={icsCalendarUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="key key-line"
                    >
                        Add to other calendar (ICS)
                    </a>
                {/if}
            </div>
        </div>

        {#if events.length > 0}
            <ul class="flex flex-col divide-y divide-cream/15 border-y border-cream/15">
                {#each events as event, i (event.start + event.title)}
                    <li
                        id="event-{i}"
                        class="row flex scroll-mt-32 flex-col gap-2 py-7 md:flex-row md:gap-10"
                        class:lit={chosen === i}
                        onpointerenter={() => (chosen = i)}
                        onpointerleave={() => (chosen = -1)}
                    >
                        <time
                            datetime={event.start}
                            class="shrink-0 font-mono text-sm text-coral md:w-52"
                        >
                            {formatWhen(event)}
                        </time>
                        <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <h3 class="text-2xl font-semibold tracking-tight md:text-3xl">{event.title}</h3>
                                {#if event.recurrence}
                                    <span class="font-mono text-xs text-lilac">
                                        {event.recurrence}
                                    </span>
                                {/if}
                            </div>
                            {#if event.location}
                                <p class="mt-2 text-cream/80">{event.location}</p>
                            {/if}
                            {#if event.description}
                                <p class="mt-2 max-w-2xl leading-relaxed text-cream/65">
                                    {event.description.length > 180
                                        ? `${event.description.slice(0, 180).trimEnd()}…`
                                        : event.description}
                                </p>
                            {/if}
                        </div>
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</section>

<style>
    .marble { position: absolute; width: 26px; height: 26px; margin: -20px 0 0 -13px; border-radius: 50%; transform: scale(var(--s)); cursor: pointer;
        background: radial-gradient(circle at 34% 28%, #fff6e8 0 9%, #ffc59d 24%, #ff7a68 52%, #a32a74 84%, #6d1c70);
        box-shadow: 0 13px 9px -5px rgb(70 8 80 / .6), 0 0 22px rgb(255 140 120 / .55); }
    .marble::before { content: ''; position: absolute; inset: -11px; border-radius: 50%; }
    .marble.chosen { box-shadow: 0 0 0 3px #fff3df, 0 0 40px 8px rgb(255 160 130 / .8); }
    .tag { position: absolute; left: 50%; bottom: calc(100% + 12px); translate: -50% 0; width: max-content; max-width: 240px; padding: .45rem .75rem; background: #f8eedd; color: #180e2c; font-size: .85rem; line-height: 1.3; text-align: center; opacity: 0; pointer-events: none; transition: opacity .15s; }
    .marble.chosen .tag { opacity: 1; }
    @media (max-width: 640px) { .marble { width: 20px; height: 20px; margin: -15px 0 0 -10px; } }
    .row { background: linear-gradient(90deg, rgb(255 138 114 / .16), transparent 70%) no-repeat 0 0 / 0 100%; transition: background-size .35s, padding .35s; }
    .row.lit { background-size: 100% 100%; padding-left: 1rem; }
</style>

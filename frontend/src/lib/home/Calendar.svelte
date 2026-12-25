<script lang="ts">
    import { sydneyDay, type UpcomingEvent } from './events'

    // The month, written on the same fourteen by fourteen squares as the sheet that lands here:
    // two rows of squares for the name of the month and the weekdays, two for each week.
    interface Props {
        today: string
        events: UpcomingEvent[]
        landed: boolean
        chosen: number
    }
    let { today, events, landed, chosen = $bindable(-1) }: Props = $props()

    const marks = $derived.by(() => {
        const days = new Map<string, number[]>()
        events.forEach((event, i) => {
            const start = new Date(event.start)
            if (Number.isNaN(start.getTime())) return
            const day = sydneyDay(start)
            days.set(day, [...(days.get(day) ?? []), i])
        })
        return days
    })
    // the month of the event being pointed at; else the current month, or the month of the next event if nothing more happens in this one
    const month = $derived.by(() => {
        const next = [...marks.keys()].filter((day) => day >= today).sort()[0]
        const start = events[chosen] && new Date(events[chosen].start)
        if (start && !Number.isNaN(start.getTime())) return sydneyDay(start).slice(0, 7)
        return (next ?? today).slice(0, 7)
    })
    const name = $derived(new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' }))
    const days = $derived.by(() => {
        const [y, m] = month.split('-').map(Number)
        const before = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
        const many = new Date(Date.UTC(y, m, 0)).getUTCDate()
        return Array.from({ length: many }, (_, i) => {
            const cell = before + i
            return { n: i + 1, date: `${month}-${String(i + 1).padStart(2, '0')}`, col: (cell % 7) + 1, row: Math.floor(cell / 7) + 3 }
        })
    })
</script>

<div class="calendar" class:landed role="group" aria-label={name}>
    <p class="name">{name}</p>
    {#each ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as day, i (day)}
        <span class="weekday" style="grid-column: {i * 2 + 1}">{day}</span>
    {/each}
    {#each days as day (day.date)}
        {@const found = marks.get(day.date)}
        <span
            class="day"
            class:past={day.date < today}
            class:today={day.date === today}
            class:marked={found}
            class:chosen={found?.includes(chosen)}
            style="grid-column: {day.col * 2 - 1}; grid-row: {day.row}; --tilt: {(day.n * 47) % 40 - 20}deg; --late: {day.row * 60 + day.col * 25}ms"
            aria-current={day.date === today ? 'date' : undefined}
            title={found?.map((i) => events[i].title).join(', ')}
            role={found ? 'note' : undefined}
            onpointerenter={() => found && (chosen = found[0])}
            onpointerleave={() => (chosen = -1)}
        >
            {day.n}
            {#if found}
                <svg viewBox="0 0 60 60" aria-hidden="true"><path pathLength="1" d="M41 8C27 3 9 11 6 27c-3 17 9 28 24 28 16 0 26-11 25-27C54 13 41 5 26 7c-6 1-11 4-14 8" /></svg>
            {/if}
        </span>
    {/each}
</div>

<style>
    .calendar { position: relative; display: grid; grid-template: 1fr 1fr repeat(6, 2fr) / repeat(14, 1fr); width: 100%; aspect-ratio: 1; opacity: 0; font-variant-numeric: tabular-nums;
        background-color: var(--face);
        background-image: linear-gradient(90deg, var(--rule) 1px, transparent 1px), linear-gradient(var(--rule) 1px, transparent 1px);
        background-size: calc(100% / 14) calc(100% / 14); background-position: -.5px -.5px; }
    .calendar > * { opacity: 0; transition: opacity .4s var(--ease); }
    .landed { opacity: 1; }
    .landed > * { opacity: 1; }
    .name { grid-area: 1 / 1 / 2 / 15; display: flex; align-items: center; margin: 1px 1px 1px 0; background: var(--face); padding-left: 10px; font-size: clamp(1rem, 1.5vw, 1.25rem); font-weight: 500; line-height: 1; }
    .weekday { grid-row: 2; place-self: center; font-size: clamp(.625rem, 1vw, .75rem); line-height: 1; color: var(--ink-3); }
    .day { position: relative; height: 50%; display: grid; place-items: center; font-size: clamp(.9375rem, 1.3vw, 1.125rem); }
    .landed .past { color: var(--ink-3); }
    .today { font-weight: 600; color: var(--accent); }
    .today::after { content: ''; position: absolute; left: 50%; bottom: 3px; width: 16px; height: 2px; margin-left: -8px; background: currentcolor; }
    .marked { cursor: default; color: var(--ink); }
    svg { position: absolute; inset: -16%; width: 132%; height: 132%; rotate: var(--tilt); overflow: visible; }
    path { fill: none; stroke: var(--pencil); stroke-width: 2.5; stroke-linecap: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .5s var(--ease) var(--late), stroke-width .16s var(--ease); }
    .landed path { stroke-dashoffset: 0; }
    .chosen path { stroke-width: 4.5; }
    @media (prefers-reduced-motion: reduce) { path { transition: none; } }
</style>

<script lang="ts">
    // A line of years with a knob: press a year, drag the knob, or use the arrow keys.
    let { years, year, onpick }: { years: number[]; year: number; onpick: (year: number) => void } = $props()

    let line: HTMLElement
    let from: number | null = null // where the press began
    let loose = $state<number | null>(null) // where a dragged knob is, from 0 to 1

    const last = $derived(years.length - 1)
    const at = $derived(loose ?? years.indexOf(year) / last)

    const place = (event: PointerEvent) => {
        const { left, width } = line.getBoundingClientRect()
        return Math.min(1, Math.max(0, (event.clientX - left) / width))
    }
    const pick = (event: PointerEvent) => {
        const nearest = years[Math.round(place(event) * last)]
        if (nearest !== year) onpick(nearest)
    }
    const press = (event: PointerEvent & { currentTarget: HTMLElement }) => {
        if (event.button) return
        event.currentTarget.setPointerCapture(event.pointerId)
        from = event.clientX
        pick(event)
    }
    const drag = (event: PointerEvent) => {
        if (from === null || (loose === null && Math.abs(event.clientX - from) < 4)) return
        loose = place(event)
        pick(event)
    }
    const release = () => { from = loose = null }
</script>

<fieldset style:--at={at} class={{ loose: loose !== null }}>
    <legend class="sr-only">Year</legend>
    <!-- the pointer's way in; the keyboard and screen readers use the years below -->
    <div class="bar" role="presentation" onpointerdown={press} onpointermove={drag} onpointerup={release} onpointercancel={release}>
        <div bind:this={line} class="line"><div class="past"></div></div>
        <div class="slide"><div class="knob"></div></div>
    </div>
    <div class="years">
        {#each years as each, i (each)}
            <label style:left="{(i / last) * 100}%">
                <input type="radio" name="year" class="sr-only" value={each} checked={each === year} onchange={() => onpick(each)} />
                {each}
            </label>
        {/each}
    </div>
</fieldset>

<style>
    fieldset { --glide: .32s; padding-inline: 24px; user-select: none; -webkit-user-select: none; }
    .loose { --glide: .06s; }
    .bar { position: relative; height: 44px; margin-inline: -24px; padding-inline: 24px; cursor: pointer; touch-action: pan-y; }
    .loose .bar { cursor: grabbing; }
    .line { position: relative; top: 19px; height: 6px; border-radius: 3px; background: var(--hair); overflow: hidden; }
    .past { height: 100%; background: var(--accent); transform: scaleX(var(--at)); transform-origin: left; transition: transform var(--glide) var(--ease); }
    .slide { position: absolute; inset: 0 24px; margin: 0; transform: translateX(calc(var(--at) * 100%)); transition: transform var(--glide) var(--ease); pointer-events: none; }
    .knob { position: absolute; left: -12px; top: 10px; width: 24px; height: 24px; border-radius: 50%; border: 6px solid var(--accent); background: #fff; transition: transform .16s var(--ease); }
    .loose .knob, fieldset:has(:focus-visible) .knob { transform: scale(1.25); }
    @media (hover: hover) { .bar:hover .knob { transform: scale(1.25); } }
    .years { position: relative; height: 40px; margin: 0; }
    label { position: absolute; top: 0; transform: translateX(-50%); padding: 6px 8px; font-size: .9375rem; line-height: 1.75rem; color: var(--ink-3); font-variant-numeric: tabular-nums; cursor: pointer; transition: color .16s var(--ease); }
    label:has(:checked) { color: var(--ink); }
    @media (hover: hover) { label:hover { color: var(--ink); } }
    @media (prefers-reduced-motion: reduce) { fieldset { --glide: 0s; } }
</style>

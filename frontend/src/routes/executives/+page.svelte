<script lang="ts">
    import { afterNavigate, replaceState } from '$app/navigation'
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import Timeline from '$lib/ui/Timeline.svelte'
    import { teams } from './teams'

    const years = teams.map((team) => team.year).reverse()
    let shownYear = $state(teams[0].year)

    // the address keeps the year, so that a link can lead to it
    const showYear = (year: number) => {
        shownYear = year
        replaceState(`#${year}`, {})
    }
    afterNavigate(() => {
        const yearInAddress = Number(location.hash.slice(1))
        if (years.includes(yearInAddress)) shownYear = yearInAddress
    })

    // the other photos are fetched once somebody reaches for the timeline
    let fetched = false
    const fetchPhotos = () => {
        if (fetched) return
        fetched = true
        for (const { photo } of teams) new Image().src = photo
    }
</script>

{#snippet roles(list: [string, string[]][])}
    <dl>
        {#each list as [role, people] (role)}
            <div><dt>{role}</dt><dd>{people.join(', ')}</dd></div>
        {/each}
    </dl>
{/snippet}

<PageHead title="Past Executives" figure="shell" />

<Reading wide>
    <div onpointerenter={fetchPhotos} onfocusin={fetchPhotos} role="presentation">
        <Timeline {years} year={shownYear} onpick={showYear} />
    </div>
    {#each teams as { year, photo, alt, executive, directors, subcommittee } (year)}
        <section hidden={year !== shownYear}>
            <img src={photo} {alt} width="1600" height="900" loading="lazy" />
            <div>
                <h2>{year}</h2>
                {@render roles(executive)}
                <h3>Directors</h3>
                {@render roles(directors)}
                {#if subcommittee}
                    <h3>Subcommittee</h3>
                    {@render roles(subcommittee)}
                {/if}
            </div>
        </section>
    {/each}
</Reading>

<style>
    section { margin-top: 40px; }
    section:not([hidden]) { display: grid; gap: 32px 64px; align-items: start; }
    section > div { margin: 0; }
    section h2 { margin-top: -4px; }
    dl { margin-top: 16px; }
    dl div { display: grid; gap: 0 24px; padding-block: 10px; border-top: 1px solid var(--hairline); }
    dl div + div { margin-top: 0; }
    dt { font-size: .9375rem; line-height: 1.75rem; color: var(--ink-3); }
    dd { line-height: 1.75rem; color: var(--ink); }
    img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
    @media (min-width: 640px) { dl div { grid-template-columns: 160px 1fr; } }
    /* the photo stays beside the names while they scroll by */
    @media (min-width: 1024px) {
        section:not([hidden]) { grid-template-columns: minmax(0, 7fr) minmax(0, 6fr); }
        img { position: sticky; top: 104px; }
    }
</style>

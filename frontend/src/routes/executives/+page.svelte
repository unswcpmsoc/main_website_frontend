<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import { teams } from './teams'
</script>

{#snippet roles(list: [string, string[]][])}
    <dl>
        {#each list as [role, people] (role)}
            <div><dt>{role}</dt><dd>{people.join(', ')}</dd></div>
        {/each}
    </dl>
{/snippet}

<PageHead title="Past Executives" figure="shell" />

<Reading>
    {#each teams as { year, executive, directors, photo } (year)}
        <h2>{year}</h2>
        {#if photo}<img {...photo} loading="lazy" />{/if}
        {@render roles(executive)}
        <h3>Directors</h3>
        {@render roles(directors)}
    {/each}
</Reading>

<style>
    dl { margin-top: 16px; }
    dl div { display: grid; gap: 0 24px; padding-block: 10px; border-top: 1px solid var(--hair); }
    dt { font-size: .9375rem; line-height: 1.75rem; color: var(--ink-3); }
    dd { line-height: 1.75rem; color: var(--ink); }
    img { width: 100%; height: auto; margin-bottom: 24px; }
    @media (min-width: 640px) { dl div { grid-template-columns: 200px 1fr; } }
</style>

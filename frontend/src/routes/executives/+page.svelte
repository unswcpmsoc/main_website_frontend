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
    {#each teams as { year, photo, alt, executive, directors, subcommittee } (year)}
        <h2>{year}</h2>
        <img src={photo} {alt} width="1408" height="792" loading="lazy" />
        {@render roles(executive)}
        <h3>Directors</h3>
        {@render roles(directors)}
        {#if subcommittee}
            <h3>Subcommittee</h3>
            {@render roles(subcommittee)}
        {/if}
    {/each}
</Reading>

<style>
    dl { margin-top: 16px; }
    dl div { display: grid; gap: 0 24px; padding-block: 10px; border-top: 1px solid var(--hair); }
    dl div + div { margin-top: 0; }
    dt { font-size: .9375rem; line-height: 1.75rem; color: var(--ink-3); }
    dd { line-height: 1.75rem; color: var(--ink); }
    img { width: 100%; height: auto; margin-block: 20px 24px; }
    @media (min-width: 640px) { dl div { grid-template-columns: 200px 1fr; } }
</style>

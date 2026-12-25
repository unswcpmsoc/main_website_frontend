<script lang="ts">
    import CaretDown from 'phosphor-svelte/lib/CaretDown'
    interface Sponsor {
        name: string;
        logo: string;
        logo_css?: string;
        text_p1: string;
        href: string;
    }

    let { sponsors } = $props<{ sponsors: Sponsor[] }>();
</script>

{#snippet logo(sponsor: Sponsor)}
    <span class="tile"><img src={sponsor.logo} alt={sponsor.name} class={sponsor.logo_css ?? ''} /></span>
{/snippet}

<ul class="sponsors" class:brief={!sponsors.some((s: Sponsor) => s.text_p1.trim())}>
    {#each sponsors as sponsor (sponsor.name)}
        <li>
            {#if sponsor.href}
                <a href={sponsor.href} target="_blank" rel="noopener noreferrer" class="block">{@render logo(sponsor)}</a>
            {:else}
                {@render logo(sponsor)}
            {/if}
            {#if sponsor.text_p1.trim()}
                <details>
                    <summary aria-label={sponsor.name}><CaretDown size={16} /></summary>
                    <div class="about">{@html sponsor.text_p1}</div>
                </details>
            {/if}
        </li>
    {/each}
</ul>

<style>
    .sponsors { list-style: none; padding: 0; display: grid; gap: 40px 24px; margin-top: 24px; align-items: start; }
    @media (min-width: 640px) { .sponsors { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 1024px) { .sponsors { grid-template-columns: repeat(3, 1fr); } }
    li { margin: 0 !important; padding: 0 !important; }
    /* the logos are drawn for white, so they keep a white ground in both themes */
    .tile { display: grid; place-items: center; height: 168px; padding: 0 40px; border-radius: 12px; background: #fff; overflow: hidden; }
    .tile img { max-height: 56px; max-width: 100%; object-fit: contain; border-radius: 0; }
    .brief .tile { height: 136px; }
    :global([data-theme='dark']) .tile { background: #e8edef; }
    summary { display: grid; place-items: center; height: 40px; list-style: none; cursor: pointer; font-size: .9375rem; color: var(--ink-3); transition: color .16s var(--ease); }
    summary:hover, details[open] summary { color: var(--ink); }
    summary::-webkit-details-marker { display: none; }
    summary :global(svg) { transition: transform .18s var(--ease); }
    details[open] summary :global(svg) { transform: rotate(180deg); }
    .about { margin-top: 12px; font-size: .9375rem; display: grid; gap: 12px; }
</style>

<script lang="ts">
    interface Sponsor {
        name: string;
        logo: string;
        logoClass?: string;
        description: string;
        href: string;
    }

    let { sponsors }: { sponsors: Sponsor[] } = $props();
</script>

{#snippet logo(sponsor: Sponsor)}
    <img src={sponsor.logo} alt={sponsor.name} class={sponsor.logoClass ?? ''} />
{/snippet}

<!-- With a mouse, a sponsor opens while it is pointed at or holds the keyboard's focus. Touch screens show every text. -->
<ul class="sponsors">
    {#each sponsors as sponsor (sponsor.name)}
        {@const description = sponsor.description.trim()}
        <li class:opens={description}>
            {#if sponsor.href}
                <a href={sponsor.href} target="_blank" rel="noopener noreferrer" class="logo">{@render logo(sponsor)}</a>
            {:else}
                <span class="logo">{@render logo(sponsor)}</span>
            {/if}
            {#if description}
                <div class="drawer"><div class="clip"><div class="description">{@html description}</div></div></div>
            {/if}
        </li>
    {/each}
</ul>

<style>
    .sponsors { list-style: none; padding: 0; display: grid; gap: 24px; margin-top: 24px; align-items: start; --slide: .9s cubic-bezier(.4, 0, .2, 1); }
    @media (min-width: 640px) { .sponsors { grid-template-columns: repeat(2, 1fr); } }
    @media (min-width: 1024px) { .sponsors { grid-template-columns: repeat(3, 1fr); } }
    /* the logos are drawn for white, so a card keeps a light ground and dark words in both themes */
    li { position: relative; margin: 0 !important; padding: 0 !important; border-radius: 12px; overflow: hidden; background: #fff; box-shadow: inset 0 0 0 1px rgb(13 34 48 / .09); color: #33474f; }
    :global([data-theme='dark']) li { background: #e8edef; }
    li::before { content: ''; position: absolute; inset: 0 0 auto; height: 4px; background: #2b7fd4; transform: scaleX(0); transform-origin: left; transition: transform var(--slide); }
    .logo { display: grid; place-items: center; height: 136px; padding: 0 40px; }
    .logo img { max-height: 56px; max-width: 100%; object-fit: contain; border-radius: 0; }
    .drawer { display: grid; grid-template-rows: 1fr; }
    .clip { min-height: 0; overflow: hidden; }
    .description { padding: 0 24px 28px; font-size: .9375rem; line-height: 1.6; display: grid; gap: 12px; }
    .description :global(p) { margin: 0; color: inherit; }
    .description :global(a) { color: #1a6b90 !important; }

    @media (hover: hover) and (min-width: 640px) {
        .logo { height: 168px; }
        /* opening and closing take the same time, so a card stays under the mouse while the one above it closes */
        .opens .logo { transition: height var(--slide) !important; } /* the text links of the page have a transition of their own */
        .opens .drawer { grid-template-rows: 0fr; transition: grid-template-rows var(--slide); }
        .opens .description { opacity: 0; transition: opacity .45s ease-out; }
        .opens:is(:hover, :has(:focus-visible)) .logo { height: 120px; }
        .opens:is(:hover, :has(:focus-visible)) .drawer { grid-template-rows: 1fr; }
        .opens:is(:hover, :has(:focus-visible)) .description { opacity: 1; transition: opacity .6s .25s ease-out; }
        .opens:is(:hover, :has(:focus-visible))::before { transform: none; }
    }
    @media (prefers-reduced-motion: reduce) {
        li::before, .opens .logo, .opens .drawer, .opens .description { transition: none !important; }
    }
</style>

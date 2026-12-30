<script lang="ts">
    import discord from '$lib/assets/navigation/Discord_Logo.svg'
    import facebook from '$lib/assets/navigation/Facebook_Logo.svg'
    import instagram from '$lib/assets/navigation/Instagram_Logo.svg'
    import { DISCORD, FACEBOOK, INSTAGRAM } from './links'

    // The society's channels as icons; they take the colour of the text around them.
    let { size = 22, class: extraClass = '' }: { size?: number; class?: string } = $props()
    const channels = [
        { title: 'Discord', href: DISCORD, icon: discord },
        { title: 'Facebook', href: FACEBOOK, icon: facebook },
        { title: 'Instagram', href: INSTAGRAM, icon: instagram }
    ]
</script>

<ul class="flex items-center {extraClass}">
    {#each channels as { title, href, icon } (title)}
        <li>
            <a {href} class="icon" target="_blank" rel="noreferrer noopener" aria-label={title} {title}>
                <span style:width="{size}px" style:height="{size}px" style:mask-image={`url("${icon}")`}></span>
            </a>
        </li>
    {/each}
</ul>

<style>
    a { color: var(--ink); }
    a:focus-visible { color: var(--accent); }
    @media (hover: hover) { a:hover { color: var(--accent); } }
    /* The file is a stencil, so that the icon can change its colour */
    span { display: block; background: currentColor; mask: center / contain no-repeat; }
    @media (forced-colors: active) { span { forced-color-adjust: none; background: LinkText; } }
</style>

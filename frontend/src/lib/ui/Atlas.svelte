<script lang="ts">
    import Figure from '$lib/figure/Figure.svelte'
    import type { FigureName } from '$lib/figure/figures'
    import { menus } from './links'

    // Every page of the site beside one figure, which turns into the figure of the page you point at.
    const pages = menus.flatMap((menu) => menu.items)
    let name = $state<FigureName>(pages[0].figure)
</script>

<div class="atlas">
    <div class="stage"><Figure {name} class="big" /></div>
    <div class="menus">
        {#each menus as menu (menu.title)}
            <div>
                <p class="text-sm text-ink-3">{menu.title}</p>
                <ul>
                    {#each menu.items as item (item.href)}
                        <li>
                            <a href={item.href} class:on={name === item.figure} onpointerenter={() => (name = item.figure)} onfocus={() => (name = item.figure)}>
                                <span class="block text-xl tracking-[-.01em]">{item.title}</span>
                                <span class="block text-[.9375rem] text-ink-3">{item.what}</span>
                            </a>
                        </li>
                    {/each}
                </ul>
            </div>
        {/each}
    </div>
</div>

<style>
    .atlas { display: grid; gap: 48px; }
    .stage :global(.big) { display: block; width: 100%; height: 360px; }
    .menus { display: grid; gap: 40px; }
    ul { margin-top: 8px; border-top: 1px solid var(--hair); }
    li { border-bottom: 1px solid var(--hair); }
    a { display: block; padding: 14px 0; transition: transform .24s var(--ease); }
    @media (min-width: 1024px) {
        .atlas { grid-template-columns: 1.15fr 1fr; gap: 80px; }
        .stage { position: sticky; top: 104px; height: min(640px, calc(100svh - 136px)); }
        .stage :global(.big) { height: 100%; }
        a.on { transform: translateX(12px); }
        a.on > :first-child { color: var(--accent); }
    }
</style>

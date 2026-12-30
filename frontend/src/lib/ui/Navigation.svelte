<script lang="ts">
    import { afterNavigate } from '$app/navigation'
    import { page } from '$app/state'
    import { NavigationMenu } from 'bits-ui'
    import CaretDown from 'phosphor-svelte/lib/CaretDown'
    import List from 'phosphor-svelte/lib/List'
    import X from 'phosphor-svelte/lib/X'
    import { fly } from 'svelte/transition'
    import Figure from '$lib/figure/Figure.svelte'
    import type { FigureName } from '$lib/figure/figures'
    import { motion } from '$lib/motion.svelte'
    import Logo from './Logo.svelte'
    import Socials from './Socials.svelte'
    import ThemeButton from './ThemeButton.svelte'
    import { menus } from './links'

    let open = $state(false)
    let header: HTMLElement
    let opener: HTMLButtonElement
    let above = $state(72) // what stands above the phone's menu: the header, and the announcement if it is in sight
    const toggle = () => {
        above = header.getBoundingClientRect().top + 72
        open = !open
    }
    // the phone's menu lies over the page: what is below it holds still and cannot be reached until it closes
    $effect(() => {
        if (!open) return
        const below = document.querySelectorAll<HTMLElement>('main, footer')
        const wide = matchMedia('(min-width: 768px)')
        const close = () => (open = false)
        const key = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return
            close()
            opener.focus()
        }
        document.documentElement.style.overflow = 'hidden'
        below.forEach((part) => (part.inert = true))
        addEventListener('keydown', key)
        wide.addEventListener('change', close)
        return () => {
            document.documentElement.style.overflow = ''
            below.forEach((part) => (part.inert = false))
            removeEventListener('keydown', key)
            wide.removeEventListener('change', close)
        }
    })
    let shown = $state<FigureName>('attractor') // the figure of the page pointed at in an open menu
    // a soft plate glides from one entry of the menu bar to the next
    let bar: HTMLElement
    let plate = $state({ left: 0, right: 0, on: false })
    const glide = (e: PointerEvent) => {
        const row = (e.target as HTMLElement).closest<HTMLElement>('.nav-row')
        if (!row) return
        const [a, b] = [row.getBoundingClientRect(), bar.getBoundingClientRect()]
        plate = { left: a.left - b.left, right: b.right - a.right, on: true }
        const menu = menus.find((m) => row.textContent?.includes(m.title))
        if (menu) shown = (menu.items.find((item) => page.url.pathname.startsWith(item.href)) ?? menu.items[0]).figure
    }
    afterNavigate(() => (open = false))

    const here = (items: { href: string }[]) => items.some((item) => !item.href.includes('#') && page.url.pathname.startsWith(item.href))
</script>

<header bind:this={header} class="site-header">
    <div class="wrap flex h-18 items-center justify-between">
        <a href="/" class="-ml-1 block"><Logo /></a>

        <div class="hidden items-center gap-2 md:flex">
            <div bind:this={bar} class="relative" role="presentation" onpointerover={glide} onpointerleave={() => (plate.on = false)}>
            <span class="plate" class:on={plate.on} style="clip-path: inset(0 {plate.right}px 0 {plate.left}px round 8px)"></span>
            <NavigationMenu.Root class="relative">
                <NavigationMenu.List class="flex items-center gap-1">
                    <NavigationMenu.Item>
                        <NavigationMenu.Link href="/" class="nav-row" data-here={page.url.pathname === '/'}>Home</NavigationMenu.Link>
                    </NavigationMenu.Item>
                    {#each menus as menu (menu.title)}
                        <NavigationMenu.Item value={menu.title} class="relative" openOnHover>
                            <NavigationMenu.Trigger class="nav-row" data-here={here(menu.items)}>
                                {menu.title}
                                <CaretDown size={12} class="caret" aria-hidden="true" />
                            </NavigationMenu.Trigger>
                            <NavigationMenu.Content class="nav-panel">
                                <div class="nav-figure"><Figure name={shown} class="h-full w-full" /></div>
                                <ul>
                                    {#each menu.items as item (item.href)}
                                        <li onpointerenter={() => (shown = item.figure)} onfocusin={() => (shown = item.figure)}>
                                            <NavigationMenu.Link href={item.href} class="nav-item">
                                                <span class="block text-ink">{item.title}</span>
                                                <span class="block text-sm text-ink-3">{item.what}</span>
                                            </NavigationMenu.Link>
                                        </li>
                                    {/each}
                                </ul>
                            </NavigationMenu.Content>
                        </NavigationMenu.Item>
                    {/each}
                </NavigationMenu.List>
            </NavigationMenu.Root>
            </div>
            <ThemeButton />
            <span class="h-5 w-px bg-[color-mix(in_srgb,var(--ink)_22%,transparent)]" aria-hidden="true"></span>
            <Socials class="-mr-[9px]" />
        </div>

        <div class="-mr-2 flex items-center gap-1 md:hidden">
            <ThemeButton />
            <button bind:this={opener} type="button" class="icon" onclick={toggle} aria-label="Toggle Menu" aria-expanded={open}>
                {#if open}<X size={22} />{:else}<List size={22} />{/if}
            </button>
        </div>
    </div>

    {#if open}
        <nav transition:fly={{ y: motion.on ? -8 : 0, duration: 200 }} class="sheet wrap pb-8 md:hidden" style:height="calc(100svh - {above}px)" aria-label="Main">
            <a href="/" onclick={() => (open = false)} class="block py-2 text-lg">Home</a>
            {#each menus as menu (menu.title)}
                <p class="mt-6 text-sm text-ink-3">{menu.title}</p>
                <ul class="mt-1">
                    {#each menu.items as item (item.href)}
                        <li><a href={item.href} onclick={() => (open = false)} class="block py-2 text-lg">{item.title}</a></li>
                    {/each}
                </ul>
            {/each}
            <Socials size={26} class="-ml-[7px] mt-8 gap-3" />
        </nav>
    {/if}
</header>

<style>
    .site-header { position: sticky; top: 0; z-index: 40; }
    /* the page passes under the header at a clean line */
    .site-header::before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(16px); }
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) { .site-header::before { background: var(--bg); backdrop-filter: none; } }
    .sheet { position: absolute; inset: 72px 0 auto; overflow-y: auto; overscroll-behavior: contain; background: var(--bg); }
    .plate { position: absolute; inset: 0 0 auto; height: 36px; background: var(--raised); opacity: 0; transition: clip-path .28s var(--ease), opacity .16s var(--ease); }
    .plate.on { opacity: 1; }
    :global(.nav-row) { position: relative; display: flex; align-items: center; gap: 6px; height: 36px; padding-inline: 12px; border-radius: 8px; font-size: .9375rem; white-space: nowrap; color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    @media (max-width: 860px) { :global(.nav-row) { padding-inline: 7px; } }
    :global(.nav-row:hover), :global(.nav-row[data-state='open']), :global(.nav-row[data-here='true']) { color: var(--ink); }
    :global(.nav-row:focus-visible) { background: var(--raised); color: var(--ink); }
    :global(.nav-row .caret) { color: var(--ink-3); transition: transform .18s var(--ease); }
    :global(.nav-row[data-state='open'] .caret) { transform: rotate(180deg); }
    :global(.nav-panel) { position: absolute; right: 0; top: calc(100% + 8px); width: 304px; padding: 8px; display: grid; border-radius: 14px; background: var(--face); box-shadow: var(--float); transform-origin: calc(100% - 48px) 0; animation: open .18s var(--ease); }
    .nav-figure { display: none; }
    @media (min-width: 1080px) { :global(.nav-panel) { width: 544px; grid-template-columns: 224px 1fr; gap: 8px; } .nav-figure { display: block; min-height: 208px; border-radius: 6px; background: color-mix(in srgb, var(--raised) 55%, transparent); overflow: hidden; } }
    :global(.nav-panel[data-state='closed']) { animation: close .12s var(--ease) forwards; }
    :global(.nav-item) { display: block; padding: 8px 12px; border-radius: 6px; font-size: .9375rem; transition: background-color .16s var(--ease); }
    :global(.nav-item:hover), :global(.nav-item:focus-visible) { background: var(--raised); }
    @keyframes -global-open { from { opacity: 0; transform: translateY(-6px) scale(.98); } }
    @keyframes -global-close { to { opacity: 0; transform: translateY(-4px) scale(.98); } }
    @media (prefers-reduced-motion: reduce) {
        .plate { transition: opacity .16s; }
        @keyframes -global-open { from { opacity: 0; } }
        @keyframes -global-close { to { opacity: 0; } }
    }
</style>

<script lang="ts">
    import CPMSOC_Logo from '$lib/assets/CPMSoc_Logo_With_Text_Baked.svg';
    import { navItems, socialLinks } from '$lib/navigation';
    import { NavigationMenu } from 'bits-ui';
    import CaretDown from 'phosphor-svelte/lib/CaretDown';
    import List from 'phosphor-svelte/lib/List';
    import X from 'phosphor-svelte/lib/X';
    import { slide } from 'svelte/transition';

    let mobileMenuOpen = $state(false);

    const topItemClass =
        'group inline-flex h-8 w-max items-center justify-center rounded-[7px] bg-transparent px-3 lg:px-4 py-2 text-sm font-semibold transition-colors hover:bg-white hover:text-accent-foreground focus-visible:bg-muted focus-visible:text-accent-foreground focus-visible:outline-hidden data-[state=open]:bg-white data-[state=open]:shadow-mini dark:hover:bg-muted dark:data-[state=open]:bg-muted disabled:pointer-events-none disabled:opacity-50';
</script>

{#snippet SocialIcons(iconClass: string)}
    {#each socialLinks as social (social.name)}
        <a
            href={social.href}
            target="_blank"
            rel="noreferrer noopener"
            class="transition-opacity hover:opacity-70"
        >
            <img src={social.icon} alt={social.name} class={iconClass} />
        </a>
    {/each}
{/snippet}

<nav class="relative z-100 flex w-full items-center justify-between bg-[#f8f8f8] py-2 font-mono">
    <div class="flex flex-row items-center justify-center shrink-0">
        <a href="/" class="px-2 md:px-12">
            <img src={CPMSOC_Logo} alt="CPMSoc Logo for main header component" class="h-14" />
        </a>
    </div>

    <div class="hidden md:flex items-center pr-8">
        <NavigationMenu.Root class="relative z-10 flex justify-center">
            <NavigationMenu.List class="group flex list-none items-center justify-center p-1">
                {#each navItems as entry (entry.title)}
                    {#if 'href' in entry}
                        <NavigationMenu.Item>
                            <NavigationMenu.Link class={topItemClass} href={entry.href}>
                                {entry.title}
                            </NavigationMenu.Link>
                        </NavigationMenu.Item>
                    {:else}
                        <NavigationMenu.Item value={entry.title.toLowerCase()}>
                            <NavigationMenu.Trigger class={topItemClass}>
                                {entry.title}
                                <CaretDown
                                    class="relative top-[1px] ml-1 size-3 transition-transform duration-200 group-data-[state=open]:rotate-180"
                                    aria-hidden="true"
                                />
                            </NavigationMenu.Trigger>
                            <NavigationMenu.Content
                                class="data-[motion=from-end]:animate-enter-from-right data-[motion=from-start]:animate-enter-from-left data-[motion=to-end]:animate-exit-to-right data-[motion=to-start]:animate-exit-to-left absolute left-0 top-0 w-full sm:w-auto"
                            >
                                <ul
                                    class="grid gap-3 p-4 {entry.items.length > 4
                                        ? 'w-[560px] grid-cols-2'
                                        : 'w-[400px]'}"
                                >
                                    {#each entry.items as item (item.href)}
                                        <li>
                                            <NavigationMenu.Link
                                                class="hover:bg-muted hover:text-accent-foreground focus:bg-muted focus:text-accent-foreground outline-hidden block select-none space-y-1 rounded-md p-3 leading-none no-underline transition-colors"
                                                href={item.href}
                                            >
                                                <div class="text-sm font-semibold leading-none">{item.title}</div>
                                                {#if item.description}
                                                    <p class="text-muted-foreground line-clamp-2 text-sm leading-snug">
                                                        {item.description}
                                                    </p>
                                                {/if}
                                            </NavigationMenu.Link>
                                        </li>
                                    {/each}
                                </ul>
                            </NavigationMenu.Content>
                        </NavigationMenu.Item>
                    {/if}
                {/each}

                <NavigationMenu.Indicator
                    class="data-[state=hidden]:animate-fade-out data-[state=visible]:animate-fade-in top-full z-10 flex h-2.5 items-end justify-center overflow-hidden opacity-100 transition-[all,transform_250ms_ease] duration-200 data-[state=hidden]:opacity-0"
                >
                    <div class="bg-border relative top-[70%] size-2.5 rotate-[45deg] rounded-tl-[2px]"></div>
                </NavigationMenu.Indicator>
            </NavigationMenu.List>

            <div class="perspective-[2000px] absolute right-0 top-full flex justify-end">
                <NavigationMenu.Viewport
                    class="text-popover-foreground bg-background data-[state=closed]:animate-scale-out data-[state=open]:animate-scale-in relative mt-2.5 h-[var(--bits-navigation-menu-viewport-height)] w-full shrink-0 origin-[top_center] overflow-hidden rounded-md border shadow-lg transition-[width,_height] duration-200 sm:w-[var(--bits-navigation-menu-viewport-width)]"
                />
            </div>
        </NavigationMenu.Root>

        <div class="flex flex-row items-center justify-center gap-3 border-l border-gray-300 pl-6 shrink-0">
            {@render SocialIcons('size-6')}
        </div>
    </div>

    <div class="md:hidden flex items-center pr-4">
        <button
            onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
            class="p-2 text-foreground focus:outline-none"
            aria-label="Toggle Menu"
        >
            {#if mobileMenuOpen}
                <X size={28} class="hover:cursor-pointer" />
            {:else}
                <List size={28} class="hover:cursor-pointer" />
            {/if}
        </button>
    </div>

    {#if mobileMenuOpen}
        <div
            transition:slide={{ duration: 200 }}
            class="absolute top-full left-0 w-full bg-[#f8f8f8] border-b border-gray-200 shadow-xl flex flex-col p-6 gap-2 md:hidden z-40 max-h-[85vh] overflow-y-auto"
        >
            {#each navItems as entry (entry.title)}
                {#if 'href' in entry}
                    <a
                        href={entry.href}
                        class="text-base font-semibold py-2 hover:text-accent-foreground"
                        onclick={() => (mobileMenuOpen = false)}
                    >
                        {entry.title}
                    </a>
                {:else}
                    <details class="group">
                        <summary class="flex justify-between items-center text-base font-semibold py-2 cursor-pointer list-none text-foreground outline-none">
                            {entry.title}
                            <CaretDown class="transition-transform duration-200 group-open:rotate-180" size={16} />
                        </summary>
                        <div class="pl-4 flex flex-col gap-2 mt-1 border-l-2 border-gray-200 ml-1">
                            {#each entry.items as item (item.href)}
                                <a
                                    href={item.href}
                                    class="py-1 text-sm text-muted-foreground hover:text-foreground"
                                    onclick={() => (mobileMenuOpen = false)}
                                >
                                    {item.title}
                                </a>
                            {/each}
                        </div>
                    </details>
                {/if}
            {/each}

            <div class="flex flex-row items-center gap-6 mt-6 pt-6 border-t border-gray-200">
                {@render SocialIcons('size-8')}
            </div>
        </div>
    {/if}
</nav>

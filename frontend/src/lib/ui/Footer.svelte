<script lang="ts">
    import CPMSOC_Logo from '$lib/assets/CPMSoc_Logo_With_Text_Baked.svg';
    import { navItems, socialLinks } from '$lib/navigation';
</script>

<footer class="w-full bg-[#f8f8f8] text-black font-mono pt-8 pb-8 px-6 md:px-10">

    <div class="w-full h-px bg-black/20 mb-8"></div>

    <div class="flex flex-col lg:flex-row justify-between lg:gap-8 mb-8 px-10">

        <div class="flex flex-col gap-6 shrink-0 justify-center items-center">
            <a href="/" class="block">
                <img src={CPMSOC_Logo} alt="CPMSoc Logo" class="h-16 w-auto object-contain" />
            </a>

            <div class="flex items-center gap-4">
                {#each socialLinks as social (social.name)}
                    <a
                        href={social.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="hover:opacity-70 transition-opacity"
                    >
                        <img src={social.icon} alt={social.name} class="size-8" />
                    </a>
                {/each}
            </div>
        </div>

        <div class="flex flex-col lg:flex-row gap-8 lg:gap-20 w-full lg:w-auto">
            {#each navItems as entry (entry.title)}
                {#if 'href' in entry}
                    <div class="flex flex-col">
                        <a href={entry.href} class="hidden lg:block text-lg font-bold hover:underline">
                            {entry.title}
                        </a>
                    </div>
                {:else}
                    <div class="hidden lg:block flex-col border-b border-black/10 lg:border-none">
                        <div class="hidden lg:block">
                            <h3 class="text-lg font-bold mb-4">{entry.title}</h3>
                            <ul class="flex flex-col gap-3">
                                {#each entry.items as link (link.href)}
                                    <li>
                                        <a href={link.href} class="hover:underline opacity-80 hover:opacity-100 transition-opacity">
                                            {link.title}
                                        </a>
                                    </li>
                                {/each}
                            </ul>
                        </div>
                    </div>
                {/if}
            {/each}
        </div>
    </div>

    <div class="w-full h-px bg-black/20 mb-8"></div>

    <div class="text-center text-xs opacity-60 space-y-1">
        <p>Website by CPMSoc Infrastructure. See credits <a href="/credits" class="hover:underline"> here</a>.</p>
        <p class="mt-2">© 2026 UNSW Competitive Programming and Mathematics Society</p>
    </div>
</footer>

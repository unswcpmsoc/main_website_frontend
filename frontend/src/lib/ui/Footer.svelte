<script lang="ts">
    import CPMSOC_Logo from '$lib/assets/CPMSoc_Logo_With_Text_Light.svg';
    import DiscordLogo from '$lib/assets/navigation/Discord_Logo.svg';
    import FacebookLogo from '$lib/assets/navigation/Facebook_Logo.svg';
    import InstagramLogo from '$lib/assets/navigation/Instagram_Logo.svg';

    import { motion } from '$lib/scenes/motion.svelte';

    const links = [
        {
            title: "Resources",
            items: [
                { name: "Blog", href: "/blog" },
                { name: "CP101", href: "/cp101" },
                { name: "CM101", href: "/cm101" }
            ]
        },
        {
            title: "Competitions",
            items: [
                { name: "Workshops", href: "/workshops" },
                { name: "Competitions", href: "/competitions" }
            ]
        },
        {
            title: "About Us",
            items: [
                { name: "Contact", href: "/contact" },
                { name: "Constitution", href: "/constitution" },
                { name: "Grievances", href: "/grievances" },
                { name: "Sponsors", href: "/sponsors" }
            ]
        }
    ];
</script>

<footer class="w-full bg-night text-cream font-mono pt-14 pb-8 px-6 md:px-10">

    <div class="flex flex-col lg:flex-row justify-between lg:gap-8 mb-10 md:px-6">

        <div class="flex flex-col gap-6 shrink-0 justify-center items-center">
            <a href="/" class="block">
                <img src={CPMSOC_Logo} alt="CPMSoc Logo" class="h-16 w-auto object-contain" />
            </a>

            <div class="flex items-center gap-4">
                <a href="https://www.facebook.com/CPMSoc/" target="_blank" rel="noreferrer" class="hover:opacity-70 transition-opacity">
                    <img src={FacebookLogo} alt="Facebook" class="invert size-8" />
                </a>
                <a href="https://www.instagram.com/cpmsoc_unsw/" target="_blank" rel="noreferrer" class="hover:opacity-70 transition-opacity">
                    <img src={InstagramLogo} alt="Instagram" class="invert size-8" />
                </a>
                <a href="https://discord.com/invite/9uxgxHY3pP" target="_blank" rel="noreferrer" class="hover:opacity-70 transition-opacity">
                    <img src={DiscordLogo} alt="Discord" class="invert size-8" />
                </a>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-8 mt-10 lg:mt-0 lg:flex lg:flex-row lg:gap-20 w-full lg:w-auto">

            <div class="flex flex-col">
                <a href="/" class="text-lg font-bold hover:underline">Home</a>
            </div>

            {#each links as column}
                <div class="flex-col">

                    <div>
                        <h3 class="text-lg font-bold mb-4">{column.title}</h3>
                        <ul class="flex flex-col gap-3">
                            {#each column.items as link}
                                <li>
                                    <a href={link.href} class="hover:underline opacity-80 hover:opacity-100 transition-opacity">
                                        {link.name}
                                    </a>
                                </li>
                            {/each}
                        </ul>
                    </div>
                </div>
            {/each}
        </div>
    </div>

    <div class="w-full h-px bg-cream/20 mb-8"></div>

    <div class="mb-8 flex justify-center">
        <button type="button" onclick={() => motion.toggle()} aria-pressed={!motion.on} class="key key-line text-xs!">
            {motion.on ? 'Pause the animations' : 'Play the animations'}
        </button>
    </div>

    <div class="text-center text-xs text-cream/70 space-y-1">
        <p>Website by CPMSoc Infrastructure. See credits <a href="/credits" class="hover:underline"> here</a>.</p>
        <p class="mt-2">© 2026 UNSW Competitive Programming and Mathematics Society</p>
    </div>
</footer>
<script lang="ts">
    import { motion } from '$lib/motion.svelte'
    import Logo from './Logo.svelte'
    import { DISCORD, FACEBOOK, INSTAGRAM, menus } from './links'
</script>

<footer class="wrap pb-12 pt-32 text-[.9375rem] text-ink-2">
    <div class="grid gap-12 md:grid-cols-[1fr_auto]">
        <div><a href="/" class="-ml-1 inline-block"><Logo /></a></div>
        <div class="grid grid-cols-2 gap-x-16 gap-y-12 sm:grid-cols-4">
            {#each menus as menu (menu.title)}
                <div>
                    <p class="text-ink-3">{menu.title}</p>
                    <ul class="mt-3 space-y-2">
                        {#each menu.items as item (item.href)}
                            <li><a href={item.href} class="transition-colors hover:text-ink">{item.title}</a></li>
                        {/each}
                    </ul>
                </div>
            {/each}
            <div>
                <p class="text-ink-3">Follow</p>
                <ul class="mt-3 space-y-2">
                    <li><a href={DISCORD} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Discord</a></li>
                    <li><a href={FACEBOOK} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Facebook</a></li>
                    <li><a href={INSTAGRAM} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Instagram</a></li>
                </ul>
            </div>
        </div>
    </div>
    <div class="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm text-ink-3">
        <p>© 2026 UNSW Competitive Programming and Mathematics Society</p>
        <p class="flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" class="cursor-pointer transition-colors hover:text-ink" onclick={() => motion.toggle()}>{motion.on ? 'Pause animations' : 'Play animations'}</button>
            <span>Website by CPMSoc Infrastructure, <a href="/credits" class="link">credits</a></span>
        </p>
    </div>
</footer>

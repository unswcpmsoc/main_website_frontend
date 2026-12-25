<script lang="ts">
    import Pause from 'phosphor-svelte/lib/Pause'
    import Play from 'phosphor-svelte/lib/Play'
    import { motion } from '$lib/motion.svelte'
    import BitName from './BitName.svelte'
    import Logo from './Logo.svelte'
    import { DISCORD, FACEBOOK, INSTAGRAM, footer } from './links'
</script>

<footer class="wrap pb-8 pt-32 text-[.9375rem] text-ink-2">
    <div class="grid gap-12 md:grid-cols-[1fr_auto]">
        <div>
            <a href="/" class="-ml-1 inline-block"><Logo /></a>
            <ul class="mt-6 flex gap-6">
                <li><a href={FACEBOOK} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Facebook</a></li>
                <li><a href={INSTAGRAM} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Instagram</a></li>
                <li><a href={DISCORD} target="_blank" rel="noreferrer noopener" class="transition-colors hover:text-ink">Discord</a></li>
            </ul>
        </div>
        <div class="grid grid-cols-2 gap-x-16 gap-y-12 sm:grid-cols-4">
            <div><a href="/" class="transition-colors hover:text-ink">Home</a></div>
            {#each footer as column (column.title)}
                <div>
                    <p class="text-ink-3">{column.title}</p>
                    <ul class="mt-3 space-y-2">
                        {#each column.items as item (item.href)}
                            <li><a href={item.href} class="transition-colors hover:text-ink">{item.title}</a></li>
                        {/each}
                    </ul>
                </div>
            {/each}
        </div>
    </div>
    <div class="mt-20 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm text-ink-3">
        <p>Website by CPMSoc Infrastructure. See credits <a href="/credits" class="link">here</a>.</p>
        <div class="flex items-center gap-3">
            <p>© 2026 UNSW Competitive Programming and Mathematics Society</p>
            <button type="button" class="-m-2 cursor-pointer p-2 transition-colors hover:text-ink" onclick={() => motion.toggle()} aria-label={motion.on ? 'Pause animations' : 'Play animations'}>
                {#if motion.on}<Pause size={16} />{:else}<Play size={16} />{/if}
            </button>
        </div>
    </div>
</footer>
<div class="overflow-hidden pb-8"><BitName /></div>

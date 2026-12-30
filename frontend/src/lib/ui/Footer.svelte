<script lang="ts">
    import BitName from './BitName.svelte'
    import Logo from './Logo.svelte'
    import Socials from './Socials.svelte'
    import { footer } from './links'
</script>

<footer class="wrap pb-8 pt-32 text-[.9375rem] text-ink-2">
    <div class="grid gap-12 md:grid-cols-[1fr_auto]">
        <div>
            <a href="/" class="-ml-1 inline-block"><Logo /></a>
            <Socials class="-ml-[9px] mt-4" />
        </div>
        <!-- one row of four; on a phone the columns are only as wide as their words, and the very smallest take two rows -->
        <div class="flex flex-wrap justify-between gap-x-3 gap-y-10 text-sm max-[359px]:grid max-[359px]:grid-cols-2 min-[440px]:text-[.9375rem] sm:grid sm:grid-cols-4 sm:gap-x-16">
            <div><a href="/" class="-my-1 block py-1 transition-colors hover:text-ink focus-visible:text-ink">Home</a></div>
            {#each footer as column (column.title)}
                <div>
                    <p class="text-ink-3">{column.title}</p>
                    <ul class="mt-2">
                        {#each column.items as item (item.href)}
                            <li><a href={item.href} class="block py-1 transition-colors hover:text-ink focus-visible:text-ink pointer-coarse:py-2">{item.title}</a></li>
                        {/each}
                    </ul>
                </div>
            {/each}
        </div>
    </div>
</footer>
<div class="overflow-hidden pb-8"><BitName /></div>

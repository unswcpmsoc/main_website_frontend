<script lang="ts">
    import X from 'phosphor-svelte/lib/X';
    import { announcement } from '$lib/announcement';

    // Closing it is not remembered: it is back on every load of the page.
    let dismissed = $state(false);
</script>

{#if announcement && !dismissed}
    <div class="relative z-30 text-sm text-ink-2">
        <div class="wrap flex items-center gap-4 pt-2">
            <a href={announcement.href} class="group min-w-0 flex-1">
                {announcement.message}
                <span class="link ml-2 whitespace-nowrap">{announcement.cta}</span>
            </a>
            <button type="button" onclick={() => (dismissed = true)} aria-label="Dismiss announcement" class="-mr-2 shrink-0 cursor-pointer p-2 text-ink-3 transition-colors hover:text-ink">
                <X size={16} />
            </button>
        </div>
    </div>
{/if}

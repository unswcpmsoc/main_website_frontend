<script lang="ts">
    import { onMount } from 'svelte';
    import X from 'phosphor-svelte/lib/X';
    import { announcement } from '$lib/announcement';

    // Keyed by the message text, so editing the wording shows the banner again
    // to people who dismissed the previous one.
    const dismissKey = announcement ? `cpmsoc-banner-dismissed:${announcement.message}` : '';

    let dismissed = $state(false);

    onMount(() => {
        if (!dismissKey) return;
        try {
            dismissed = localStorage.getItem(dismissKey) === '1';
        } catch {
            dismissed = false;
        }
    });

    function dismiss() {
        dismissed = true;
        if (!dismissKey) return;
        try {
            localStorage.setItem(dismissKey, '1');
        } catch {
            // storage unavailable (private mode) — banner just comes back next visit
        }
    }
</script>

{#if announcement && !dismissed}
    <div class="relative z-30 text-sm text-ink-2">
        <div class="wrap flex items-center gap-4 pt-2">
            <a href={announcement.href} class="group min-w-0 flex-1">
                {announcement.message.replace(' | ', ': ')}
                <span class="link ml-2 whitespace-nowrap">{announcement.cta}</span>
            </a>
            <button type="button" onclick={dismiss} aria-label="Dismiss announcement" class="-mr-2 shrink-0 cursor-pointer p-2 text-ink-3 transition-colors hover:text-ink">
                <X size={16} />
            </button>
        </div>
    </div>
{/if}

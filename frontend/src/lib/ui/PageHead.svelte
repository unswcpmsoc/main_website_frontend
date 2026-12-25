<script lang="ts">
    import type { Snippet } from 'svelte'

    // The title of a page, with a few words under it where there are any.
    interface Props {
        title: string
        children?: Snippet
    }
    let { title, children }: Props = $props()
</script>

<div class="wrap head">
    <div class="min-w-0">
        <h1 class="display" class:long={title.length > 28}>{title}</h1>
        {#if children}<div class="lede mt-6">{@render children()}</div>{/if}
    </div>
</div>

<style>
    .head { display: flex; align-items: center; justify-content: space-between; gap: 32px; padding-block: 64px 56px; }
    h1 { max-width: 15ch; }
    .long { max-width: 20ch; font-size: clamp(2.25rem, 4.4vw, 3.5rem); }
    @media (min-width: 768px) { .head { padding-block: 104px 80px; } }
</style>

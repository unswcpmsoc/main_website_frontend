<script lang="ts">
    import { onMount, type Snippet } from 'svelte'

    // The body of a page. Longer pages list their headings at the side on wide screens.
    let { children, wide = false }: { children: Snippet; wide?: boolean } = $props()

    let content: HTMLElement
    let stops = $state<{ id: string; text: string }[]>([])
    let at = $state(0)

    onMount(() => {
        let heads: HTMLElement[] = []
        const measure = () => {
            // at the very end the last part is the current one, however short it is
            const end = content.getBoundingClientRect().bottom < innerHeight * 0.6
            at = end ? heads.length - 1 : Math.max(0, heads.findLastIndex((head) => head.getBoundingClientRect().top < 160))
        }
        const collect = () => {
            heads = [...content.querySelectorAll<HTMLElement>('h2')]
            const used = new Set<string>()
            stops = heads.map((head, i) => {
                const text = (head.textContent ?? '').trim()
                let id = head.id || text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `part-${i}`
                while (used.has(id)) id += '-'
                used.add(id)
                head.id = id
                return { id, text }
            })
            measure()
        }
        collect()
        const watcher = new MutationObserver(collect)
        watcher.observe(content, { childList: true, subtree: true })
        addEventListener('scroll', measure, { passive: true })
        return () => {
            watcher.disconnect()
            removeEventListener('scroll', measure)
        }
    })
</script>

<div class="wrap reading" class:railed={stops.length > 2 && !wide}>
    {#if stops.length > 2 && !wide}
        <nav aria-label="On this page">
            <ul>
                {#each stops as stop, i (stop.id)}
                    <li><a href="#{stop.id}" aria-current={i === at ? 'location' : undefined}>{stop.text}</a></li>
                {/each}
            </ul>
        </nav>
    {/if}
    <div bind:this={content} class="text" class:wide>{@render children()}</div>
</div>

<style>
    .reading { position: relative; }
    .text { max-width: 704px; min-width: 0; }
    .wide { max-width: none; }
    nav { display: none; }
    @media (min-width: 1024px) {
        .railed { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 80px; }
        nav { display: block; }
        ul { position: sticky; top: 104px; max-height: calc(100svh - 136px); overflow-y: auto; scrollbar-width: none; }
        a { display: block; padding: 6px 0; font-size: .9375rem; line-height: 1.4; color: var(--ink-3); transition: color .16s var(--ease); }
        a:hover, a:focus-visible, a[aria-current] { color: var(--ink); }
    }
</style>

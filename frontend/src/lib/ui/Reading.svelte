<script lang="ts">
    import { onMount, type Snippet } from 'svelte'

    // The body of a page. Longer pages list their headings at the side on wide screens.
    let { children, wide = false }: { children: Snippet; wide?: boolean } = $props()

    let content: HTMLElement
    let headings = $state<{ id: string; text: string }[]>([])
    let current = $state(0) // the heading that is being read
    const hasContents = $derived(headings.length > 2 && !wide)

    onMount(() => {
        let elements: HTMLElement[] = []
        const findCurrent = () => {
            // at the very end the last part is the current one, however short it is
            const atEnd = content.getBoundingClientRect().bottom < innerHeight * 0.6
            // else the last one that has reached the top of the window, just below the header
            current = atEnd ? elements.length - 1 : Math.max(0, elements.findLastIndex((heading) => heading.getBoundingClientRect().top < 160))
        }
        const collect = () => {
            elements = [...content.querySelectorAll<HTMLElement>('h2')]
            const used = new Set<string>()
            headings = elements.map((heading, i) => {
                const text = (heading.textContent ?? '').trim()
                let id = heading.id || text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `part-${i}`
                while (used.has(id)) id += '-'
                used.add(id)
                heading.id = id
                return { id, text }
            })
            findCurrent()
        }
        collect()
        const watcher = new MutationObserver(collect)
        watcher.observe(content, { childList: true, subtree: true })
        addEventListener('scroll', findCurrent, { passive: true })
        return () => {
            watcher.disconnect()
            removeEventListener('scroll', findCurrent)
        }
    })
</script>

<div class="wrap reading" class:with-contents={hasContents}>
    {#if hasContents}
        <nav aria-label="On this page">
            <ul>
                {#each headings as { id, text }, i (id)}
                    <li><a href="#{id}" aria-current={i === current ? 'location' : undefined}>{text}</a></li>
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
        .with-contents { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 80px; }
        nav { display: block; }
        ul { position: sticky; top: 104px; max-height: calc(100svh - 136px); overflow-y: auto; scrollbar-width: none; }
        a { display: block; padding: 6px 0; font-size: .9375rem; line-height: 1.4; color: var(--ink-3); transition: color .16s var(--ease); }
        a:hover, a:focus-visible, a[aria-current] { color: var(--ink); }
    }
</style>

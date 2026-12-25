<script lang="ts">
    import { onMount, type Snippet } from 'svelte'

    // The body of a page. Longer pages list their headings at the side on wide screens.
    let { children, wide = false }: { children: Snippet; wide?: boolean } = $props()

    let content: HTMLElement
    let stops = $state<{ id: string; text: string }[]>([])
    let at = $state(0)
    let rows: HTMLElement[] = $state([])
    // the ball on the rail stands beside the heading that is being read
    const ball = $derived(stops.length && rows[at] ? rows[at].offsetTop + 15 : 15)

    onMount(() => {
        let heads: HTMLElement[] = []
        const measure = () => (at = Math.max(0, heads.findLastIndex((head) => head.getBoundingClientRect().top < 160)))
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
                <li class="ball" aria-hidden="true" style="transform: translateY({ball}px)"></li>
                {#each stops as stop, i (stop.id)}
                    <li bind:this={rows[i]}><a href="#{stop.id}" aria-current={i === at ? 'location' : undefined}>{stop.text}</a></li>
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
        ul { position: sticky; top: 104px; max-height: calc(100svh - 136px); overflow-y: auto; scrollbar-width: none; padding-left: 20px; background: linear-gradient(var(--hair), var(--hair)) 4px 0 / 1px 100% no-repeat; }
        .ball { position: absolute; left: 0; top: -4.5px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); transition: transform .4s var(--ease); }
        a { display: block; padding: 5px 0; font-size: .9375rem; line-height: 1.4; color: var(--ink-3); transition: color .16s var(--ease); }
        a:hover, a[aria-current] { color: var(--ink); }
    }
</style>

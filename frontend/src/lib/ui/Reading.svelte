<script lang="ts">
    import { onMount, type Snippet } from 'svelte'

    // A paper page. On wide screens its headings stand at the side, and a marble shows how far
    // down the page the reader has come.
    let { children, wide = false }: { children: Snippet; wide?: boolean } = $props()

    let content: HTMLElement
    let stops = $state<{ id: string; text: string }[]>([])
    let at = $state(0)
    let part = $state(0)

    onMount(() => {
        let heads: HTMLElement[] = []
        const collect = () => {
            heads = [...content.querySelectorAll<HTMLElement>('h1, h2')]
            const used = new Set<string>()
            stops = heads.map((head, i) => {
                let id = head.id || (head.textContent ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `part-${i}`
                while (used.has(id)) id += '-'
                used.add(id)
                head.id = id
                return { id, text: (head.textContent ?? '').trim() }
            })
            measure()
        }
        const measure = () => {
            const line = 180
            at = Math.max(0, heads.findLastIndex((head) => head.getBoundingClientRect().top < line))
            const here = heads[at]?.getBoundingClientRect().top ?? 0
            const next = heads[at + 1]?.getBoundingClientRect().top ?? content.getBoundingClientRect().bottom
            part = Math.max(0, Math.min(1, (line - here) / Math.max(1, next - here)))
        }
        collect()
        const watcher = new MutationObserver(collect)
        watcher.observe(content, { childList: true, subtree: true })
        addEventListener('scroll', measure, { passive: true })
        addEventListener('resize', measure)
        return () => {
            watcher.disconnect()
            removeEventListener('scroll', measure)
            removeEventListener('resize', measure)
        }
    })
</script>

<div class="paper">
    <div class="mx-auto flex max-w-[1320px] gap-12 px-6 py-12 md:px-14 md:py-16">
        {#if stops.length > 2}
            <nav class="rail hidden shrink-0 lg:block" aria-label="On this page">
                <ol style="--at: {Math.min(stops.length - 1, at + part)}">
                    {#each stops as stop, i (stop.id)}
                        <li><a href="#{stop.id}" class:here={i === at} aria-current={i === at ? 'location' : undefined}>{stop.text}</a></li>
                    {/each}
                </ol>
            </nav>
        {/if}
        <div bind:this={content} class="content flex min-w-0 flex-1 flex-col gap-4" class:wide>{@render children()}</div>
    </div>
</div>

<style>
    .rail { width: 280px; }
    .rail ol { position: sticky; top: 140px; border-left: 1px solid rgb(24 14 44 / .25); max-height: calc(100svh - 180px); overflow: hidden auto; scrollbar-width: none; }
    .rail ol::before { content: ''; position: absolute; left: 0; top: 6px; width: 16px; height: 16px; border-radius: 50%; z-index: 1;
        background: radial-gradient(circle at 34% 28%, #fff0dc 0 8%, #ff9a80 34%, #d23d6e 66%, #6d1c70);
        transform: translateY(calc(var(--at) * 34px)); }
    .rail li { height: 34px; }
    .rail a { display: block; padding: 4px 0 0 30px; font-size: .95rem; color: rgb(24 14 44 / .72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rail a:hover, .rail a.here { color: var(--color-ink); }
    .rail a.here { font-weight: 600; }
    .content { max-width: 800px; }
    .content.wide { max-width: none; }
    .content :global(:is(h1, h2, h3)) { scroll-margin-top: 150px; }
</style>

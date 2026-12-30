<script lang="ts" module>
    let lastTags: string[] = [] // the topics chosen when the page was left
</script>

<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import TopicBar from '$lib/ui/TopicBar.svelte'
    import PostCard, { TOPICS as availableTags, type BlogPost } from '$lib/ui/PostCard.svelte'
    import { onMount } from 'svelte'
    import { afterNavigate, beforeNavigate } from '$app/navigation'
    import { fetchOnce } from '$lib/once'
    import type { Snapshot } from './$types'
    import { env } from '$env/dynamic/public';

    const API_BASE = env.PUBLIC_API_BASE_URL

    let blogPosts = $state<BlogPost[]>([])
    let isLoading = $state(true)
    let error = $state<string | null>(null)

    let selectedTags = $state<string[]>([])


    // The posts are fetched once; choosing topics only picks from them, so it answers at once.
    const shown = $derived(blogPosts.filter((post) => selectedTags.every((tag) => post.tags.includes(tag))))

    async function fetchPosts() {
        try {
            const data = await fetchOnce<BlogPost[]>(`${API_BASE}/api/blog_items/shortened/`)
            if (!Array.isArray(data)) throw new Error('not a list of posts')
            blogPosts = data
        } catch {
            error = "Could not load the blog posts."
        } finally {
            isLoading = false
        }
    }

    function toggleTag(tag: string) {
        selectedTags = selectedTags.includes(tag) ? selectedTags.filter((t) => t !== tag) : [...selectedTags, tag]
    }

    onMount(() => {
        fetchPosts()
    });

    // Going back to the list brings the chosen topics back too, whichever way
    export const snapshot: Snapshot<string[]> = { capture: () => $state.snapshot(selectedTags), restore: (tags) => (selectedTags = tags) }
    beforeNavigate(() => {
        lastTags = $state.snapshot(selectedTags)
    })
    afterNavigate(({ type, from }) => {
        if (type === 'link' && from?.route.id === '/blog/[slug]') selectedTags = lastTags
    })
</script>

<PageHead title="BLOG" tab="Blog" figure="attractor" />

<div class="wrap">
    {#if error}
        <p class="lede" role="alert">{error}</p>
    {:else}
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
            {#each availableTags as tag (tag)}
                <button type="button" class="tag" aria-pressed={selectedTags.includes(tag)} onclick={() => toggleTag(tag)}><TopicBar topic={tag} class="w-4" />{tag}</button>
            {/each}
        </div>

        <div class="mt-12 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3" aria-busy={isLoading}>
            {#if isLoading}
                <!-- the places of the first posts, so that nothing jumps when they arrive -->
                {#each Array(6) as _, i (i)}
                    <div class="aspect-[4/3] rounded-xl bg-raised sm:mb-44" aria-hidden="true"></div>
                {/each}
            {/if}
            {#each shown as post (post.id)}
                <PostCard {post} />
            {/each}
        </div>
    {/if}
</div>

<style>
    .tag { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding-inline: 12px; border-radius: 8px; font-size: .9375rem; background: var(--raised); color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease), transform .12s ease-out; }
    .tag:focus-visible { color: var(--ink); }
    @media (hover: hover) { .tag:hover { color: var(--ink); } }
    @media (pointer: coarse) { .tag { height: 44px; } }
    .tag:active { transform: scale(.97); }
    .tag[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
</style>

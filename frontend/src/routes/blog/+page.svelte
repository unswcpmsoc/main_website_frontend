<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import TopicBar from '$lib/ui/TopicBar.svelte'
    import PostCard, { TOPICS as availableTags, type BlogPost } from '$lib/ui/PostCard.svelte'
    import { onMount } from 'svelte'
    import axios from 'axios'
    import ErrorPage from '../../routes/+error.svelte';
    import { env } from '$env/dynamic/public';

    const API_BASE = env.PUBLIC_API_BASE_URL

    let blogPosts = $state<BlogPost[]>([])
    let isLoading = $state(true)
    let error = $state<string | null>(null)

    let selectedTags = $state<string[]>([])


    async function fetchPosts() {
        try {
            let response

            // If no tags selected do the standard GET request
            // If tags selected then we do the GET request thing which filters based on tags
            if (selectedTags.length === 0) {
                response = await axios.get(`${API_BASE}/api/blog_items/shortened/`)
            } else {
                response = await axios.get(`${API_BASE}/api/blog_items/filter_by_tags/`, {
                    params: {
                        tags: selectedTags
                    },
                    paramsSerializer: {
                        indexes: null
                    }
                });
            }
            blogPosts = response.data
        } catch (err) {
            error = "Could not load the blog posts."
        } finally {
            isLoading = false
        }
    }

    function toggleTag(tag: string) {
        if (selectedTags.includes(tag)) {
            // E.g. .filter removes the tag from the selected tags
            // Basically will keep if they are the same, t !== tag is false so it will be removed
            selectedTags = selectedTags.filter(t => t !== tag)
        } else {
            selectedTags = [...selectedTags, tag]
        }
        fetchPosts();
    }

    onMount(() => {
        fetchPosts()
    });
</script>

<PageHead title="BLOG" figure="attractor" />

<div class="wrap">
    {#if error}
        <ErrorPage />
    {:else}
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
            {#each availableTags as tag (tag)}
                <button type="button" class="tag" aria-pressed={selectedTags.includes(tag)} onclick={() => toggleTag(tag)}><TopicBar topic={tag} class="w-4" />{tag}</button>
            {/each}
        </div>

        <div class="mt-12 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {#each blogPosts as post (post.id)}
                <PostCard {post} />
            {/each}
        </div>
    {/if}
</div>

<style>
    .tag { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding-inline: 12px; border-radius: 8px; font-size: .9375rem; background: var(--raised); color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    .tag:hover { color: var(--ink); }
    .tag[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
</style>

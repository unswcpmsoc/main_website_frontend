<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import TopicBar from '$lib/ui/TopicBar.svelte'
    import { onMount } from 'svelte'
    import axios from 'axios'
    import ErrorPage from '../../routes/+error.svelte';
    import { env } from '$env/dynamic/public';

    const API_BASE = env.PUBLIC_API_BASE_URL

    interface BlogPost {
        id: number;
        slug: string;
        blog_name: string;
        date_published: string;
        author: string;
        tldr_text: string;
        tags: string[];
        tile_image: string;
        blog_image: string;
    }

    let blogPosts = $state<BlogPost[]>([])
    let isLoading = $state(true)
    let error = $state<string | null>(null)

    const availableTags = ["Mathematics", "Computer Science"]
    let selectedTags = $state<string[]>([])


    function formatDate(dateStr: string) {
        if (!dateStr) return ''
        const [y, m, d] = dateStr.split('-')
        return `${d}/${m}/${y}`
    }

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
                <a href={`/blog/${post.slug}`} class="post flex flex-col">
                    <img src={post.tile_image} alt={post.blog_name} loading="lazy" class="aspect-[4/3] w-full rounded-xl bg-raised object-cover" />
                    <h2 class="mt-5 text-xl leading-snug tracking-[-.01em]">{post.blog_name}</h2>
                    <p class="mt-1 text-sm flex gap-4 text-ink-3"><span>{formatDate(post.date_published)}</span><span>{post.author}</span></p>
                    <p class="mt-3 line-clamp-3 text-[.9375rem] text-ink-2">{post.tldr_text}</p>
                    <!-- one bar for every topic, along one line in every row of posts -->
                    <p class="mt-auto flex gap-2 pt-5">
                        {#each availableTags.filter((tag) => post.tags.includes(tag)) as tag (tag)}
                            <TopicBar topic={tag} /><span class="sr-only">{tag}</span>
                        {/each}
                    </p>
                </a>
            {/each}
        </div>
    {/if}
</div>

<style>
    .tag { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding-inline: 12px; border-radius: 8px; font-size: .9375rem; background: var(--raised); color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    .tag:hover { color: var(--ink); }
    .tag[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
    .post h2 { transition: color .16s var(--ease); }
    .post:hover h2 { color: var(--accent); }
</style>

<script lang="ts" module>
    export interface BlogPost {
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
    export const TOPICS = ["Mathematics", "Computer Science"]

    /** Photos may be cropped; a diagram is shown whole, on the white it was drawn for. */
    export const isDiagram = (picture: string) => /\.(png|svg|gif)(\?|$)/i.test(picture)

    export function formatDate(dateStr: string) {
        if (!dateStr) return ''
        const [y, m, d] = dateStr.split('-')
        return `${d}/${m}/${y}`
    }
</script>

<script lang="ts">
    import TopicBar from '$lib/ui/TopicBar.svelte'

    // A blog post as a picture with its title and summary. `small` puts the picture beside the title on a phone.
    let { post, heading = 'h2', small = false }: { post: BlogPost; heading?: 'h2' | 'h3'; small?: boolean } = $props()
</script>

<a href={`/blog/${post.slug}`} class="post" class:small>
    <span class="picture"><img src={post.tile_image} alt="" loading="lazy" class:diagram={isDiagram(post.tile_image)} /></span>
    <div class="words">
        <svelte:element this={heading} class="name text-xl leading-snug tracking-[-.01em]">{post.blog_name}</svelte:element>
        <p class="mt-1 text-sm flex flex-wrap gap-x-4 text-ink-3"><span>{formatDate(post.date_published)}</span><span>{post.author}</span></p>
        <p class="summary mt-3 line-clamp-3 text-[.9375rem] text-ink-2">{post.tldr_text}</p>
        <!-- one bar for every topic, along one line in every row of posts -->
        <p class="bars mt-auto flex gap-2 pt-5">
            {#each TOPICS.filter((tag) => post.tags.includes(tag)) as tag (tag)}
                <TopicBar topic={tag} /><span class="sr-only">{tag}</span>
            {/each}
        </p>
    </div>
</a>

<style>
    .post { display: flex; flex-direction: column; }
    .picture { display: block; flex: none; aspect-ratio: 4 / 3; border-radius: 12px; overflow: hidden; background: var(--raised); }
    .picture img { width: 100%; height: 100%; object-fit: cover; }
    .picture .diagram { object-fit: contain; padding: 12px; background: #fff; }
    .words { display: flex; flex-direction: column; flex: 1; min-width: 0; padding-top: 20px; }
    .name { transition: color .16s var(--ease); }
    .post:is(:hover, :focus-visible) .name { color: var(--accent); }
    @media (max-width: 639px) {
        .small { flex-direction: row; gap: 16px; }
        .small .picture { width: 120px; align-self: flex-start; }
        .small .words { padding-top: 0; }
        .small .name { font-size: 1.0625rem; }
        .small .summary { display: none; }
        .small .bars { padding-top: 12px; }
    }
</style>

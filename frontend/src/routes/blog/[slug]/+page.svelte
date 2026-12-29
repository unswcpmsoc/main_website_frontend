<script lang="ts">
    import { page } from '$app/state';
    import axios from 'axios';
    import { Link, EnvelopeSimpleOpen, FacebookLogo } from 'phosphor-svelte';
    import ErrorPage from '../../../routes/+error.svelte';
    import TopicBar from '$lib/ui/TopicBar.svelte';
    import { Marked } from 'marked';
    import katex from 'katex';
    import DOMPurify from 'dompurify';
    import 'katex/dist/katex.min.css';
    import { env } from '$env/dynamic/public';

    const API_BASE = env.PUBLIC_API_BASE_URL

    interface BlogPostDetail {
        id: number;
        slug: string;
        blog_name: string;
        date_published: string;
        author: string;
        tldr_text: string;
        tags: string[];
        tile_image: string;
        blog_image: string;
        text: string;
    }

    interface NextPost {
        slug: string;
        blog_name: string;
        blog_image: string;
    }

    let post = $state<BlogPostDetail | null>(null);
    let nextPost = $state<NextPost | null>(null);
    let isLoading = $state(true);
    let error = $state<string | null>(null);

    function formatDate(dateStr: string) {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-')
        return `${d}/${m}/${y}`
    }

    const localMarkedInstance = new Marked();

    localMarkedInstance.use({
        extensions: [{
            name: 'inlineMath',
            level: 'inline',
            start(src) { return src.indexOf('$'); },
            tokenizer(src) {
                const match = /^(\$)(?!\$)([^\$]+?)\1/.exec(src);
                if (match) {
                    return { type: 'inlineMath', raw: match[0], text: match[2] };
                }
            },
            renderer(token) {
                try {
                    return katex.renderToString(token.text, { displayMode: false });
                } catch {
                    return token.raw;
                }
            }
        },
            {
                name: 'blockMath',
                level: 'block',
                start(src) { return src.indexOf('$$'); },
                tokenizer(src) {
                    const match = /^(\$\$)([^\$]+?)\1/.exec(src);
                    if (match) {
                        return { type: 'blockMath', raw: match[0], text: match[2] };
                    }
                },
                renderer(token) {
                    try {
                        return katex.renderToString(token.text, { displayMode: true });
                    } catch {
                        return token.raw;
                    }
                }
            }]
    });

    function renderContent(markdown: string) {
        if (!markdown) return '';
        const rawHtml = localMarkedInstance.parse(markdown) as string;

        return DOMPurify.sanitize(rawHtml, {
            ADD_ATTR: ['style', 'target'],
            ADD_TAGS: ['iframe', 'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'annotation', 'svg', 'path']
        });
    }

    $effect(() => {
        const slug = page.params.slug;
        if (slug) fetchData(slug);
    });

    async function fetchData(slug: string) {
        isLoading = true;
        error = null;
        try {
            // Parallel fetch for speed
            const [postRes, nextRes] = await Promise.all([
                axios.get(`${API_BASE}/api/blog_items/by_slug/${slug}/`),
                axios.get(`${API_BASE}/api/blog_items/get_next_by_slug/${slug}/`)
            ]);

            post = postRes.data;
            nextPost = nextRes.data;
        } catch (err) {
            error = "Unable to load article.";
        } finally {
            isLoading = false;
        }
    }

    function shareLinks(type: 'facebook' | 'copy' | 'email') {
        const url = window.location.href;

        switch (type) {
            case 'facebook':
                window.open(`https://www.facebook.com/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
                break;

            case 'copy':
                navigator.clipboard.writeText(url);
                break;

            case 'email':
                const subject = encodeURIComponent(post?.blog_name || "Error no subject title");
                const body = encodeURIComponent(
                    `See this blog post by CPMSoc. ${url}\n\nAbstract of the article:\n ${post?.tldr_text || "No snippet text"}`
                );
                window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
                break;
        }
    }
</script>

{#if isLoading}
    <div class="min-h-[80svh]"></div>
{:else if error || !post}
    <ErrorPage />
{:else}
    <article class="wrap">
        <header class="mx-auto max-w-[704px] pb-10 pt-16 md:pt-26">
            <h1 class="title">{post.blog_name}</h1>
            <p class="lede mt-5">{post.tldr_text}</p>
            <div class="mt-6 flex flex-wrap items-center justify-between gap-4 text-[.9375rem] text-ink-3">
                <p class="flex flex-wrap gap-x-4 gap-y-1"><span>{post.author}</span><span>{formatDate(post.date_published)}</span>{#each post.tags as tag (tag)}<span class="inline-flex items-center gap-2"><TopicBar topic={tag} class="w-4" />{tag}</span>{/each}</p>
                <div class="-mr-2 flex">
                    <button type="button" class="share" onclick={() => shareLinks('facebook')} aria-label="Share on Facebook"><FacebookLogo size={18} /></button>
                    <button type="button" class="share" onclick={() => shareLinks('copy')} aria-label="Copy Link"><Link size={18} /></button>
                    <button type="button" class="share" onclick={() => shareLinks('email')} aria-label="Share via Email"><EnvelopeSimpleOpen size={18} /></button>
                </div>
            </div>
        </header>
        <img src={post.blog_image} alt="" class="mx-auto max-h-[560px] w-full max-w-[960px] rounded-2xl object-cover" />
        <div class="prose prose-lg article mx-auto mt-14 max-w-[704px]">{@html renderContent(post.text)}</div>
    </article>

    {#if nextPost}
        <div class="wrap pt-24 text-center">
            <p class="text-ink-3">Read another article</p>
            <a href={`/blog/${nextPost.slug}`} class="title mt-2 inline-block transition-colors hover:text-accent">{nextPost.blog_name}</a>
        </div>
    {/if}
{/if}

<style>
    .share { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; color: var(--ink-2); cursor: pointer; transition: background-color .16s var(--ease); }
    .share:hover { background: var(--raised); }
    .article { --tw-prose-body: var(--ink-2); --tw-prose-headings: var(--ink); --tw-prose-links: var(--accent); --tw-prose-bold: var(--ink); --tw-prose-bullets: var(--ink-3); --tw-prose-counters: var(--ink-3); --tw-prose-code: var(--ink); --tw-prose-quotes: var(--ink); --tw-prose-captions: var(--ink-3); --tw-prose-hr: var(--hair); --tw-prose-quote-borders: var(--hair); --tw-prose-th-borders: var(--hair); --tw-prose-td-borders: var(--hair); --tw-prose-pre-bg: var(--raised); --tw-prose-pre-code: var(--ink); overflow-wrap: anywhere; }
    .article :global(:is(h1, h2, h3, h4)) { font-weight: 500; letter-spacing: -.015em; }
    .article :global(.katex-display) { overflow-x: auto; overflow-y: hidden; }
    :global([data-theme='dark']) .article :global(img) { background: #fff; border-radius: 12px; }
</style>

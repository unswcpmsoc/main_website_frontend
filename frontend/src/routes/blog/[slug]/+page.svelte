<script lang="ts">
    import { page } from '$app/state';
    import { Check, Link, EnvelopeSimpleOpen, FacebookLogo } from 'phosphor-svelte';
    import ErrorPage from '../../../routes/+error.svelte';
    import TopicBar from '$lib/ui/TopicBar.svelte';
    import PostCard, { formatDate, isDiagram, type BlogPost } from '$lib/ui/PostCard.svelte';
    import { similarPosts } from '$lib/similarPosts';
    import { fetchOnce, validPosts } from '$lib/fetchOnce';
    import { Marked } from 'marked';
    import katex from 'katex';
    import { cleanArticle } from '$lib/cleanHtml';
    import 'katex/dist/katex.min.css';
    import { PUBLIC_API_BASE_URL } from '$app/env/public';

    const API_BASE = PUBLIC_API_BASE_URL
    const SHOW_COPIED_MS = 2000

    interface BlogPostDetail extends BlogPost {
        text: string;
    }

    let post = $state<BlogPostDetail | null>(null);
    let similar = $state<BlogPost[]>([]);
    let isLoading = $state(true);
    let error = $state<string | null>(null);
    let notFound = $state(false); // there is no such article, as opposed to no connection
    let copied = $state(false);
    let copiedTimer: ReturnType<typeof setTimeout>;

    const articleMarkdown = new Marked();

    articleMarkdown.use({
        extensions: [{
            name: 'inlineMath',
            level: 'inline',
            start(src) { return src.indexOf('$'); },
            tokenizer(src) {
                const match = /^\$(?![$\s])([^$]*[^$\s])\$(?!\d)/.exec(src); // "$50 and $20" is money
                if (match) {
                    return { type: 'inlineMath', raw: match[0], text: match[1] };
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
                    const match = /^(\$\$)([^$]+?)\1/.exec(src);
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
        const rawHtml = articleMarkdown.parse(markdown) as string;

        return cleanArticle(rawHtml);
    }

    $effect(() => {
        const slug = page.params.slug;
        if (slug) fetchData(slug);
    });

    async function fetchData(slug: string) {
        isLoading = true;
        error = null;
        notFound = false;
        similar = [];
        // Both start at once, but the article doesn't wait for the list of other posts, or need it
        const allPosts = fetchOnce(`${API_BASE}/api/blog_items/shortened/`).then(validPosts<BlogPost>).catch(() => []);
        try {
            const data = await fetchOnce<BlogPostDetail>(`${API_BASE}/api/blog_items/by_slug/${encodeURIComponent(slug)}/`);
            if (slug !== page.params.slug) return;
            post = data;
            isLoading = false;

            const posts = await allPosts;
            if (slug === page.params.slug && Array.isArray(data.tags)) similar = similarPosts(data, posts);
        } catch (err) {
            if (slug !== page.params.slug) return;
            notFound = err instanceof Response && err.status === 404;
            error = "Unable to load article.";
            isLoading = false;
        }
    }

    function share(type: 'facebook' | 'copy' | 'email') {
        const url = window.location.href;

        switch (type) {
            case 'facebook':
                window.open(`https://www.facebook.com/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
                break;

            case 'copy':
                navigator.clipboard?.writeText(url).then(() => {
                    copied = true;
                    clearTimeout(copiedTimer);
                    copiedTimer = setTimeout(() => (copied = false), SHOW_COPIED_MS);
                }, () => {});
                break;

            case 'email': {
                const subject = encodeURIComponent(post?.blog_name || "Error no subject title");
                const body = encodeURIComponent(
                    `See this blog post by CPMSoc. ${url}\n\nAbstract of the article:\n ${post?.tldr_text || "No snippet text"}`
                );
                window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
                break;
            }
        }
    }
</script>

<svelte:head><title>{notFound ? '404 | ' : post && !isLoading ? `${post.blog_name} | ` : ''}UNSW CPMSoc</title></svelte:head>

{#if isLoading}
    <div class="min-h-[80svh]"></div>
{:else if notFound}
    <ErrorPage />
{:else if error || !post}
    <div class="wrap min-h-[60svh] pt-26"><p class="lede" role="alert">{error}</p></div>
{:else}
    <article class="wrap">
        <header class="mx-auto max-w-[704px] pb-10 pt-16 md:pt-26">
            <h1 class="title">{post.blog_name}</h1>
            <p class="lede mt-5">{post.tldr_text}</p>
            <div class="mt-6 flex flex-wrap items-center justify-between gap-4 text-[.9375rem] text-ink-3">
                <p class="flex flex-wrap gap-x-4 gap-y-1"><span>{post.author}</span><span>{formatDate(post.date_published)}</span>{#each new Set(post.tags) as tag (tag)}<span class="inline-flex items-center gap-2"><TopicBar topic={tag} class="w-4" />{tag}</span>{/each}</p>
                <div class="-mr-2 flex">
                    <button type="button" class="icon" onclick={() => share('facebook')} aria-label="Share on Facebook"><FacebookLogo size={18} /></button>
                    <button type="button" class="icon" onclick={() => share('copy')} aria-label="Copy Link">{#if copied}<Check size={18} />{:else}<Link size={18} />{/if}</button>
                    <span class="sr-only" role="status">{copied ? 'Link copied' : ''}</span>
                    <button type="button" class="icon" onclick={() => share('email')} aria-label="Share via Email"><EnvelopeSimpleOpen size={18} /></button>
                </div>
            </div>
        </header>
        <img src={post.blog_image} alt="" class="mx-auto rounded-2xl {isDiagram(post.blog_image) ? 'max-h-[640px] max-w-[min(100%,960px)] bg-white p-4' : 'max-h-[560px] w-full max-w-[960px] object-cover'}" />
        <div class="prose prose-lg article mx-auto mt-14 max-w-[704px]">{@html renderContent(post.text)}</div>
    </article>

    {#if similar.length}
        <section class="wrap pt-24" aria-labelledby="another">
            <div class="border-t border-(--hairline) pt-12">
                <h2 id="another" class="text-[1.75rem] leading-tight tracking-[-.015em]">Read another article</h2>
                <div class="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-3">
                    {#each similar as other (other.id)}
                        <PostCard post={other} heading="h3" small />
                    {/each}
                </div>
            </div>
        </section>
    {/if}
{/if}

<style>
    .article { --tw-prose-body: var(--ink-2); --tw-prose-headings: var(--ink); --tw-prose-links: var(--accent); --tw-prose-bold: var(--ink); --tw-prose-bullets: var(--ink-3); --tw-prose-counters: var(--ink-3); --tw-prose-code: var(--ink); --tw-prose-quotes: var(--ink); --tw-prose-captions: var(--ink-3); --tw-prose-hr: var(--hairline); --tw-prose-quote-borders: var(--hairline); --tw-prose-th-borders: var(--hairline); --tw-prose-td-borders: var(--hairline); --tw-prose-pre-bg: var(--raised); --tw-prose-pre-code: var(--ink); overflow-wrap: anywhere; contain: paint; /* nothing in a post can cover the rest of the page */ }
    .article :global(:is(h1, h2, h3, h4)) { font-weight: 500; letter-spacing: -.015em; }
    .article :global([id]) { scroll-margin-top: 112px; } /* a footnote stops below the bar at the top */
    .article :global(.katex-display) { overflow-x: auto; overflow-y: hidden; }
    :global([data-theme='dark']) .article :global(img) { background: #fff; border-radius: 12px; }
</style>

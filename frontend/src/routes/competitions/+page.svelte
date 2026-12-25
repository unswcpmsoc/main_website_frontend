<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import { sessionItem } from '$lib/ui/sessions'
    import { Marked } from 'marked'
    import CPMSocRocketCodeRumble from '$lib/assets/events/CPMSocRocketCodeRumbleSmall.webp'
    import competitionsMarkdown from './competitions.md?raw';
    import { onMount } from 'svelte';
    import DOMPurify from 'dompurify';

    let renderedContent = $state('');

    function renderMarkdown(markdown: string): string {
        const localMarkedInstance = new Marked();

        const renderer = {
            heading(token: { text: string; depth: number }): string {
                if (token.depth === 1) {
                    if (token.text === 'Competitions') return ''; // the page head says it
                    return `<h1 class="text-5xl font-bold text-head tracking-tight">${token.text}</h1>`;
                }
                return `<h2 class="text-4xl font-bold text-head tracking-tight mt-2">${token.text}</h2>`;
            },

            link(token: { href: string; text: string }): string {
                let href = token.href;
                if (!href.startsWith('http') && !href.startsWith('https') && !href.startsWith('/')) {
                    href = `/competitions/${href}`;
                }
                return `<a href="${href}" target="_blank" rel="noreferrer" class="text-link hover:underline">${token.text}</a>`;
            },

            listitem(token: { text: string }): string {
                return sessionItem(localMarkedInstance, token.text);
            },

            paragraph(token: { text: string }): string {
                return `<p class="text-xl leading-relaxed mb-4">${token.text}</p>`;
            }
        };

        localMarkedInstance.use({ renderer: renderer as any });
        return localMarkedInstance.parse(markdown) as string;
    }

    onMount(() => {
        const rawHtml = renderMarkdown(competitionsMarkdown);
        renderedContent = DOMPurify.sanitize(rawHtml, {
            ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'a', 'br', 'span', 'strong', 'em', 'code'],
            ALLOWED_ATTR: ['href', 'target', 'rel', 'class']
        });
    });
</script>

<PageHead title="Competitions" picture="galaxy" />

<Reading>
    <figure class="mb-6">
        <img src={CPMSocRocketCodeRumble} alt="Contestants of the Rocket Code Rumble in a seminar room" class="aspect-[16/8] w-full object-cover object-[center_35%]" />
    </figure>

    {#if renderedContent}
        <div class="sessions flex flex-col gap-4">
            {@html renderedContent}
        </div>
    {/if}

</Reading>

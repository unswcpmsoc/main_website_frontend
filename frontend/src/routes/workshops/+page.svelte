<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import { sessionItem } from '$lib/ui/sessions'
    import { Marked } from 'marked'
    import CPMSocGroupPhoto from '$lib/assets/events/CPMSocGroupPhotoSmall.webp'
    import workshopsMarkdown from './workshops.md?raw';
    import { onMount } from 'svelte';
    import DOMPurify from 'dompurify';

    let renderedContent = $state('');

    function renderMarkdown(markdown: string): string {
        const localMarkedInstance = new Marked();

        const renderer = {
            heading(token: { text: string; depth: number }): string {
                return `<h2>${token.text}</h2>`;
            },

            link(token: { href: string; text: string }): string {
                let href = token.href;
                if (!href.startsWith('http') && !href.startsWith('https') && !href.startsWith('/')) {
                    href = `/workshops/${href}`;
                }
                return `<a href="${href}" target="_blank" rel="noreferrer">${token.text}</a>`;
            },

            listitem(token: { text: string }): string {
                return sessionItem(localMarkedInstance, token.text);
            },

            paragraph(token: { text: string }): string {
                return `<p>${token.text}</p>`;
            }
        };

        localMarkedInstance.use({ renderer: renderer as any });
        return localMarkedInstance.parse(markdown) as string;
    }

    onMount(() => {
        const rawHtml = renderMarkdown(workshopsMarkdown);
        renderedContent = DOMPurify.sanitize(rawHtml, {
            ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'a', 'br', 'span', 'strong', 'em', 'code'],
            ALLOWED_ATTR: ['href', 'target', 'rel', 'class']
        });
    });
</script>

<PageHead title="Workshops" figure="packing" />

<Reading>
    <figure class="mb-16">
        <img src={CPMSocGroupPhoto} alt="CPMSoc members on a lawn with the society banner" class="aspect-[2/1] w-full object-cover object-[center_35%]" />
    </figure>

    {#if renderedContent}
        <div class="sessions">
            {@html renderedContent}
        </div>
    {/if}

</Reading>

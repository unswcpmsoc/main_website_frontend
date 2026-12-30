<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import { marked } from 'marked'
    import { onMount } from 'svelte';
    import type { Snapshot } from './$types';
    import DOMPurify from 'dompurify';
    import { cleanLeaderboard } from '$lib/cleanHtml';

    let { data } = $props();
    let renderedContent = $state('');
    let leaderboardContainer: HTMLDivElement | undefined = $state();

    function renderMarkdown(markdown: string, basePath: string): string {
        const renderer = {
            heading(token: { text: string; depth: number }): string {
                if (token.depth === 1) {
                    return `<h2>${token.text}</h2>`;
                }
                if (token.depth === 2) {
                    return `<h2>${token.text}</h2>`;
                }
                return `<h3>${token.text}</h3>`;
            },

            link(token: { href: string; text: string }): string {
                let href = token.href;
                if (!href.startsWith('http') && !href.startsWith('https') && !href.startsWith('/')) {
                    href = `${basePath}/${href}`;
                }
                return `<a href="${href}" target="_blank" rel="noreferrer">${token.text}</a>`;
            },

            paragraph(token: { text: string }): string {
                return `<p>${token.text}</p>`;
            }
        };

        marked.use({ renderer: renderer as any });
        return marked.parse(markdown) as string;
    }

    // The switch for ineligible participants stays as it was for whoever comes back
    let ineligibleShown = false;
    let showIneligible: ((shown: boolean) => void) | undefined;
    export const snapshot: Snapshot<boolean> = { capture: () => ineligibleShown, restore: (shown) => showIneligible?.(shown) };

    onMount(() => {
        if (data.type === 'markdown' && data.markdown) {
            const basePath = `/competitions/${data.slug}`.replace(/\/+$/, '');
            const rawHtml = renderMarkdown(data.markdown, basePath);
            renderedContent = DOMPurify.sanitize(rawHtml, {
                ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'a', 'br', 'strong', 'em'],
                ALLOWED_ATTR: ['href', 'target', 'rel', 'class']
            });
        }

        if (data.type === 'html' && leaderboardContainer) {
            // The button is a switch: on while the ineligible participants are listed too
            const toggleButton = leaderboardContainer.querySelector('button');
            const rows = [...leaderboardContainer.querySelectorAll<HTMLElement>('tr.ineligible')];
            const notes = leaderboardContainer.querySelectorAll<HTMLElement>('p.ineligible'); // what the asterisk means
            if (toggleButton && !rows.length) toggleButton.hidden = true; // nobody to show or hide
            else if (toggleButton) {
                showIneligible = (shown) => {
                    ineligibleShown = shown;
                    toggleButton.setAttribute('aria-checked', String(shown));
                    for (const row of [...rows, ...notes]) {
                        row.style.display = ''; // some files hide their rows this way
                        row.classList.toggle('d-none', !shown);
                    }
                };
                toggleButton.type = 'button';
                toggleButton.setAttribute('role', 'switch');
                toggleButton.addEventListener('click', () => showIneligible?.(!ineligibleShown));
                showIneligible(rows.some((row) => !row.classList.contains('d-none') && row.style.display !== 'none'));
            }
        }
    });
</script>

<PageHead title={data.title} />

<Reading wide={data.type === 'html'}>
{#if data.type === 'html'}
    <div class="leaderboard-page">
        {#if data.html}
            <div bind:this={leaderboardContainer}>
                {@html cleanLeaderboard(data.html)}
            </div>
        {:else}
            <p class="">Leaderboard not found.</p>
        {/if}
    </div>
{:else}
    <div>

        {#if renderedContent}
            <div class="text">
                {@html renderedContent}
            </div>        {:else}
            <p class="">Competition not found.</p>
        {/if}
    </div>
{/if}
</Reading>

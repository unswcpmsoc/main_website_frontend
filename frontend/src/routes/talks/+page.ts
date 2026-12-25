import type { PageLoad } from './$types';
import { Marked } from 'marked';
import talksMarkdown from './talks.md?raw';

export const prerender = true;

function renderMarkdown(markdown: string): string {
    const localMarkedInstance = new Marked();

    const renderer = {
        heading(this: any, token: any): string {
            const text = this.parser ? this.parser.parseInline(token.tokens) : token.text;
            return `<h${token.depth}>${text}</h${token.depth}>`;
        },

        link(this: any, token: any): string {
            const href = token.href as string;
            const text = this.parser ? this.parser.parseInline(token.tokens) : token.text;
            const external = /^https?:\/\//.test(href);
            const target = external ? ' target="_blank" rel="noreferrer noopener"' : '';
            return `<a href="${href}"${target}>${text}</a>`;
        },

        paragraph(this: any, token: any): string {
            const text = this.parser ? this.parser.parseInline(token.tokens) : token.text;
            return `<p>${text}</p>`;
        },

        list(this: any, token: any): string {
            const tag = token.ordered ? 'ol' : 'ul';
            let body = '';
            for (const item of token.items) {
                const text = this.parser ? this.parser.parseInline(item.tokens) : item.text;
                body += `<li>${text}</li>`;
            }
            return `<${tag}>${body}</${tag}>`;
        }
    };

    localMarkedInstance.use({ renderer: renderer as any });
    return localMarkedInstance.parse(markdown) as string;
}

export const load: PageLoad = () => {
    return { html: renderMarkdown(talksMarkdown) };
};

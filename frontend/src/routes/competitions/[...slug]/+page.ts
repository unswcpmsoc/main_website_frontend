import type { PageLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';

export const prerender = false;
export const ssr = false; // the files are cleaned with the browser's own HTML parser

/** The text of a file. The server answers with a page of the site when there is no such file; then this is a 404 too. */
async function textOrNotFound(response: Response): Promise<string> {
    const text = response.ok ? await response.text() : '';
    if (!text || text.trimStart().toLowerCase().startsWith('<!doctype html>')) error(404, 'Not Found');
    return text;
}

/** The files begin with a block between two lines of ---, which holds the title. */
function splitFrontMatter(text: string) {
    return {
        title: text.match(/^\s*---[\s\S]*?title:\s*"([^"]+)"[\s\S]*?---/)?.[1],
        content: text.replace(/^[\s\S]*?---[\s\S]*?---[\r\n]*/, '').trim()
    };
}

export const load: PageLoad = async ({ params, fetch }) => {
    const cleanSlug = params.slug.replace(/\/+$/, '');

    // Only plain names of folders and files: '..', '\', '?' or '#' would fetch something else from this site
    if (!/^[\w-]+(\/[\w-][\w .-]*)*$/.test(cleanSlug)) error(404, 'Not Found');

    // If its a file to download
    const lowerSlug = cleanSlug.toLowerCase();
    if (['.pdf', '.zip', '.cpp', '.py'].some((ending) => lowerSlug.endsWith(ending))) {
        throw redirect(302, `/competitions-data/${cleanSlug}`);
    }

    // If its a leaderboard
    if (cleanSlug.endsWith('leaderboard')) {
        const response = await fetch(`/competitions-data/${cleanSlug}.html`);
        const { title, content } = splitFrontMatter(await textOrNotFound(response));

        const competitionPath = cleanSlug.substring(0, cleanSlug.lastIndexOf('/'));
        return { slug: cleanSlug, type: 'html', html: content, title: title ?? competitionPath };
    }

    // Otherwise its the original markdown text
    const response = await fetch(`/competitions-data/${cleanSlug}/_index.md`);
    const { title, content } = splitFrontMatter(await textOrNotFound(response));

    return { slug: cleanSlug, type: 'markdown', markdown: content, title: title ?? cleanSlug };
};

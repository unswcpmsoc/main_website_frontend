import type { PageLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';

export const prerender = false;
export const ssr = false; // the files are cleaned with the browser's own HTML parser

/** The text of a file. The server answers with a page of the site when there is no such file; then this is a 404 too. */
async function found(response: Response): Promise<string> {
    const text = response.ok ? await response.text() : '';
    if (!text || text.trimStart().toLowerCase().startsWith('<!doctype html>')) error(404, 'Not Found');
    return text;
}

export const load: PageLoad = async ({ params, fetch }) => {
    const cleanSlug = params.slug.replace(/\/+$/, '');

    // Only plain names of folders and files: '..', '\', '?' or '#' would fetch something else from this site
    if (!/^[\w-]+(\/[\w-][\w .-]*)*$/.test(cleanSlug)) error(404, 'Not Found');

    // If its a pdf or zip
    const lowerSlug = cleanSlug.toLowerCase();
    if (lowerSlug.endsWith('.pdf') || lowerSlug.endsWith('.zip') || lowerSlug.endsWith('.cpp') || lowerSlug.endsWith('.py')) {
        throw redirect(302, `/competitions-data/${cleanSlug}`);
    }

    // If its a leaderboard
    if (cleanSlug.endsWith('leaderboard')) {
        const targetUrl = `/competitions-data/${cleanSlug}.html`;
        const response = await fetch(targetUrl);

        const rawText = await found(response);

        const competitionPath = cleanSlug.substring(0, cleanSlug.lastIndexOf('/'));
        const stripped = rawText.replace(/^[\s\S]*?---[\s\S]*?---[\r\n]*/, '').trim();
        const titleMatch = rawText.match(/^\s*---[\s\S]*?title:\s*"([^"]+)"[\s\S]*?---/);
        const title = titleMatch ? titleMatch[1] : competitionPath;
        return { slug: cleanSlug, type: 'html', html: stripped, title };
    }

    // Otherwise its the original markdown text
    const targetUrl = `/competitions-data/${cleanSlug}/_index.md`;
    const response = await fetch(targetUrl);

    const rawText = await found(response);

    const stripped = rawText.replace(/^[\s\S]*?---[\s\S]*?---[\r\n]*/, '').trim();
    const titleMatch = rawText.match(/^\s*---[\s\S]*?title:\s*"([^"]+)"[\s\S]*?---/);
    const title = titleMatch ? titleMatch[1] : cleanSlug;

    return { slug: cleanSlug, type: 'markdown', markdown: stripped, title };
};
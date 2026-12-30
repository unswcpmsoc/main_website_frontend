import DOMPurify, { type DOMPurify as Cleaner } from 'dompurify';

// Everything that arrives as HTML from outside the code is cleaned here, in the browser.

let articleCleaner: Cleaner | undefined;

/** The id of the YouTube video a frame shows, if it shows one. */
function youtubeId(src: string | null): string | undefined {
	return src?.match(
		/^https:\/\/(?:(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})(?:[?#]|$)/
	)?.[1];
}

/** A blog post: anything Markdown and KaTeX write, and YouTube videos. No other frames, no forms. */
export function cleanArticle(html: string): string {
	if (!articleCleaner) {
		articleCleaner = DOMPurify(window);
		articleCleaner.addHook('uponSanitizeElement', (node, { tagName }) => {
			if (tagName === 'iframe' && !youtubeId((node as Element).getAttribute('src'))) (node as Element).remove();
		});
		articleCleaner.addHook('afterSanitizeAttributes', (node) => {
			if (node.tagName === 'IFRAME') {
				const id = youtubeId(node.getAttribute('src'));
				if (!id) return node.remove();
				node.setAttribute('src', `https://www.youtube-nocookie.com/embed/${id}`);
				node.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
				node.setAttribute('allowfullscreen', '');
				node.removeAttribute('style');
			}
			// Links lead to a new tab, so that the article stays open; footnotes stay in it. Links are also in maps and drawings
			const href = node.getAttribute('href') ?? node.getAttribute('xlink:href');
			if (!['a', 'area'].includes(node.tagName.toLowerCase()) || !href || href.startsWith('#')) return node.removeAttribute('target');
			node.setAttribute('target', '_blank');
			node.setAttribute('rel', 'noopener noreferrer');
		});
	}
	return articleCleaner.sanitize(html, {
		ADD_ATTR: ['target'],
		ADD_TAGS: ['iframe', 'semantics', 'annotation'],
		FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'button']
	});
}

// What the leaderboards use, and nothing that could leave the table and cover the page
const ALLOWED_STYLES = /^(color|background-color|display|padding-\w+|border-[\w-]+-radius)$/;
const ALLOWED_CLASSES = /^(table(-[a-z]+)?|is-[\w-]+|score[\w-]*|ineligible|d-none|text-dark|text-success)$/;
let tableCleaner: Cleaner | undefined;

/** A leaderboard: the table, its note and its switch. The names in it were chosen by the participants, so no links:
 * the ones to the tasks led to the contest system and end nowhere here. */
export function cleanLeaderboard(html: string): string {
	if (!tableCleaner) {
		tableCleaner = DOMPurify(window);
		tableCleaner.addHook('afterSanitizeAttributes', (node) => {
			const { style, classList } = node as HTMLElement;
			for (const name of [...(style ?? [])]) if (!ALLOWED_STYLES.test(name)) style.removeProperty(name);
			for (const name of [...classList]) if (!ALLOWED_CLASSES.test(name)) classList.remove(name);
		});
	}
	return tableCleaner.sanitize(html, {
		ALLOWED_TAGS: ['table', 'thead', 'tbody', 'tr', 'th', 'td', 'div', 'p', 'span', 'b', 'a', 'h3', 'button', 'br'],
		ALLOWED_ATTR: ['class', 'style', 'scope'],
		ALLOW_DATA_ATTR: false
	});
}

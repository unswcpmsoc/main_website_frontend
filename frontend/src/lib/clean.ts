import DOMPurify, { type DOMPurify as Cleaner } from 'dompurify';

// Everything that arrives as HTML from outside the code is cleaned here, in the browser.

let articles: Cleaner | undefined;

/** The YouTube video a frame shows, if it shows one. */
function video(src: string | null): string | undefined {
	return src?.match(
		/^https:\/\/(?:(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{11})(?:[?#]|$)/
	)?.[1];
}

/** A blog post: anything Markdown and KaTeX write, and YouTube videos. No other frames, no forms. */
export function cleanArticle(html: string): string {
	if (!articles) {
		articles = DOMPurify(window);
		articles.addHook('uponSanitizeElement', (node, { tagName }) => {
			if (tagName === 'iframe' && !video((node as Element).getAttribute('src'))) (node as Element).remove();
		});
		articles.addHook('afterSanitizeAttributes', (node) => {
			if (node.tagName === 'IFRAME') {
				const id = video(node.getAttribute('src'));
				if (!id) return node.remove();
				node.setAttribute('src', `https://www.youtube-nocookie.com/embed/${id}`);
				node.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups');
				node.setAttribute('allowfullscreen', '');
				node.removeAttribute('style');
			}
			if (node.tagName !== 'A' || !node.hasAttribute('href')) return;
			// Links lead to a new tab, so that the article stays open; footnotes stay in it
			if (node.getAttribute('href')?.startsWith('#')) return node.removeAttribute('target');
			node.setAttribute('target', '_blank');
			node.setAttribute('rel', 'noopener noreferrer');
		});
	}
	return articles.sanitize(html, {
		ADD_ATTR: ['target'],
		ADD_TAGS: ['iframe', 'semantics', 'annotation'],
		FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'button']
	});
}

/** A leaderboard: the table, its note and its switch. The names in it were chosen by the participants. */
export function cleanLeaderboard(html: string): string {
	return DOMPurify.sanitize(html, {
		ALLOWED_TAGS: ['table', 'thead', 'tbody', 'tr', 'th', 'td', 'div', 'p', 'span', 'b', 'a', 'h3', 'button', 'br'],
		ALLOWED_ATTR: ['class', 'id', 'style', 'scope', 'href']
	});
}

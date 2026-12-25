import type { Marked } from 'marked';

/**
 * One line of the workshop and competition lists reads "When - What: [slides](…), [problems](…)".
 * This sets when, what and the links apart and leaves every sign of the text as it is. Anything else stays an ordinary line.
 */
export function sessionItem(marked: Marked, text: string): string {
	const line = text.trim().replace(/\s*\n\s*/g, ' ');
	const cut = line.search(/:\s*\[/);
	if (cut < 0) return `<li>${marked.parseInline(line)}</li>`;

	const links = marked.parseInline(line.slice(cut + 1).trim());
	const name = line.slice(0, cut);
	const split = name.match(/^((?:\d{4}\s+)?(?:Term|Summer|Winter|T)\b.*?\s+-)\s+(.+)$/);
	const when = split ? `<span class="when">${marked.parseInline(split[1])}</span> ` : '';
	const what = marked.parseInline(split ? split[2] : name);
	return `<li class="session">${when}<span class="what">${what}:</span> <span class="links">${links}</span></li>`;
}

import type { Marked } from 'marked';

/**
 * One line of the workshop and competition lists reads "When - What: [slides](…), [problems](…)".
 * This lays such a line out as when, what and a row of links. Anything else stays an ordinary line.
 */
export function sessionItem(marked: Marked, text: string): string {
	const line = text.trim().replace(/\s*\n\s*/g, ' ');
	const cut = line.search(/:\s*\[/);
	if (cut < 0) return `<li>${marked.parseInline(line)}</li>`;

	const links = (marked.parseInline(line.slice(cut + 1)) as string).match(/<a [\s\S]*?<\/a>/g) ?? [];
	const name = line.slice(0, cut);
	const split = name.match(/^((?:\d{4}\s+)?(?:Term|Summer|Winter|T)\b.*?)\s+-\s+(.+)$/);
	const when = split ? `<span class="when">${marked.parseInline(split[1])}</span>` : '';
	const what = marked.parseInline(split ? split[2] : name);
	return `<li class="session">${when}<span class="what">${what}</span><span class="links">${links.join(' ')}</span></li>`;
}

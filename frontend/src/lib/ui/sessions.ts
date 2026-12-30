import { Marked } from 'marked';

/**
 * The list of the workshops or competitions, written in Markdown by us. `base` is the page's own address: links
 * without one of their own start there. A heading that only repeats `title` is left out, as the page has it already.
 */
export function sessionList(markdown: string, base: string, title = ''): string {
	const marked = new Marked();
	marked.use({
		renderer: {
			heading: ({ text }) => (text === title ? '' : `<h2>${text}</h2>`),
			link: ({ href, text }) => `<a href="${/^(http|\/)/.test(href) ? href : `${base}/${href}`}" target="_blank" rel="noreferrer">${text}</a>`,
			listitem: ({ text }) => sessionItem(marked, text),
			paragraph: ({ text }) => `<p>${text}</p>`
		}
	});
	return marked.parse(markdown) as string;
}

/**
 * One line of the workshop and competition lists reads "When - What: [slides](…), [problems](…)".
 * This sets when, what and the links apart and leaves every sign of the text as it is. Anything else stays an ordinary line.
 */
function sessionItem(marked: Marked, text: string): string {
	const line = text.trim().replace(/\s*\n\s*/g, ' ');
	const colon = line.search(/:\s*\[/); // the one before the first link
	if (colon < 0) return `<li>${marked.parseInline(line)}</li>`;

	const links = marked.parseInline(line.slice(colon + 1).trim());
	const beforeLinks = line.slice(0, colon);
	const whenAndWhat = beforeLinks.match(/^((?:\d{4}\s+)?(?:Term|Summer|Winter|T)\b.*?\s+-)\s+(.+)$/);
	const when = whenAndWhat ? `<span class="when">${marked.parseInline(whenAndWhat[1])}</span> ` : '';
	const what = marked.parseInline(whenAndWhat ? whenAndWhat[2] : beforeLinks);
	return `<li class="session">${when}<span class="what">${what}:</span> <span class="links">${links}</span></li>`;
}

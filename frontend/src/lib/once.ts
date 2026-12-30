import axios from 'axios';

const answers = new Map<string, Promise<unknown>>();

/** The posts of a list that a page can show. One broken post does not take the others with it. */
export function readable<T extends { tags: string[] }>(posts: unknown): T[] {
	if (!Array.isArray(posts)) throw new Error('not a list of posts');
	return posts.filter((post) => post && Array.isArray(post.tags));
}

/** Fetches something once per visit, so that a page somebody comes back to is complete at once. Failures are tried again. */
export function fetchOnce<T>(url: string): Promise<T> {
	let answer = answers.get(url) as Promise<T> | undefined;
	if (!answer) {
		answer = axios.get<T>(url).then(({ data }) => data);
		answers.set(url, answer);
		answer.catch(() => answers.delete(url));
	}
	return answer;
}

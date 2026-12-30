import axios from 'axios';

const answers = new Map<string, Promise<unknown>>();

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

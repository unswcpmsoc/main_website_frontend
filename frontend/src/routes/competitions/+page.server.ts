import { sessionList } from '$lib/ui/sessions';
import markdown from './competitions.md?raw';

// Runs once, when the site is built, so the list is in the page from the start
export const load = () => ({ html: sessionList(markdown, '/competitions', 'Competitions') });

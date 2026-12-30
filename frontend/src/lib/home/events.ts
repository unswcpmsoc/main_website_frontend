import { fetchOnce } from '$lib/fetchOnce';
import { PUBLIC_API_BASE_URL } from '$app/env/public';

export interface UpcomingEvent {
	title: string;
	description: string;
	location: string;
	start: string;
	end: string;
	all_day: boolean;
	recurrence: string | null;
}

export interface Upcoming {
	events: UpcomingEvent[];
	google: string;
	ics: string;
	failed: boolean;
}

const TIME_ZONE = 'Australia/Sydney';

export async function fetchUpcoming(): Promise<Upcoming> {
	const none = { events: [], google: '', ics: '', failed: true };
	if (!PUBLIC_API_BASE_URL) return none;
	try {
		const data = await fetchOnce<any>(`${PUBLIC_API_BASE_URL}/api/events/upcoming/`);
		return {
			events: Array.isArray(data?.events) ? data.events : [],
			google: data?.subscribe?.google ?? '',
			ics: data?.subscribe?.ics ?? '',
			failed: false
		};
	} catch {
		return none;
	}
}

export function formatWhen(event: UpcomingEvent): string {
	const start = new Date(event.start);
	if (Number.isNaN(start.getTime())) return '';
	const day = start.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TIME_ZONE });
	if (event.all_day) return day;
	return `${day} · ${start.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE })}`;
}

/** The calendar day in Sydney, as 2026-12-25. */
export const sydneyDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });

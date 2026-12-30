import type { FigureName } from '$lib/figure/figures';

export const DISCORD = 'https://discord.com/invite/9uxgxHY3pP';
export const FACEBOOK = 'https://www.facebook.com/CPMSoc/';
export const INSTAGRAM = 'https://www.instagram.com/cpmsoc_unsw/?hl=en';

interface Item { title: string; href: string; figure: FigureName; description: string }

/** Every page has its own figure, shown in the menus and beside its title. */
export const menus: { title: string; items: Item[] }[] = [
	{
		title: 'Resources',
		items: [
			{ title: 'Blog', href: '/blog', figure: 'attractor', description: 'Interesting mathematics and computing ideas' },
			{ title: 'CP101', href: '/cp101', figure: 'sorting', description: 'Basics of competitive programming' },
			{ title: 'CM101', href: '/cm101', figure: 'infinity', description: 'Basics of competitive mathematics' }
		]
	},
	{
		title: 'Events',
		items: [
			{ title: 'Weekly Talks', href: '/talks', figure: 'ripple', description: 'Undergraduate mathematics weekly talks' },
			{ title: 'Upcoming Events', href: '/#upcoming-events', figure: 'helicoid', description: "CPMSoc's upcoming workshops, events and activities" },
			{ title: 'Past Workshops', href: '/workshops', figure: 'pile', description: 'Past workshop resources' },
			{ title: 'Past Competitions', href: '/competitions', figure: 'trophy', description: 'Past competition outcomes and resources' }
		]
	},
	{
		title: 'About Us',
		items: [
			{ title: 'Contact', href: '/contact', figure: 'mobius', description: 'Contact us via email or connect on social media' },
			{ title: 'Past Executives', href: '/executives', figure: 'shell', description: 'Past executives, directors and subcommittees' },
			{ title: 'Constitution', href: '/constitution', figure: 'gyroid', description: 'The official constitution of CPMSoc UNSW' },
			{ title: 'Grievances', href: '/grievances', figure: 'rings', description: 'Our grievance resolution policy and form' },
			{ title: 'Sponsors', href: '/sponsors', figure: 'dini', description: 'Sponsors of CPMSoc' }
		]
	}
];

// the footer groups the same pages a little differently
export const footer = [
	menus[0],
	{
		title: 'Competitions',
		items: [
			{ title: 'Workshops', href: '/workshops' },
			{ title: 'Competitions', href: '/competitions' }
		]
	},
	menus[2]
];

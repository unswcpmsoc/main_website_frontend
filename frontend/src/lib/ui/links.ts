export const DISCORD = 'https://discord.com/invite/9uxgxHY3pP';
export const FACEBOOK = 'https://www.facebook.com/CPMSoc/';
export const INSTAGRAM = 'https://www.instagram.com/cpmsoc_unsw/?hl=en';

export const menus = [
	{
		title: 'Resources',
		items: [
			{ title: 'Blog', href: '/blog', what: 'Interesting mathematics and computing ideas' },
			{ title: 'CP101', href: '/cp101', what: 'Basics of competitive programming' },
			{ title: 'CM101', href: '/cm101', what: 'Basics of competitive mathematics' }
		]
	},
	{
		title: 'Events',
		items: [
			{ title: 'Weekly Talks', href: '/talks', what: 'Undergraduate mathematics weekly talks' },
			{ title: 'Upcoming Events', href: '/#upcoming-events', what: "CPMSoc's upcoming workshops, events and activities" },
			{ title: 'Past Workshops', href: '/workshops', what: 'Past workshop resources' },
			{ title: 'Past Competitions', href: '/competitions', what: 'Past competition outcomes and resources' }
		]
	},
	{
		title: 'About Us',
		items: [
			{ title: 'Contact', href: '/contact', what: 'Contact us via email or connect on social media' },
			{ title: 'Constitution', href: '/constitution', what: 'The official constitution of CPMSoc UNSW' },
			{ title: 'Grievances', href: '/grievances', what: 'Our grievance resolution policy and form' },
			{ title: 'Sponsors', href: '/sponsors', what: 'Sponsors of CPMSoc' }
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

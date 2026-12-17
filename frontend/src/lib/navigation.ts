import DiscordLogo from '$lib/assets/navigation/Discord_Logo.svg';
import FacebookLogo from '$lib/assets/navigation/Facebook_Logo.svg';
import InstagramLogo from '$lib/assets/navigation/Instagram_Logo.svg';

export type NavLink = {
    title: string;
    href: string;
    description?: string;
};

export type NavGroup = {
    title: string;
    items: NavLink[];
};

export type NavEntry = NavLink | NavGroup;

export type SocialLink = {
    name: string;
    href: string;
    icon: string;
};

export const navItems: NavEntry[] = [
    {
        title: 'Home',
        href: '/'
    },
    {
        title: 'Events',
        items: [
            {
                title: 'Weekly Talks',
                href: '/talks',
                description: 'Undergraduate mathematics weekly talks'
            },
            {
                title: 'Upcoming Events',
                href: '/#upcoming-events',
                description: "CPMSoc's upcoming workshops, events and activities"
            }
        ]
    },
    {
        title: 'Resources',
        items: [
            {
                title: 'Blog',
                href: '/blog',
                description: 'Interesting mathematics and computing ideas'
            },
            {
                title: 'CP101',
                href: '/cp101',
                description: 'Basics of competitive programming'
            },
            {
                title: 'CM101',
                href: '/cm101',
                description: 'Basics of competitive mathematics'
            },
            {
                title: 'Past Workshops',
                href: '/workshops',
                description: 'Past workshop resources'
            },
            {
                title: 'Past Talks',
                href: '/past-talks',
                description: 'Past talk recordings and resources'
            },
            {
                title: 'Past Competitions',
                href: '/competitions',
                description: 'Past competition outcomes and resources'
            },
            {
                title: 'Past Circles',
                href: '/past-circles',
                description: 'Past circles resources'
            }
        ]
    },
    {
        title: 'About Us',
        items: [
            {
                title: 'Contact',
                href: '/contact',
                description: 'Contact us via email or connect on social media'
            },
            {
                title: 'Constitution',
                href: '/constitution',
                description: 'The official constitution of CPMSoc UNSW'
            },
            {
                title: 'Grievances',
                href: '/grievances',
                description: 'Our grievance resolution policy and form'
            },
            {
                title: 'Sponsors',
                href: '/sponsors',
                description: 'Sponsors of CPMSoc'
            }
        ]
    }
];

export const socialLinks: SocialLink[] = [
    {
        name: 'Discord',
        href: 'https://discord.com/invite/9uxgxHY3pP',
        icon: DiscordLogo
    },
    {
        name: 'Facebook',
        href: 'https://www.facebook.com/CPMSoc/',
        icon: FacebookLogo
    },
    {
        name: 'Instagram',
        href: 'https://www.instagram.com/cpmsoc_unsw/?hl=en',
        icon: InstagramLogo
    }
];

import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_API_BASE_URL: {
		public: true,
		description: 'Where the events and the blog posts come from. Without it the site shows neither.',
		schema: (value) => value ?? ''
	}
});

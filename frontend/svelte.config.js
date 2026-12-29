import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { loadEnv } from 'vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// The scripts written in app.html are allowed by their fingerprint. SvelteKit adds the ones for its own.
const page = readFileSync(new URL('./src/app.html', import.meta.url), 'utf8');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
	([, code]) => /** @type {const} */ (`sha256-${createHash('sha256').update(code).digest('base64')}`)
);

// The API may live on another address than the site
const { PUBLIC_API_BASE_URL } = loadEnv('', import.meta.dirname, 'PUBLIC_');
const api = /** @type {`${string}:${string}`[]} */ (
	URL.canParse(PUBLIC_API_BASE_URL ?? '') ? [new URL(PUBLIC_API_BASE_URL).origin] : []
);

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
		// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
		// See https://svelte.dev/docs/kit/adapters for more information about adapters.
		adapter: adapter({
            pages: 'build',
            assets: 'build',
            fallback: 'index.html'
        }),
        // What a page may load. Scripts: our own and Google Analytics, nothing written into the page.
        csp: {
            mode: 'hash',
            directives: {
                'default-src': ['self'],
                'script-src': ['self', 'https://www.googletagmanager.com', ...inline],
                'style-src': ['self', 'unsafe-inline'],
                'img-src': ['self', 'data:', 'https:'],
                'font-src': ['self', 'data:'],
                'connect-src': [
                    'self',
                    ...api,
                    'https://*.googletagmanager.com',
                    'https://*.google-analytics.com',
                    'https://*.analytics.google.com'
                ],
                'frame-src': ['https://www.youtube-nocookie.com'],
                'object-src': ['none'],
                'base-uri': ['self'],
                'form-action': ['self']
            }
        },
        prerender: {
            handleHttpError: ({ path, referrer, message }) => {
                if (referrer && referrer.includes('/competitions/')) {
                    return;
                }
                console.warn(message);
            }
        }
	},
    compilerOptions: {
        // Since we want to use Svelte 5 only
        runes: true
    }
};

export default config;

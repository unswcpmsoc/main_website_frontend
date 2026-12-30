import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

// The scripts written in app.html are allowed by their fingerprint. SvelteKit adds the ones for its own.
const page = readFileSync(new URL('./src/app.html', import.meta.url), 'utf8');
const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
	([, code]) => `sha256-${createHash('sha256').update(code).digest('base64')}` as const
);

// The API may live on another address than the site
const { PUBLIC_API_BASE_URL } = loadEnv('', import.meta.dirname, 'PUBLIC_');
const api = (
	URL.canParse(PUBLIC_API_BASE_URL ?? '') ? [new URL(PUBLIC_API_BASE_URL).origin] : []
) as `https://${string}.${string}`[];

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', fallback: 'index.html' }),
			alias: { $lib: 'src/lib' },
			// Since we want to use Svelte 5 only
			compilerOptions: { runes: true },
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
				handleHttpError: ({ referrer, message }) => {
					if (referrer?.includes('/competitions/')) return;
					console.warn(message);
				}
			}
		})
	],
	server: {
		proxy: {
			// Shows the real events and posts while developing. Set API_TARGET=http://localhost:8000
			// to use a local backend instead.
			'/api': {
				target: process.env.API_TARGET ?? 'https://unswcpmsoc.com',
				changeOrigin: true
			}
		}
	}
});

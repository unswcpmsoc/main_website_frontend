import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [tailwindcss(), sveltekit()],
    server: {
        port: 5179,
        strictPort: true,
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

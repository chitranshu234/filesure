import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Using a relative base path ('./') lets the built site work cleanly
// both on GitHub Pages subpaths (/filesure/) and on root domains (Vercel/Netlify).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});

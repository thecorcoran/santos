import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command }) => ({
  // Use repo subpath for GitHub Pages production builds, root path for local dev
  base: command === 'build' ? '/santos/' : '/',
  plugins: [react(), tailwindcss()],
}));

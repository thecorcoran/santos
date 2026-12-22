import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'node:child_process';

function getGitShortSha() {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

export default defineConfig(({ command, isPreview }) => ({
  // Use repo subpath for GitHub Pages production builds, root path for local dev
  base: command === 'build' || isPreview ? '/santos/' : '/',
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD_COMMIT__: JSON.stringify(getGitShortSha()),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
}));

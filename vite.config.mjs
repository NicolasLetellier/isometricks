import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // `npm run deploy` publishes this folder with gh-pages
    outDir: 'build',
  },
  test: {
    environment: 'jsdom',
    // keeps the bare it(...) of the existing CRA-era tests working
    globals: true,
  },
});

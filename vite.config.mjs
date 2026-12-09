import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    // React is still 16.10, which has no react/jsx-runtime: compile JSX to React.createElement
    // (every component already imports React).
    react({ jsxRuntime: 'classic' }),
  ],
  optimizeDeps: {
    // The plugin's classic mode doesn't reach the dev dependency scanner, which then defaults to the
    // automatic runtime, fails on the missing react/jsx-dev-runtime and skips pre-bundling.
    rolldownOptions: { transform: { jsx: { runtime: 'classic' } } },
  },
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

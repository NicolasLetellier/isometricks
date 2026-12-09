import { defineConfig } from 'vite';

export default defineConfig({
  // React is still 16.10, which has no react/jsx-runtime: compile JSX to React.createElement
  // (every component already imports React).
  oxc: {
    jsx: { runtime: 'classic' },
  },
  test: {
    environment: 'jsdom',
    // keeps the bare it(...) of the existing CRA-era tests working
    globals: true,
  },
});

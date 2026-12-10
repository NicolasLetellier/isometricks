# Backlog

Future work, one line each, no plan yet. To start an item: write `SPEC.md` if needed, then
`tasks/plan.md` and `tasks/todo.md`. The line stays here until the plan's wrap-up PR removes it
(CLAUDE.md).

Priority: a line can start with **High:** or **Low:**; a line without a mark is normal priority.
Pick the next item from the highest priority first.

- Upgrade React 16 → 18/19 (after the Vite migration; `ReactDOM.render` → `createRoot`; switch to the automatic JSX runtime and drop the classic-runtime settings in `vite.config.mjs`, which also ends the `react/jsx-runtime` warnings at dev start)
- Add ESLint (CRA linted during dev; Vite doesn't)
- Consider deploying with a GitHub Actions workflow instead of `gh-pages` → `master` (changes the repo's Pages settings)
- Add focused tests for geometry and history (exact face `points` strings, half-faces at grid edges, `calculateGridDimensions`, Frame and export viewBox in sync, duplicate face replaced, erase, undo/redo cutting forward history, grid change resetting history, face recolouring, `colorUtils`), no new dependency needed
- Add CI on pull requests (GitHub Actions: `npm ci`, `CI=true npm test`, `npm run build`; nothing checks PRs today)
- Harden the static site: Content-Security-Policy meta tag (possible since the Vite build has no inline script), escape attribute values in the SVG export (defense in depth; colours are already validated). "Enforce HTTPS" is already on in the Pages settings.
- Tidy CRA leftovers: `.gitignore` entries (`.pnp`, `.env.*`, CRA comment), unused `homepage` in `package.json`, an `.nvmrc` for Node 22, blank line before `<!DOCTYPE>` and mixed absolute/relative paths in `index.html`
- Audit accessibility (never checked; keyboard use of the toolbar and dialogs, contrast, labels)
- **Low:** Fix the dev-only React warning "You provided a `checked` prop to a form field without an `onChange` handler" logged when the grid-size dialog opens (the two preset radios in `src/editor/toolbar/GridSize.jsx` have `checked` but no `onChange`; older than the React upgrade, React 16.10 has the same check; visitors don't see it)
- Wrap the app in `<StrictMode>` (`src/index.jsx`; dev-only double renders and effect remounts to catch impure code; a read of the code on 2026-12-10 found every state updater and the one effect safe to run twice, and `Frame.jsx`'s colour computation adds and removes a temporary `div` during render, which is harmless; then go through the app in dev and check the console)

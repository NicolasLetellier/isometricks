# Backlog

Future work, one line each, no plan yet. To start an item: write `SPEC.md` if needed, then
`tasks/plan.md` and `tasks/todo.md`. The line stays here until the plan's wrap-up PR removes it
(CLAUDE.md).

- Upgrade React 16 → 18/19 (after the Vite migration; `ReactDOM.render` → `createRoot`; switch to the automatic JSX runtime and drop the classic-runtime settings in `vite.config.mjs`, which also ends the `react/jsx-runtime` warnings at dev start)
- Add ESLint (CRA linted during dev; Vite doesn't)
- **Most urgent:** upgrade `gh-pages` 2.1.1 → 6.x and move it to `devDependencies` (deploy tool; source of all 8 `npm audit` findings and all 20 open Dependabot alerts left after the Vite migration; during the 2026-12-09 deploy, Node 22 warned `DEP0170: The URL http://git@github.com:… is invalid. Future versions of Node.js will throw an error`, so a Node update could break `npm run deploy`; then close the stale Dependabot branch `dependabot/npm_and_yarn/gh-pages-5.0.0`)
- Re-check the Dependabot alerts once the `gh-pages` upgrade is merged (the Vite migration is merged and deployed)
- Consider deploying with a GitHub Actions workflow instead of `gh-pages` → `master` (changes the repo's Pages settings)
- Add focused tests for geometry and history (exact face `points` strings, half-faces at grid edges, `calculateGridDimensions`, Frame and export viewBox in sync, duplicate face replaced, erase, undo/redo cutting forward history, grid change resetting history, face recolouring, `colorUtils`), no new dependency needed
- Add CI on pull requests (GitHub Actions: `npm ci`, `CI=true npm test`, `npm run build`; nothing checks PRs today)
- Harden the static site: Content-Security-Policy meta tag (possible since the Vite build has no inline script), escape attribute values in the SVG export (defense in depth; colours are already validated). "Enforce HTTPS" is already on in the Pages settings.
- Tidy CRA leftovers: `.gitignore` entries (`.pnp`, `.env.*`, CRA comment), unused `homepage` in `package.json`, an `.nvmrc` for Node 22, blank line before `<!DOCTYPE>` and mixed absolute/relative paths in `index.html`
- Audit accessibility (never checked; keyboard use of the toolbar and dialogs, contrast, labels)

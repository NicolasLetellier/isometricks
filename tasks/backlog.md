# Backlog

Future work, one line each, no plan yet. To start an item: write `SPEC.md` if needed, then
`tasks/plan.md` and `tasks/todo.md`, and remove the line from here.

- Upgrade React 16 → 18/19 (after the Vite migration; `ReactDOM.render` → `createRoot`)
- Add ESLint (CRA linted during dev; Vite doesn't)
- Upgrade `gh-pages` 2.1.1 → 6.x (deploy tool; then close the stale Dependabot branch `dependabot/npm_and_yarn/gh-pages-5.0.0`)
- Triage the Dependabot alerts that remain after the Vite migration
- Consider deploying with a GitHub Actions workflow instead of `gh-pages` → `master` (changes the repo's Pages settings)

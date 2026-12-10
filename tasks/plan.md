# Implementation Plan: tidy CRA leftovers

No SPEC.md: the backlog item is the requirement. **Visitors must see no change**: same pages, same icons,
same manifest, same bundle.

## Survey (2026-12-10)
A search for `react-scripts`, `create-react-app`, `PUBLIC_URL`, `serviceWorker`, `reportWebVitals`,
`browserslist` and `eslintConfig` (outside `docs/decisions/`) finds nothing. What's left is exactly the backlog list:
- `.gitignore`: CRA's header comment and links; `/.pnp`, `.pnp.js` (Yarn Plug'n'Play, which this project doesn't use);
  four `.env.*` lines in CRA's naming.
- `package.json`: `"homepage": "https://isometricks.com"`. CRA used it to build `PUBLIC_URL`. Vite and gh-pages don't read it.
- No `.nvmrc`, although `engines` requires Node ≥ 22.12 (this machine: 22.23.5).
- `index.html`: a blank line before `<!DOCTYPE html>`. The 8 icon links use relative paths (`logo16.png`), while the
  manifest (`/manifest.json`) and the script (`/src/index.jsx`) use absolute ones.

## Decisions (recommended)
- **`.gitignore`**: drop the CRA comment and the two `.pnp` lines. Replace the four `.env.*.local` lines with
  `*.local`, the pattern Vite's own template uses (Vite reads `.env.local` and `.env.[mode].local`, so they must stay ignored).
  Keep `/coverage` (Vitest writes coverage there), `/build`, `.DS_Store` and the npm/yarn logs.
- **`homepage`**: remove it.
- **`.nvmrc`**: `22` (the major version, so it follows 22.x updates; `engines` keeps the ≥ 22.12 minimum).
- **`index.html`**: remove the blank first line; use root-absolute paths (`/logo16.png`) for the icons. Vite's docs
  reference `public/` files that way, and the site is served from the domain root (`base: '/'`).
  `public/info.html` is copied as is and isn't in this item, so it's left alone.
- **No decision record**: these are conventions, not architecture choices. `.nvmrc` goes in CLAUDE.md's
  Commands line.
- **One PR** with the change and the wrap-up (delete the plan files, remove the backlog line), because nothing in it
  needs a decision record. Then **deploy after merge**, so production matches `develop`. The only change visitors
  could see is `index.html`.

## Task List
See `tasks/todo.md`.
1. `.gitignore`, `homepage`, `.nvmrc`, CLAUDE.md
2. `index.html` (blank line and icon paths)
3. Wrap-up in the same PR (delete plan files, remove the backlog line) and open the PR
### Checkpoint: owner merges
4. Deploy with the runbook (owner's go-ahead required)

## Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| An icon or the manifest 404s after the path change | Low | `npm run preview`: every URL that `index.html` references returns 200, as checked in ADR 0001; the built `index.html` diff shows only those paths and the blank line |
| A local `.env` file stops being ignored | Low | `*.local` covers all four old patterns; `git status --ignored` checked with test files |
| Bad deploy | Low | Runbook rollback |

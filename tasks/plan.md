# Implementation Plan: migrate from Create React App to Vite

Source spec: none. This is a tooling migration with no user-facing change, so the goals and scope
below stand in for a spec.

## Overview

Replace `react-scripts` 3.4.1 (CRA, webpack 4, unmaintained since 2023) with Vite for dev server
and build, and Vitest for tests. Users must see **no change in behaviour**. Deployment stays the
same: `npm run deploy` builds into `build/` and `gh-pages` pushes it to `master`, which GitHub Pages
serves at the custom domain isometricks.com.

**Goals**
- `npm start`, `npm run build`, `npm test` and `npm run deploy` keep working, with the same names.
- The app and `info.html` behave the same at https://isometricks.com. The exported SVG of a given
  drawing is byte-identical.
- Most of the open Dependabot alerts go away (122 on 2026-12-09, mostly from CRA's tooling).

**Out of scope** (see `tasks/backlog.md`): any React upgrade, `gh-pages` upgrade, TypeScript,
ESLint, deploying with GitHub Actions.

## Assumptions

1. No visitor needs a browser older than early 2023 (Vite's default targets: Chrome/Edge 111,
   Firefox 114, Safari/iOS 16.4). CRA's `>0.2%` list covered older browsers.
2. Nothing else consumes the CRA build output (no analytics or service worker relies on file names).
3. Node ≥ 22.12 is fine as a requirement. Local Node is 22.23, and there is no CI.

## Architecture Decisions

- **Vite, not Rsbuild/Parcel/Next.js.** The app is a small client-only SPA with no routing and no
  server, so a meta-framework adds nothing. Vite is the most widely used of these tools, and its
  tester (Vitest) shares the same config. Rsbuild would need fewer source changes (it accepts JSX
  in `.js` files), but the extra changes Vite needs are small and mechanical (renaming 10 files).
  Record this as `docs/decisions/0001-migrate-cra-to-vite.md`.
- **Rename files that contain JSX from `.js` to `.jsx`** (10 files). Vite 8 compiles JSX only in
  `.jsx`/`.tsx`, and `.js` is explicitly excluded (checked in `vite@8.4.2` source). Imports have no
  extensions, so they don't change. Utility files (`gridUtils.js`, `colorUtils.js`,
  `downloadUtils.js`) stay `.js`.
- **Classic JSX runtime** instead of bumping React (`oxc: { jsx: { runtime: 'classic' } }` in
  Task 3, then `react({ jsxRuntime: 'classic' })` once the plugin is added in Task 4). The plugin
  defaults to the automatic runtime, which needs `react/jsx-runtime`. That exists only from React
  16.14, and the project is locked at 16.10.0. Every component already does `import React`, so the
  classic runtime works as is, and React stays untouched (CLAUDE.md: ask before upgrading React).
  The React upgrade in the backlog will switch to the automatic runtime.
- **Keep `build/` as the output folder** (`build.outDir: 'build'`; Vite's default is `dist`), so the
  `deploy` script and `.gitignore` stay unchanged.
- **`base: '/'`** (the default): the site is served from the root of a custom domain, not from
  `/<repo>/`. Vite copies `public/` into the build as-is (`copyPublicDir` defaults to true), so
  `CNAME` keeps the custom domain. The relative links in `App.jsx` (`isometricks_logo.svg`,
  `info.html`) still work at the root.
- **Vitest + jsdom** replace CRA's Jest. Vitest disables watch mode when `CI` is set (checked in
  `vitest@5.1.2` source), so the "Done" command `CI=true npm test` stays the same. Enable
  `globals: true` so `App.test` keeps its bare `it(...)`.
- **Tests switch before the build** (Task 3 before Task 4). Vitest can run while CRA still builds
  the app, so every task leaves `npm test`, `npm start` and `npm run build` working.
  `@vitejs/plugin-react` is added in Task 4: its optional Babel peer conflicts with CRA's old
  Babel while `react-scripts` is installed, and Vite compiles JSX without it.
- **Config file is `vite.config.mjs`**, so the ESM config loads without `"type": "module"` in
  `package.json`.
- **Delete CRA's service worker code completely.** Git history shows `serviceWorker.register()` was
  never called (only `unregister()`, since 2019-09-27), so no visitor has a service worker to clean
  up.
- **Keep deploying with `gh-pages` 2.1.1 to `master`.** It only pushes a folder to a branch, which
  is independent of the build tool. Upgrading it, and the stale Dependabot branch, are in the
  backlog, so the deploy path changes one thing at a time.
- **Node ≥ 22.12** is required (Vite 8, Vitest 5, jsdom). Record it in `"engines"`.

New dev dependencies (CLAUDE.md requires approval): `vite`, `@vitejs/plugin-react`, `vitest`,
`jsdom`. Removed: `react-scripts`. **No version changes** to `react`, `react-dom` or `gh-pages`.

## Task List

### Phase 1: Baseline
- [x] Task 1: Record a baseline of the current app
- [x] Task 2: Rename JSX files to `.jsx` (still on CRA)

### Checkpoint: Baseline
- [x] App still runs on CRA after the rename. The reference screenshots and reference SVG are saved.

### Phase 2: Switch the toolchain
- [x] Task 3: Replace Jest (CRA) with Vitest
- [x] Task 4: Replace CRA with Vite for dev and build

### Checkpoint: Toolchain
- [x] `npm start`, `npm run build`, `npm run preview`, `CI=true npm test` all pass
- [x] The built site matches the baseline screenshots. The same drawing exports an SVG identical
      to the reference (same SHA-256). `build/` contains everything from `public/`.
- [x] Human review before the deploy preparation

### Phase 3: Automated export check, deploy preparation and wrap-up
- [x] Task 5: Turn the reference export into a Vitest test
- [x] Task 6: Check the deploy output and write the deploy and rollback steps
- [ ] Task 7: Wrap up: ADR, CLAUDE.md and README, then delete the plan files

### Checkpoint: Complete
- [ ] PR to `develop` reviewed and merged
- [ ] Deployed **only when the user asks**, following the steps from Task 6
- [ ] Dependabot alerts checked again, and the backlog item updated with what's left

Task details: `tasks/todo.md`.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| `CNAME` missing from the deployed build, so the custom domain is lost | High | Check that `build/CNAME` exists before every deploy (Task 6 steps) |
| The deployed site is broken in production | High | Rollback steps written and checked in Task 6, before any deploy |
| JSX left in a `.js` file fails to parse under Vite | Med | Task 2 renames every file that contains JSX. The build fails loudly if one is missed. |
| Old browsers lose support (assumption 1) | Low | Set `build.target` if the user disagrees |
| `file-saver` (CommonJS) import breaks | Low | Vite pre-bundles CommonJS dependencies. The SVG `diff` in the checkpoint catches it. |
| CRA build may not run on Node 22 (webpack 4 + OpenSSL 3) | Low | In Task 1, use `NODE_OPTIONS=--openssl-legacy-provider` if needed, only until Task 4 |

## Open Questions

None open. Answered by the user on 2026-12-09:
1. New dev dependencies `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`: approved.
2. Assumption 1 (browsers from early 2023 and later): approved.

## Review before deploy preparation (2026-12-09)

`/agent-skills:review` and `/agent-skills:ship` (code reviewer, security auditor, test engineer)
on Tasks 1–4: no blocker. Outcomes:
- The test engineer broke `downloadUtils.js` on purpose (broken `file-saver` import, shifted
  viewBox) and the suite still passed: only the manual reference check protects the export, and
  Task 7 deletes it. Hence the new Task 5.
- All browser checks were done in Chrome. A Safari or Firefox check was suggested; the user decided Chrome is enough (2026-12-09).
- Follow-ups went to `tasks/backlog.md` (on the PR #18 branch): focused geometry and history
  tests, CI on PRs, site hardening, CRA leftovers, accessibility audit, and extra notes on the
  React and `gh-pages` upgrades.

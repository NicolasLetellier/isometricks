# 0001: Migrate from Create React App to Vite

## Status
Accepted

## Date
2026-12-09

## Context
The app was built with Create React App (`react-scripts` 3.4.1: webpack 4, Jest, Babel). CRA is no
longer maintained, and this version:
- doesn't build on Node 22 without `NODE_OPTIONS=--openssl-legacy-provider` (webpack 4 and OpenSSL 3);
- was the source of almost all of the 122 Dependabot alerts on `develop` (12 critical, 62 high).

Constraints: a small client-only SPA (React 16.10, no routing, no server), hosted on GitHub Pages
with the custom domain `isometricks.com`, deployed from a developer's machine with
`npm run deploy` = `gh-pages -b master -d build`. Users had to see **no change in behaviour**, and the
deploy had to keep working the same way.

## Decision
Use **Vite 8** for the dev server and the build, and **Vitest 5** (with jsdom) for tests.

How it's set up, and why:
- **JSX files use the `.jsx` extension** (10 files renamed). Vite compiles JSX only in `.jsx`/`.tsx`
  and explicitly excludes `.js`. Imports have no extensions, so none changed. Utility modules stay `.js`.
- **Classic JSX runtime** (`React.createElement`) instead of upgrading React. The automatic runtime
  needs `react/jsx-runtime`, which exists only from React 16.14; the project is on 16.10.0 and every
  component already imports React. Set in `vite.config.mjs` in two places:
  - `react({ jsxRuntime: 'classic' })`;
  - `optimizeDeps.rolldownOptions.transform.jsx.runtime: 'classic'`, because the plugin's classic
    mode doesn't reach Vite's dev dependency scanner, which otherwise uses the automatic runtime,
    fails on the missing `react/jsx-dev-runtime` and skips dependency pre-bundling.
  Known side effect: at dev start Vite prints two harmless *Failed to resolve dependency:
  react/jsx-runtime* / *react/jsx-dev-runtime* warnings, because the plugin always asks to
  pre-bundle them. Both the workaround and the warnings go away with the React upgrade (backlog).
- **Output folder stays `build/`** (`build.outDir`; Vite's default is `dist`), so the `deploy`
  script and `.gitignore` didn't change.
- **`base` stays `/`**: the site is served from the root of a custom domain. Vite copies `public/`
  into the build unchanged, including `CNAME`, which keeps the custom domain.
- **`index.html` moved to the repo root** (Vite's entry point), without `%PUBLIC_URL%`, and loads
  `/src/index.jsx` as a module script.
- **Config file is `vite.config.mjs`**, so the ESM config loads without `"type": "module"` in
  `package.json`.
- **Vitest replaced Jest.** It skips watch mode when `CI` is set, so `CI=true npm test` still runs
  once. `globals: true` keeps the bare `it(...)` of the existing tests.
- **CRA's service worker code was deleted.** Git history shows `serviceWorker.register()` was never
  called (only `unregister()`, since 2019-09-27), so no visitor has a service worker to clean up.
- **The deploy tool didn't change** (`gh-pages` 2.1.1 to `master`): it only pushes a folder to a
  branch, independent of the build tool, so the deploy path changed one thing at a time.
- **Node ≥ 22.12** is required by Vite 8, Vitest 5 and jsdom (`"engines"` in `package.json`).
- **Browser support** follows Vite's default targets: Chrome/Edge 111, Firefox 114, Safari/iOS 16.4
  (browsers from early 2023 on). CRA's `>0.2%` list covered older browsers; the user approved
  dropping them.
- Linting was dropped with CRA (it ran ESLint during dev); adding ESLint back is in the backlog.

Dependencies: added `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom` (dev); removed
`react-scripts` (1569 packages). No version change to `react`, `react-dom`, `file-saver` or `gh-pages`.

## Alternatives Considered

### Rsbuild
- Pros: closest to CRA (webpack-compatible, accepts JSX in `.js` files), so fewer source changes.
- Cons: less widely used than Vite; tests would not share the build config the way Vitest shares
  Vite's.
- Rejected: Vite's extra changes were small and mechanical (renaming 10 files).

### Parcel
- Rejected: no advantage for this app over Vite, which is more widely used and comes with Vitest.

### A framework (Next.js or similar)
- Rejected: the app has no routing and no server; a framework would add concepts and change the
  deploy without any benefit.

### Upgrading React to 16.14 to use the automatic JSX runtime
- Rejected for this change: one config option avoids touching React (CLAUDE.md: ask before
  upgrading React). The React upgrade is a separate backlog item.

## Consequences
- `npm start`, `npm run build`, `npm test` and `npm run deploy` kept their names; `npm run preview`
  was added. The build no longer needs the OpenSSL workaround and takes under a second.
- `npm audit` went from about 122 findings to 8 (1 critical, 4 high, 3 moderate), all from
  `gh-pages` 2.1.1 (deploy tooling on the developer's machine, never shipped to visitors). Its
  upgrade is in the backlog.
- The dev server listens only on `localhost` (CRA listened on all interfaces).
- The production bundle has no inline script and no source maps, which makes a
  Content-Security-Policy possible later (backlog).
- The exported SVG is now covered by an automated test (`src/editor/downloadUtils.test.js`): the
  sample drawing below must export the same 872 bytes the CRA build did.

## Verification (2026-12-09, Node 22.23.5)
- **Sample drawing:** a script drew a fixed drawing in the browser (8×6-face grid, every face type,
  custom face and background colours, an erase, undo and redo) and compared the exported SVG's
  SHA-256 with the CRA build's export (`0054afeb…`, 872 bytes). It matched on the CRA build, after
  the renames, and on Vite's dev server and production build. The script and reference file lived in
  `tasks/baseline/` during the migration and are in git history.
- **Runtime unchanged:** the lockfile has the same versions of `react`, `react-dom`, `scheduler`,
  `prop-types`, `object-assign`, `loose-envify` and `file-saver`. The bundle uses React's production
  build. Total JS went from 165 KB to 160.5 KB. The CSS has the same properties and vendor prefixes.
- **Build output:** every `public/` file is copied byte for byte; all 18 URLs referenced by
  `index.html`, `info.html` and `manifest.json` return 200 from `npm run preview`.
- **Browser (Chrome):** no console errors; editor, palette dropdown and info page match the CRA
  screenshots; hot reload works for CSS and for component edits (React Fast Refresh) without losing
  the drawing. The user decided Chrome is enough (no Safari or Firefox check).
- **Tests:** they fail when `App` is broken on purpose, and the export test fails on a broken
  `file-saver` import, a shifted viewBox or a wrong default background.
- **Review:** a code reviewer, a security auditor and a test engineer reviewed the change before the
  deploy preparation; no blocker. Their follow-ups are in `tasks/backlog.md`.

## Deploy and rollback runbook
Deploy only when asked (CLAUDE.md), from an up-to-date `develop`.

**Before deploying**
1. `git switch develop && git pull`, then `npm ci`, `CI=true npm test`, `npm run build`.
2. Check that `cat build/CNAME` prints `isometricks.com`. Without it, the custom domain is lost.
3. Note the commit that is live now: `git ls-remote origin refs/heads/master` (before this
   migration's first deploy: `f4d4f214e779f7cbb5beb6316e5e838283334ca1`, "Updates", 2022-11-08).
   This is the rollback target.

**Deploy**
4. `npm run deploy`. It rebuilds, then `gh-pages` (6.x since 2026-12-10, see
   [0002](0002-upgrade-gh-pages-to-6.md)) replaces everything on `master` with `build/` (default
   `add: false`, so files that are no longer built are removed) and pushes a commit named
   "Updates". If `build/` is identical to `master`, it makes no commit and `master` stays the same.
   The output must not contain a Node `DEP0170` warning (2.1.1 printed one). GitHub Pages (legacy
   build from `master` `/`, custom domain `isometricks.com`, HTTPS enforced) republishes it within
   a few minutes.

**After deploying** (hard-reload: Pages caches `index.html` for about 10 minutes)
5. https://isometricks.com loads the editor with no console errors and no 404s (look for
   `/assets/index-*.js` and `/assets/index-*.css` in the network tab).
6. https://isometricks.com/info.html loads, and its "Back to editor" link works.
7. Draw something and download the SVG; the file opens. Optionally run the sample drawing script
   on a freshly loaded page, in the browser console; it must return `matchesReference: true`. This
   copies it from git history, with `await` in front, to the clipboard:
   `(printf 'await '; git show "$(git log -1 --format=%H --diff-filter=D -- tasks/baseline/sample-drawing.js)^:tasks/baseline/sample-drawing.js") | pbcopy`
8. Settings → Pages still shows the custom domain `isometricks.com`.

**Rollback** (if any of 5–8 fails)
9. Put the noted commit back on `master`. This is a force push to the production branch, so it needs
   the project owner's explicit go-ahead at the time:
   `git fetch origin && git push --force-with-lease=master:<deployed commit> origin <noted commit>:refs/heads/master`
   (`<deployed commit>` is what `git ls-remote origin refs/heads/master` shows after the deploy; the
   lease refuses the push if `master` moved again meanwhile.)
10. Wait for Pages to republish (a few minutes) and repeat checks 5–8 on the old site. Expected
    recovery time: about 5 minutes. Then find the cause on `develop` before deploying again.

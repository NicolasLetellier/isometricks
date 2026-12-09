# Todo: migrate CRA → Vite

Plan: `tasks/plan.md`. Status: **plan approved 2026-12-09; Tasks 1–6 done; Toolchain checkpoint reviewed (see plan.md).**
Next task: Task 7.

Done for every task = `CI=true npm test` and `npm run build` pass, and the app is checked in the
browser (with Claude in Chrome, against the Task 1 baseline).
One branch and PR to `develop` for the whole migration (`migrate-cra-to-vite`), one commit per task.

---

## Task 1: Record a baseline of the current app

**Description:** Install dependencies with `npm ci` and build and serve the current CRA app. If the
build fails on Node 22, use `NODE_OPTIONS=--openssl-legacy-provider`. Then record the baseline:
- screenshots of the app and of the info page
- a fixed sample drawing, with its steps written here so it can be redrawn exactly (each face
  type, one custom colour, a background colour, a non-default grid size)
- the SVG exported from that drawing, saved as the reference

Save the screenshots and SVG in the scratchpad, not in the repo.

**Acceptance criteria:**
- [x] The current build runs and is served locally, with any workaround noted here
- [x] The sample drawing steps, the screenshots and the reference SVG are saved, with their paths noted here

**Verification:**
- [x] Manual check: drawing, colour change, erase, undo and redo, grid resize, export, info page link

**Dependencies:** None · **Files:** none · **Scope:** XS

## Task 2: Rename JSX files to `.jsx` (still on CRA)

**Description:** Run `git mv` on the 10 files that contain JSX: `src/App.js`, `src/App.test.js`,
`src/index.js`, `src/editor/Editor.js`, `src/editor/frame/Frame.js`,
`src/editor/frame/TrianglesGrid.js`, and the `src/editor/toolbar/` files `CloseDropdownButton.js`,
`GridSize.js`, `Palette.js` and `Toolbar.js`. Imports have no extensions, so no import changes. The
utility `.js` files stay as they are.

**Acceptance criteria:**
- [x] No `.js` file under `src/` contains JSX
- [x] CRA still builds and tests pass (CRA resolves `.jsx`)

**Verification:**
- [x] `CI=true npm test` · `npm run build` · the app loads

**Dependencies:** 1 · **Files:** the 10 renames · **Scope:** S (mechanical)

## Task 3: Replace Jest (CRA) with Vitest

**Description:** Add `vite`, `vitest` and `jsdom`. Create `vite.config.mjs` with
`oxc: { jsx: { runtime: 'classic' } }` and `test: { environment: 'jsdom', globals: true }`. Set the
script to `test: vitest`. CRA still runs `start` and `build`. Keep `App.test.jsx` unchanged.
(`@vitejs/plugin-react` moved to Task 4, see Verification results.)

**Acceptance criteria:**
- [x] `CI=true npm test` runs once and passes. Watch mode in a terminal not checked (see results).
- [x] `npm start` and `npm run build` still work on CRA

**Verification:**
- [x] Break `App` on purpose, check that the test fails, then revert

**Dependencies:** 2 · **Files:** `package.json`, `package-lock.json`, `vite.config.mjs` · **Scope:** S

## Task 4: Replace CRA with Vite for dev and build

**Description:** Remove `react-scripts` and add `@vitejs/plugin-react`. In `vite.config.mjs`,
replace the `oxc.jsx` setting with `react({ jsxRuntime: 'classic' })` and add `build.outDir: 'build'`. Move
`public/index.html` to the repo root, drop `%PUBLIC_URL%` and CRA's comments, and add
`<script type="module" src="/src/index.jsx">`. Scripts: `start: vite`, `build: vite build`,
`preview: vite preview`. Delete `src/serviceWorker.js` and its import and call in `index.jsx`.
Remove `eslintConfig` and `browserslist` from `package.json` and add `"engines": {"node": ">=22.12"}`.

**Acceptance criteria:**
- [x] `npm start` serves the app with hot reload, and `npm run build` writes `build/`
- [x] No `react-scripts`, `process.env` or `%PUBLIC_URL%` is left in `src/` or `index.html`
- [x] `build/` contains everything from `public/` (CNAME, info.html, info.css, SVGs, logos, manifest)

**Verification:**
- [x] `npm run build && npm run preview`, then compare against the Task 1 screenshots, including `close.svg` in the dropdowns
- [x] Run `tasks/baseline/sample-drawing.js` in a freshly loaded page: it returns
      `matchesReference: true` (same SHA-256 as `tasks/baseline/reference.svg`).
- [x] `CI=true npm test` still passes

**Dependencies:** 3 · **Files:** `package.json`, `package-lock.json`, `vite.config.mjs`, `index.html`
(moved), `src/index.jsx`, `src/serviceWorker.js` (deleted) · **Scope:** M

### Checkpoint: Toolchain. See plan.md. Reviewed with the user on 2026-12-09.

## Task 5: Turn the reference export into a Vitest test

**Description:** Add `src/editor/downloadUtils.test.js`, so the export check survives the deletion
of `tasks/baseline/` in Task 7. Mock `file-saver`'s `saveAs` with `vi.mock`, call `buildAndSave`
with the reference drawing's grid (8×6 faces = 8×14 triangles), the `gold` background and the 4
polygons from `tasks/baseline/reference.svg` (points and fills copied verbatim), read the Blob
passed to `saveAs` and compare it with the reference text inlined in the test. No new dependency.

**Acceptance criteria:**
- [x] The test asserts the exported text equals the 872-byte reference exactly, the Blob type is
      `image/svg+xml` and the file name is `isometricks.svg`
- [x] A second test asserts the white background fallback when no background colour is given
- [x] One assertion checks that the real `saveAs` import from `file-saver` is a function (the mock
      would otherwise hide a broken CommonJS import)

**Verification:**
- [x] `CI=true npm test` passes
- [x] Repeat the test engineer's two mutations (a broken `file-saver` import and a shifted export
      viewBox in `downloadUtils.js`): each must now fail the suite; restore the file afterwards

**Dependencies:** 4 · **Files:** `src/editor/downloadUtils.test.js` · **Scope:** S


## Task 6: Check the deploy output and write the deploy and rollback steps

**Description:** Don't deploy and don't push to `master`. Check the build output, then write
below the exact steps for the user's deploy:
- **before:** note the current `origin/master` commit (`f4d4f21` on 2026-12-09) and check `build/CNAME`
- **deploy:** `npm run deploy`
- **after:** the home page loads, `/info.html` loads, there are no 404s in the console, the SVG downloads
- **for the user, before deploying:** load `npm run preview` once in Safari or Firefox and run the
  sample drawing (all checks so far were in Chrome). (`npm test` watching in a terminal: confirmed
  by the user on 2026-12-09.)
- **rollback:** put back the noted commit on `master`. This is a force push to `master`, which
  needs the user's explicit approval at the time. Pages redeploys it in about a minute.

### Deploy and rollback runbook (Task 7 copies this into the decision record)

Deploy only when the user asks, from an up-to-date `develop` after this PR is merged.

**Before deploying**
1. Open `npm run preview` once in Safari or Firefox and run the sample drawing script on a freshly
   loaded page: it must return `matchesReference: true`. All earlier checks were in Chrome. After
   Task 7 the script is only in git history (this finds the commit that deleted it, whatever the
   hashes after the merge):
   `git show "$(git log -1 --format=%H --diff-filter=D -- tasks/baseline/sample-drawing.js)^:tasks/baseline/sample-drawing.js"`.
2. `git switch develop && git pull`, then `npm ci`, `CI=true npm test`, `npm run build`.
3. Check `cat build/CNAME` prints `isometricks.com`. Without it, the custom domain is lost.
4. Note the commit that is live now: `git ls-remote origin refs/heads/master` (on 2026-12-09:
   `f4d4f214e779f7cbb5beb6316e5e838283334ca1`, "Updates", 2022-11-08). This is the rollback target.

**Deploy**
5. `npm run deploy`. It rebuilds, then `gh-pages` 2.1.1 replaces everything on `master` with
   `build/` (default `add: false`: the old `static/`, `service-worker.js`, `precache-manifest.*.js`
   and `asset-manifest.json` are removed) and pushes a commit named "Updates". GitHub Pages
   (legacy build from `master` `/`, custom domain `isometricks.com`, HTTPS enforced) republishes it
   within a few minutes.

**After deploying** (hard-reload: Pages caches `index.html` for about 10 minutes)
6. https://isometricks.com loads the editor with no console errors and no 404s (look for
   `/assets/index-*.js` and `/assets/index-*.css` in the network tab).
7. https://isometricks.com/info.html loads, and its "Back to editor" link works.
8. Draw something and download the SVG; the file opens. Optionally run the sample drawing script on
   the live site: `matchesReference: true`.
9. Settings → Pages still shows the custom domain `isometricks.com`.

**Rollback** (if any of 6–9 fails)
10. Put the noted commit back on `master`. This is a force push to the production branch, so it needs
    the user's explicit go-ahead at the time:
    `git fetch origin && git push --force-with-lease=master:<deployed commit> origin f4d4f214e779f7cbb5beb6316e5e838283334ca1:refs/heads/master`
    (`<deployed commit>` is what `git ls-remote origin refs/heads/master` shows after the deploy;
    the lease refuses the push if `master` moved again meanwhile.)
11. Wait for Pages to republish (a few minutes) and repeat checks 6–9 on the old site. Expected
    recovery time: about 5 minutes. Then find the cause on `develop` before deploying again.

**Acceptance criteria:**
- [x] `build/CNAME` is `isometricks.com`, and `build/index.html` links hashed files under `/assets/`
- [x] The steps are written here, and the rollback command is checked against the remote's current state

**Verification:**
- [x] Serve `build/` with `npm run preview` once more and repeat the after-deploy checks locally

**Dependencies:** 5 · **Files:** `tasks/todo.md` · **Scope:** XS

## Task 7: Wrap up: ADR, CLAUDE.md and README, then delete the plan files

**Description:** Write `docs/decisions/0001-migrate-cra-to-vite.md` (why Vite, alternatives,
consequences including the approved browser targets, Verification results and the deploy and
rollback runbook copied from this file, since the deploy happens after this file is deleted). Update `CLAUDE.md` with the commands
(`preview`, Vitest), "Create React App" → Vite, the `index.html` location, `.jsx` files and the Node
version. Update README's "Under the hood" section, which links to CRA. Then delete
`tasks/plan.md`, `tasks/todo.md` and `tasks/baseline/`, as CLAUDE.md requires for a finished plan.

**Acceptance criteria:**
- [ ] The decision record exists, covers each decision in the plan's "Architecture Decisions" and
      contains the deploy and rollback runbook from Task 6
- [ ] `tasks/backlog.md`: drop "check Enforce HTTPS" from the hardening line (already on, Task 6)
- [ ] No mention of CRA or `react-scripts` is left in the docs, except in the decision record's history
- [ ] `tasks/plan.md`, `tasks/todo.md` and `tasks/baseline/` are deleted in the final commit of the PR

**Verification:**
- [ ] `grep -ri "create react app\|react-scripts" --exclude-dir=node_modules .` only matches the decision record

**Dependencies:** 5, 6 · **Files:** `docs/decisions/0001-…md`, `CLAUDE.md`, `README.md`, `tasks/plan.md`, `tasks/todo.md`, `tasks/baseline/` · **Scope:** S

---

## Verification results

### Task 1 (2026-12-09, Node 22.23.5)
- `npm ci` installs 1622 packages. `npm run build` fails on Node 22 with `ERR_OSSL_EVP_UNSUPPORTED`
  (webpack 4); `NODE_OPTIONS=--openssl-legacy-provider npm run build` works. Needed until Task 4.
- `CI=true npm test`: 1 passed.
- Build served with `python3 -m http.server 5051 --bind 127.0.0.1` from a copy of `build/`. Checked
  with Claude in Chrome: the editor loads with no console messages, the info link opens `info.html`,
  the palette dropdown shows `close.svg`.
- **Sample drawing:** `tasks/baseline/sample-drawing.js`, pasted into a freshly loaded page. It sets
  the grid to 8×6 faces (112 triangles), draws each face type, applies custom left/top/background
  colours, draws two more faces, erases one, then undoes and redoes the erase. It captures the export
  in the page, so no file is downloaded. Note: the palette's face colour handlers are on the
  `<polygon>` inside each button.
- **Reference export:** `tasks/baseline/reference.svg` (872 bytes, sha256 `0054afeb…a02899a`).
- **Screenshots** (session scratchpad only; regenerate from the CRA build on `develop` if lost):
  editor with the sample drawing, palette dropdown, info page.

### Task 2 (2026-12-09)
- 10 files renamed with `git mv`; no import changed. No `.js` file under `src/` contains JSX
  (`downloadUtils.js` only has SVG in template strings).
- `CLAUDE.md` updated in the same commit: it named `Editor.js` and `App.test.js`.
- `CI=true npm test`: 1 passed (`src/App.test.jsx`). `npm run build` (with the OpenSSL workaround) succeeds.
- Browser: sample drawing script on the served build gives an export identical to
  `tasks/baseline/reference.svg` (`diff` empty). No console errors. Screenshot matches the baseline.

### Task 3 (2026-12-09)
- **Deviation:** `npm install -D @vitejs/plugin-react` fails with ERESOLVE. Its optional peer
  `@rolldown/plugin-babel` wants `@babel/core` ^7.29, and `react-scripts` 3.4.1 pins an older one.
  Rather than `--legacy-peer-deps`, the plugin moves to Task 4 (after `react-scripts` is removed).
  Vite 8 compiles `.jsx` itself; the classic runtime is set with `oxc: { jsx: { runtime: 'classic' } }`
  (option checked in rolldown's types).
- Installed `vite` ^8.4.2, `vitest` ^5.1.2, `jsdom` ^31.0.1. npm converted `package-lock.json` from
  lockfile v1 to v3 (one-time) and changed 9 existing packages, so CRA was re-checked below.
- Config is `vite.config.mjs`: as `.js` in a CommonJS package, Vite warned that ESM config is
  unsupported by its future native config loader.
- `CI=true npm test`: 1 passed, no warnings. Breaking `App` on purpose makes it fail
  (`ReferenceError`); reverted.
- Watch mode not checked: Vitest also skips watch when stdin isn't a TTY, as in the agent's shell.
  Check `npm test` once in a terminal.
- CRA still works: `npm run build` compiles; served build gives `matchesReference: true` with the
  sample drawing. `npm start` compiles and serves the app (in a non-interactive shell CRA 3.4.1
  needs `CI=true`, or its dev server exits as stdin closes).
- `tasks/baseline/sample-drawing.js` now returns the export's SHA-256 and `matchesReference`, so
  comparisons don't depend on copying the SVG text by hand.

### Task 4 (2026-12-09)
Two commits: the build switch, then the service worker removal.
- `react-scripts` removed (1569 packages), `@vitejs/plugin-react` ^6.3.1 added. `package.json`:
  scripts `start: vite`, `build: vite build`, `preview: vite preview`; `eject`, `eslintConfig` and
  `browserslist` removed; `"engines": {"node": ">=22.12"}` added. `homepage` kept (harmless metadata).
- `public/index.html` → `index.html`: `%PUBLIC_URL%/manifest.json` → `/manifest.json`, CRA's template
  comments removed, `<script type="module" src="/src/index.jsx">` added.
- **Fix found in the browser check:** with `react({ jsxRuntime: 'classic' })` the dev server's
  dependency scan still used the automatic runtime, failed on `react/jsx-dev-runtime` and skipped
  pre-bundling (read in the plugin's code: classic mode sets `oxc.jsx` but not
  `optimizeDeps.rolldownOptions`). Fixed with `optimizeDeps.rolldownOptions.transform.jsx.runtime:
  'classic'` in `vite.config.mjs`.
- **Known warnings, harmless:** at dev start Vite prints *Failed to resolve dependency:
  react/jsx-runtime* and *react/jsx-dev-runtime, present in client 'optimizeDeps.include'*. The
  plugin always lists them for pre-bundling; React 16.10 doesn't have them, so Vite skips them.
  They go away with the React upgrade (backlog).
- `npm run build`: no OpenSSL workaround needed, built in under 1 s. `build/` has every `public/`
  file byte-identical (`cmp`), `CNAME` = `isometricks.com`, `index.html` links
  `/assets/index-*.js` and `/assets/index-*.css`; `close.svg` is inlined as a data URI.
- `CI=true npm test`: 1 passed.
- `npm run preview`, checked in Chrome: no console messages; sample drawing `matchesReference: true`;
  editor, palette dropdown (with `close.svg`) and info page match the baseline screenshots (the grid
  is larger only because the browser window was taller: the frame fills the window height).
- `npm start` (Vite dev server), checked in Chrome: only Vite's connection messages; sample drawing
  `matchesReference: true`; hot reload works for CSS (style changed with the drawing kept) and for
  a component edit (React Fast Refresh, drawing kept). Test edits reverted.
- After deleting `src/serviceWorker.js`: no `process.env`, `PUBLIC_URL`, `react-scripts` or
  `serviceWorker` left in `src/`, `index.html`, `vite.config.mjs` or `package.json`; rebuild, tests
  and the preview's sample drawing check pass again.
- `CLAUDE.md` updated in the build-switch commit: Vite instead of CRA, `npm run preview`,
  "upgrading React / Vite".

### Task 5 (2026-12-09)
- `src/editor/downloadUtils.test.js`: 3 tests (exact sample export with type and file name, white
  background fallback, real `file-saver` exports `saveAs`). `CI=true npm test`: 2 files, 4 tests
  passed.
- The test's expected text, evaluated outside Vitest, is identical to `tasks/baseline/reference.svg`
  (872 bytes, sha256 `0054afeb…`).
- Mutations of `downloadUtils.js`, each restored from a copy afterwards (`git diff` empty):
  `import { saveAsX as saveAs }` fails both export tests; viewBox `y` shifted from half an edge
  to a full edge fails the exact-export test; default background `'transparent'` fails the
  fallback test.
- `CLAUDE.md` "Tests are minimal" line updated to list the new test.
- The user confirmed `npm test` watches in a terminal (open item from Task 3).

### Task 6 (2026-12-09)
- `origin/master` is `f4d4f214e779f7cbb5beb6316e5e838283334ca1` ("Updates", 2022-11-08), same via
  `git ls-remote`. GitHub Pages API: legacy build from `master` `/`, `cname` `isometricks.com`,
  `https_enforced: true`, status `built`.
- `npm run build`: same hashed file names as the Task 4 build checked in Chrome
  (`index-DuC7jmGk.js`, `index--PyzmxXA.css`), so the bundle is byte-identical to that build.
  `build/CNAME` = `isometricks.com`.
- Compared with `master`, the deploy removes `asset-manifest.json`, `precache-manifest.*.js`,
  `service-worker.js` and `static/`, and adds `assets/` (gh-pages 2.1.1 default `add: false`, read
  in `node_modules/gh-pages/lib/index.js`).
- `npm run preview`: all 18 URLs referenced by `index.html`, `info.html` and `manifest.json`
  (plus `/`, `/info.html`, `/CNAME`) return 200.
- Rollback command checked with `git push --dry-run --force-with-lease=master origin
  f4d4f214…:refs/heads/master`: authenticates, "Everything up-to-date" (no-op today, since `master`
  is at that commit). The commit exists locally.
- Found while writing the runbook: Task 7 deletes this file before the deploy happens, so the
  runbook must move into the decision record (added to Task 7).

## Open questions
See `tasks/plan.md` → Open Questions.

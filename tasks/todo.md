# Todo: upgrade React 16.10 → 19

Status: plan approved 2026-12-10 (decisions in `tasks/plan.md`). Tasks 1–4 done; PR open against `develop` from `upgrade-react-to-19`. Next: owner merges (checkpoint C), then task 5 (deploy).

Checks for every task ("standard checks"): `CI=true npm test`, `npm run build`, and in Chrome on `npm start`:
no console errors or warnings, and the sample drawing script returns `matchesReference: true`. To copy it to the clipboard:
`(printf 'await '; git show "b219264^:tasks/baseline/sample-drawing.js") | pbcopy`

## Task 1: React 18.3.1 and createRoot
**Acceptance criteria:**
- [x] `react` and `react-dom` at `^18.3.1` (npm updates the lockfile)
- [x] `src/index.jsx`: `createRoot(document.getElementById('root')).render(<App />)` from `react-dom/client`
- [x] `src/App.test.jsx`: `createRoot` + `act` from `react`, `IS_REACT_ACT_ENVIRONMENT`, `root.unmount()`. It still
      fails when `App` is broken on purpose
- [x] Before upgrading, note the JS bundle size from `npm run build` (currently 160.51 kB / 51.91 kB gzip)
**Verification:** standard checks. The console has no React 18.3 deprecation warnings
**Files:** `package.json`, `package-lock.json`, `src/index.jsx`, `src/App.test.jsx` · **Scope:** S

**Results (2026-12-10):** React 18.3.1, a single copy of each package, npm audit 0. Tests 4/4, no warnings in the test output. The smoke test now also checks
that an `<svg>` was rendered (with `createRoot`, a render that never happens would not throw), and it fails when `App` throws.
Bundle: 160.51 kB / 51.91 kB gzip (16.10) → 168.60 kB / 55.61 kB (18.3). Chrome on `npm start`: sample drawing
`matchesReference: true` (112 triangles, 872 bytes, hash `0054afeb…`). No React 18.3 deprecation warnings.
**Found, older than this change:** opening the grid-size dialog logs, in dev only, "You provided a `checked` prop to a form field without an
`onChange` handler" (the two preset radios in `GridSize.jsx` lines 113–130). React 16.10 has the same check
(checked in the 16.10.0 package), so the upgrade didn't cause it. Not fixed here (out of scope), proposed for the backlog.

## Task 2: Automatic JSX runtime
**Acceptance criteria:**
- [x] `vite.config.mjs`: remove `jsxRuntime: 'classic'` and the `optimizeDeps.rolldownOptions` workaround with its comments
- [x] The dev server starts without the `react/jsx-runtime` / `react/jsx-dev-runtime` warnings
- [x] (Owner decided: remove) bare `React` imports removed, hook imports kept, in a separate commit
**Verification:** standard checks; `grep -rn "React\." src` finds nothing that depends on the removed imports
**Files:** `vite.config.mjs` (+ up to 10 `.jsx` files) · **Scope:** S–M

**Results (2026-12-10):** `vite.config.mjs` is down to `react()`, its `outDir` and the test settings. `vite --force` starts with no jsx-runtime
warnings. Removed the bare `React` imports from 10 files (in a separate commit). Two files that were left with two blank lines at the
top now have one, as before. No `React.` references are left in `src`. Tests 4/4, build OK (168.72 kB / 55.66 kB gzip).
Chrome on `npm start`, after each of the two commits: sample drawing `matchesReference: true`. The only console message is the known `GridSize`
warning (backlog, **Low**).

## Checkpoint A: on 18.3, console clean, sample drawing matches. Commit both tasks ✔

## Task 3: React 19.3.1
**Acceptance criteria:**
- [x] `react` and `react-dom` at `^19.3.1`, `npm ls react react-dom` shows a single copy of each
- [x] `npm audit` still at 0
- [x] Note the new bundle size
**Verification:** standard checks on `npm start` **and** on `npm run build && npm run preview`; palette dropdown,
grid size dialog, erase, undo/redo, download, info page and its back link all work by hand
**Files:** `package.json`, `package-lock.json` · **Scope:** XS

**Results (2026-12-10):** React 19.3.1, a single copy of each package, npm audit 0, tests 4/4 (no warnings), build OK.
**Bundle: 247.61 kB / 78.36 kB gzip** (18.3: 168.72 / 55.66; 16.10: 160.51 / 51.91). The bundle uses React's production build (no
dev-only warning text in it); React 19's `react-dom/client` is simply bigger. That's +22.7 kB gzip over 18.3, +26.5 kB over 16.10.
Sample drawing `matchesReference: true` on `npm start` (only the known `GridSize` warning) and on `npm run preview` (console empty).
By hand on preview: draw left/top faces, palette open/close, undo, grid-size dialog → desktop preset → new grid (drawing and history
reset), info page → "Back to editor" all work.

## Checkpoint B: on 19, everything checked in dev and in preview ✔

## Task 4: Docs and PR
**Acceptance criteria:**
- [x] New `docs/decisions/0003-upgrade-react-to-19.md` (why, why stop at 18.3 first, why no StrictMode or Testing Library,
      bundle size before and after, verification)
- [x] CLAUDE.md: "React 16 hooks" → React 19; replace the classic-runtime invariant (depends on open question 1)
- [x] Open the PR against `develop`. Also added the StrictMode item to the backlog (owner's decision)
**Files:** `docs/decisions/0003-…md`, `CLAUDE.md` · **Scope:** S

## Checkpoint C: owner merges the PR; delete the branch locally and on GitHub, pull `develop`

## Task 5: Production deploy (owner's explicit go-ahead required)
**Acceptance criteria:**
- [ ] Runbook in ADR 0001: steps 1–3 (note the rollback commit), 4 deploy (new "Updates" commit expected this
      time), 5–8 including the sample drawing on the live site
- [ ] If any check fails: runbook rollback (force push needs a second go-ahead)
**Files:** none · **Scope:** XS

## Task 6: Wrap-up PR
**Acceptance criteria:**
- [ ] ADR 0003 updated with the deploy results
- [ ] Delete `tasks/plan.md` and `tasks/todo.md`; remove the React item from `tasks/backlog.md`
- [ ] PR against `develop`
**Files:** `docs/decisions/0003-…md`, `tasks/*` · **Scope:** S

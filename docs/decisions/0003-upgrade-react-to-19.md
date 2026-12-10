# 0003: Upgrade React from 16.10 to 19.3

## Status
Accepted

## Date
2026-12-10

## Context
The app ran on `react` / `react-dom` 16.10.0 (2019). That version:
- has no `react/jsx-runtime`, so the Vite setup needed two classic-runtime workarounds, which made the
  dev server print two warnings at startup ([0001](0001-migrate-cra-to-vite.md));
- gets no more updates, and neither does React 18 any more.

The code uses very little of React's API (about 1060 lines of JSX): function components with
`useState` / `useEffect`, `onClick` / `onChange` on elements, and `ReactDOM.render` in `src/index.jsx`
and the smoke test. None of the APIs that React 17–19 removed or changed: no class components,
`defaultProps`, `propTypes`, refs, context, `findDOMNode`, `e.persist()` or `document` listeners, and no
`setState` outside React event handlers (so React 18's automatic batching changes nothing). Users had to see
**no change in behaviour**, and the exported SVG had to stay byte-identical.

## Decision
Upgrade to **React 19.3.1** with **`createRoot`** and the **automatic JSX runtime**. Order of the
commits (one PR, one deploy):
1. **React 18.3.1 + `createRoot`** (`react-dom/client`) in `src/index.jsx` and the smoke test. 18.3 is
   18.2 plus a warning for every API that 19 removes: a clean console there showed the code was ready for 19.
2. **Automatic JSX runtime:** `vite.config.mjs` is back to a plain `react()`. The bare
   `import React from 'react'` lines were removed from the 10 files (hook imports kept). CLAUDE.md's
   rule that every JSX file must `import React` is replaced.
3. **React 19.3.1.** No code change was needed.

Also decided:
- **Smoke test:** `createRoot` + `act` from `react` with `IS_REACT_ACT_ENVIRONMENT`, and it now checks
  that the `<svg>` was rendered. With `createRoot`, a render that never happens would not throw.
  **No Testing Library** (a new dependency that the smoke test doesn't need).
- **No `<StrictMode>` in this change:** it changes dev behaviour (double renders and effects), and this
  change was meant to change nothing. It's in the backlog as a separate step.

## Alternatives considered

### Stop at React 18.3
- Pros: bundle 22.7 kB gzip smaller than 19.
- Cons: React 18 gets no more updates; the code needed nothing more to run on 19.
- Rejected: the owner accepted the bundle size of 19 (below).

### Upgrade to 19 in one step
- Rejected: going through 18.3 costs one extra install, and its deprecation warnings check for
  problems that 19 would only report as errors.

### Keep the `import React` lines
- Pros: smaller diff.
- Rejected: they are unused with the automatic runtime and would mislead readers. There is no linter yet to flag them.

## Consequences
- **JS bundle** (`npm run build`, kB / gzip kB): 16.10: 160.51 / 51.91 · 18.3: 168.72 / 55.66 ·
  **19.3: 247.61 / 78.36**. It is React's production build; React 19's `react-dom/client` is
  bigger. The site has no size budget and the owner accepted the +26.5 kB gzip.
- The dev server no longer prints the `react/jsx-runtime` warnings.
- `npm audit` stays at 0.
- Still there and older than this change: a dev-only React warning when the grid-size dialog opens
  (`checked` without `onChange` in `GridSize.jsx`). React 16.10 has the same check. It's a **Low** item in the backlog.

## Verification (2026-12-10, Node 22, Chrome)
After each step (18.3, automatic runtime, removing the imports, 19.3):
- `CI=true npm test` 4/4, with no React warnings in the output. The smoke test fails when `App` throws.
  `npm run build` passes.
- The sample drawing script (git history: `b219264^:tasks/baseline/sample-drawing.js`) returns
  `matchesReference: true` (872 bytes, SHA-256 `0054afeb…`) on `npm start`, and for 19.3 also on
  `npm run preview`. No new console messages: no React 18.3 deprecation warnings, and the preview console was empty.

For 19.3, also by hand on `npm run preview`: drawing faces, palette open/close, undo, grid-size dialog →
desktop preset (drawing and history reset), info page and "Back to editor".

## Production deploy (2026-12-10, after merging #23)
- Runbook in 0001: steps 1–3 passed (rollback target `60422c7`). `npm run deploy` printed only
  `Published`, with no warning. It created `master` commit `9f1bed6` "Updates", whose tree is
  byte-identical to `build/`. Only the JS file and `index.html` changed.
- Live checks once Pages had built `9f1bed6`: every main page and file returns 200, the live `index.html` and JS
  match the build byte for byte, and the Pages settings are unchanged (isometricks.com, HTTPS enforced, `master` `/`).
  In Chrome on https://isometricks.com, the sample drawing returns `matchesReference: true`, the info page's
  "Back to editor" link works, and the console is empty. No rollback was needed.

# Implementation Plan: upgrade React 16.10 → 19

No SPEC.md: the backlog item is the requirement. **Users must see no change in behaviour**, and the
exported SVG must stay byte-identical. CLAUDE.md asks for approval before upgrading React. This plan
is that request.

## Overview
The app is on `react` / `react-dom` 16.10.0 (2019). Upgrading:
- replaces `ReactDOM.render`, which was removed in React 19, with `createRoot`;
- lets us use the automatic JSX runtime and remove the two classic-runtime workarounds from
  `vite.config.mjs`. That also removes the `react/jsx-runtime` warnings printed when the dev server starts (ADR 0001);
- keeps the app on a supported React version. Latest: 19.3.1; last 18.x: 18.3.1.

## Survey of the code (2026-12-10)
React API surface is tiny (~1060 lines of JSX):
- `ReactDOM.render` in `src/index.jsx`, `ReactDOM.render` + `unmountComponentAtNode` in `src/App.test.jsx`.
  Both were removed in 19.
- Everything else is function components with `useState` / `useEffect` (one effect, in `Editor.jsx`).
- **None** of the APIs that React 17–19 removed or changed: no class components, `defaultProps`,
  `propTypes`, refs, `forwardRef`, context, `findDOMNode`, string refs, `e.persist()`, `document` listeners.
- Events: only `onClick` / `onChange` on elements. React 17's change to where events are attached and
  the removal of event pooling don't affect them.
- No `setState` outside React event handlers (no timers, promises or native listeners), so React 18's
  automatic batching changes nothing.
- `colorUtils.js` touches the DOM directly (a temporary `div` to compute a colour). That doesn't go through
  React and works the same way.
- `@vitejs/plugin-react` 6 and Vitest 5 support React 18 and 19.

## Architecture Decisions
- **Target 19.3.1, stopping at 18.3.1 first.** 18.3 is the same as 18.2 plus warnings for every API that
  19 removes, so a clean console on 18.3 shows the code is ready for 19. Each step is its own commit and
  is checked separately. The two steps ship together in one PR and one deploy.
- **`createRoot` without `<StrictMode>`.** StrictMode would run effects twice in dev. That's a separate,
  optional improvement, not part of an upgrade where nothing should change.
- **Smoke test uses `act` from `react`** (React 18.3+ exports it there; `react-dom/test-utils` is
  deprecated) with `globalThis.IS_REACT_ACT_ENVIRONMENT = true`. No Testing Library: adding a
  dependency needs approval and the smoke test doesn't need it.
- **Automatic JSX runtime** once on 18.3 (it exists since 16.14). Remove both classic-runtime
  settings in `vite.config.mjs`.
- **Proof that behaviour didn't change:** the export test (byte-exact SVG) plus the sample drawing script from
  git history (`b219264^:tasks/baseline/sample-drawing.js`), run in the browser on the dev server and on
  the production build. It must still return `matchesReference: true`.

## Task List
See `tasks/todo.md`.

1. React 18.3.1 + `createRoot` (index.jsx, smoke test)
2. Automatic JSX runtime (vite.config.mjs, maybe `import React` lines: see open question 1)
### Checkpoint A: on 18.3, console clean in dev (no deprecation warnings), sample drawing matches
3. React 19.3.1
### Checkpoint B: on 19, same checks + production build checked in `npm run preview`
4. Docs (ADR 0003, CLAUDE.md, the comment in vite.config.mjs) and open the PR against `develop`
### Checkpoint C: PR merged by the owner
5. Production deploy with the runbook (**owner's go-ahead required**)
6. Wrap-up PR (ADR results, delete plan files, backlog)

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Some behaviour changes in a way the tests can't see (rendering, events) | Med | Sample drawing script (covers every face type, colours, erase, undo/redo) in dev and in the build; manual check of the palette, grid size dialog and info page |
| Bigger JS bundle (react-dom 19 vs 16) | Low | Record the size before and after in the ADR; no budget exists, the user decides if it matters |
| `createRoot` renders asynchronously, so the smoke test asserts before React has rendered | Low | Wrap the render in `act()` |
| Old browsers | Low | React 19 needs the same modern browsers as Vite's targets (2023+), which ADR 0001 already accepted |
| Bad deploy | Med | Runbook rollback (force-with-lease to the commit noted before deploying, owner go-ahead, about 5 min) |

## Decisions by the owner (2026-12-10)
1. Remove the bare `import React` lines once the automatic runtime is on (own commit), and update the CLAUDE.md invariant.
2. Go to React 19 (18.3 is only a stop to check for warnings).
3. Deploy right after the PR is merged.
4. Plan approved, including the React upgrade (CLAUDE.md asks for approval).
5. (After task 3) React 19's bundle size (+26.5 kB gzip over 16.10) is acceptable; StrictMode goes to the backlog (normal priority).

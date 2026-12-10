# Implementation Plan: focused tests for geometry and history

No SPEC.md: the backlog item is the requirement. **Tests only: no change to app code**, so the build must
stay byte-identical to what's deployed on `master` (`912c709`), and no deploy is needed.

## Survey (2026-12-10)
- **Existing tests:** `src/App.test.jsx` (smoke test: the app renders an `<svg>`) and `src/editor/downloadUtils.test.js`
  (`buildAndSave` with mocked `file-saver`: the sample drawing exports the exact 872-byte CRA-era SVG, white default
  background, `saveAs` named export). Vitest 5 + jsdom 31, `globals: true`.
- **`gridUtils.js`** exports `trianglesMapBuilder`, `calculateGridDimensions`, `TRIANGLE_EDGE_LENGTH`. The
  geometry (`giveTriangleOrientation`, `giveTriangleData`) is internal, but every result can be reached through
  `trianglesMapBuilder(w, h)[x][y]` → `{ orientation, triangleCoord, topFaceCoord, leftFaceCoord, rightFaceCoord }`.
  Half-faces: a face whose fourth vertex would fall outside the grid (top row, bottom row, left/right edge, with a
  `width/100` tolerance on the right) is the triangle alone.
- **`colorUtils.js`** exports `cssColorSyntaxValidator` (a pure regex), `gridContrastedGrey` and `textContrastedGrey`
  (DOM: a temporary `div` + `getComputedStyle`, then a luminance threshold; if parsing fails they `console.log` the
  error and return a fallback). jsdom 31 converts colours to `rgb(…)` (checked: `gold` → `rgb(255, 215, 0)`).
  **Probable existing bug:** the parser's alpha group is `\d\.\d`, so `rgba(0, 0, 0, 0.25)` (two decimals) probably
  fails to parse and falls back.
- **History logic** (duplicate face replaced, erase, undo/redo, cutting forward history, face recolouring, reset on grid
  change) is inside the `Editor` component and isn't exported, so it can only be tested **through the rendered app**.
  That's what the sample drawing script already does.
- **What the tests can rely on in the DOM:** the drawn faces are the `<polygon>` children of `svg.Frame-svg` (the grid
  triangles sit in `g.TrianglesGrid`). The click layer is the last `g.TrianglesGrid`; its polygons are in x-major order,
  so index = `x * heightInTriangles + y`. Toolbar buttons have stable classes (`left`, `top`, `right`, `erase`,
  `backward`, `forward`, `download`, `grid-size`, `palette`), and history buttons are `disabled` when unavailable.
  Face recolouring = the palette's "color existing faces" checkbox (`#color-change`) and then a face target.
  `GridSize` converts height in faces to triangles (`faces*2+2`); width is used as given.

## Architecture Decisions
- **Vitest + jsdom, no new dependency.** A real-browser runner (Playwright / Vitest browser mode) would also
  cover layout and the production bundle, but it's a new dependency and needs a browser in CI. Out of scope.
  The browser script stays the post-deploy check (runbook step 7).
- **Granular tests (owner's request):** one `describe` per exported function or behaviour, and **one `it` per case**,
  using `it.each` tables for case lists (each colour syntax, each grid edge, each face of each orientation). A failure
  then names the exact case. The end-to-end sample stays one scenario because its steps depend on each other, but it
  checks the drawn faces after **each step** (grid, each face, each colour, erase, undo, redo, export), so a
  failure shows which step broke. History behaviours are separate tests, each with its own small drawing.
- **The sample reference is in one place:** move `SAMPLE_GRID_IN_TRIANGLES`, `SAMPLE_POLYGONS` and `SAMPLE_EXPORT` from
  `downloadUtils.test.js` to `src/editor/sampleDrawing.fixture.js`, imported by both tests. The app doesn't import
  it, so the build doesn't change.
- **Two kinds of tests:**
  - *Unit tests* for `gridUtils` and `colorUtils`, next to their modules (`gridUtils.test.js`, `colorUtils.test.js`).
  - *App flow tests* in `src/App.flow.test.jsx`: render `<App />` with `createRoot` + `act`, use the same click and
    input technique as the sample script, and read the drawn faces from the DOM or the export from the mocked `saveAs`.
    One `it` per behaviour, each with a fresh render.
- **The tests record today's behaviour.** Exact `points` strings are copied from the current output, and anchored
  to the CRA-era sample (its four face strings must equal `trianglesMapBuilder(8, 14)` entries), so they don't just
  copy whatever the code outputs today.
- **If a test exposes a bug** (e.g. the alpha one): the test asserts today's behaviour with a comment that names the bug,
  and the bug goes to the backlog. No app code changes in this plan.
- **Each test file must fail when something is broken on purpose.** The checks: reorder a face's points, change
  `faces*2+2`, shift only the Frame viewBox, remove the forward-history cut, stop erase at the first match. Revert
  each one afterwards.
- **One PR** with the tests and the wrap-up (no deploy: the build doesn't change). **Decision record 0004** covers the testing
  approach (jsdom flow tests instead of a browser runner, fixture, tests that record today's behaviour), because those are choices
  a future session should not redo.

## Task List
See `tasks/todo.md`.
1. Shared sample fixture (`downloadUtils.test.js` unchanged in behaviour)
2. `gridUtils.test.js`
3. `colorUtils.test.js`
### Checkpoint A: unit tests done, each fails when broken on purpose
4. `App.flow.test.jsx`: the sample drawing, from clicks to the byte-exact export, + Frame/export viewBox in sync
5. `App.flow.test.jsx`: history and editing behaviours
### Checkpoint B: all tests pass, fail when broken on purpose, build identical to `master`
6. Docs and wrap-up (ADR 0004, CLAUDE.md test line, backlog, delete plan files) and open the PR

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| jsdom behaves differently from Chrome (events, computed colours) | Med | The flow test must produce the same 872-byte export as the browser script did in Chrome; any difference stops the task |
| Flaky tests from async rendering | Med | Every event goes through `act()`; no timers or `wait()` (the browser script's 150 ms waits aren't needed with `act`) |
| Tests copy today's bugs into assertions | Low | Each one is commented and added to the backlog, never hidden |
| Slow test run (16×39 default grid = 624 triangles × 2 layers per render) | Low | Flow tests set a small grid first, as the script does; measure the total time (today ~3 s) |
| Tests too tied to the DOM (class names) | Low | Only toolbar classes the script already used for a year; selectors are helpers at the top of the file |

## Decisions by the owner (2026-12-10)
1. Fixture at `src/editor/sampleDrawing.fixture.js`.
2. No `historyUtils.js` refactor in this plan; it goes to the backlog (done in task 1's commit).
3. Decision record 0004, one PR, no deploy.
4. The rules (tests record today's behaviour, bugs found go to the backlog, breaking on purpose, granular `it`s) are approved.

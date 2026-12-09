# isometricks

Browser isometric drawing tool (isometricks.com). React 16 hooks, Vite (Node ≥ 22.12), plain CSS per component.

## Commands
- `npm start` (Vite dev server) · `npm test` (Vitest + jsdom; `CI=true` runs once) · `npm run build` · `npm run preview`
- `npm run deploy` = build + push `build/` to `master` via gh-pages → **production**. Don't run unless asked.
  Deploy checks and rollback: runbook in `docs/decisions/0001-migrate-cra-to-vite.md`.

## Git
- PRs target `develop`. `master` holds only the deployed build.
- Branch and commit names: kebab-case descriptions.
- Once a PR is merged, delete its branch locally and on GitHub (`git branch -D`: merges rewrite
  commits), then check out `develop` and pull.

## Map (src/editor/)
- `Editor.jsx`: all state and logic (active face, colours, erase, dialogs, undo/redo history of polygon stacks).
- `gridUtils.js`: triangle geometry · `frame/`: SVG rendering · `toolbar/`: controls and dialogs
- `colorUtils.js`: CSS colour validation and contrast · `downloadUtils.js`: SVG export
- `public/info.html`: static info page.

## Invariants (easy to break)
- Face `points` strings are always "top vertex first, then clockwise". Duplicate and erase detection
  compare these strings for **equality**, so never reformat or round them differently.
- Grid height is entered in faces but stored in triangles: `faces*2+2`.
- The SVG viewBox (in Frame and in the export) crops half a row at the top and the bottom. Keep both in sync.
- Changing the grid dimensions resets the drawing history (useEffect in Editor).
- JSX uses the classic runtime (React 16.10 has no `react/jsx-runtime`): every file with JSX must
  `import React`, and must be `.jsx` (Vite doesn't compile JSX in `.js`).
- Every new action while navigating history cuts off the forward history.

## Conventions
- Function components with hooks; components are default exports, utils are named exports at file bottom.
- State lives in `Editor.jsx` and is passed down as props + setters (no context/store).
- Each component has a sibling `.css` file with the same name.
- Plain JavaScript (no TypeScript); comments explain the "why" of geometry and history logic.

## Boundaries
- Ask before adding a dependency or upgrading React / Vite.
- Never run `npm run deploy` or push to `master` unless explicitly asked.
- Tests are minimal (`App.test.jsx` smoke test, `downloadUtils.test.js` exact SVG export); when changing geometry or history logic, prefer adding a focused test.

## Docs & working files (all committed)
- Workflow: agent-skills plugin (enabled in `.claude/settings.json`). **Every session must first
  load the `using-agent-skills` skill** (a SessionStart hook in `.claude/settings.json` reminds), then pick the skill for the task's phase
  (spec → plan → build → test → review → ship).
- Spec of the feature in progress: `SPEC.md`.
- Plan and task list: `tasks/plan.md`, `tasks/todo.md`, for the **one** piece of work in progress.
  They are the handoff between sessions: keep status, next task, verification results and open
  questions there, and read them (plus `git status`) before resuming work.
- Future work: `tasks/backlog.md`, one line per item, no plan until it's started.
- Decisions (the why): `docs/decisions/NNNN-kebab-title.md`.
- Create these only when first needed; don't add empty templates.
- Done (each change) = `CI=true npm test` and `npm run build` pass, and the change is checked in the browser.
- Done (a whole plan) = its final PR also writes or updates the decision record(s) for the choices
  made, deletes `SPEC.md`, `tasks/plan.md` and `tasks/todo.md` (git history keeps them), and removes
  the item from the backlog. Every plan's last task is this wrap-up.

## Maintaining this file
When a change makes anything above false (new file, new invariant, changed workflow), update
this file in the same change. Keep it short: only what isn't obvious from a quick look at the code.

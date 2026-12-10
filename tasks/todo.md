# Todo: tidy CRA leftovers

Status: plan approved 2026-12-10 (no decision record, a single PR, deploy after merge). Task 1 done on branch `tidy-cra-leftovers`. Next: task 2.

## Task 1: .gitignore, homepage, .nvmrc
- [x] `.gitignore` as in the plan; `touch .env.local .env.production.local && git status --short --ignored` shows both as ignored (then delete them)
- [x] `homepage` removed from `package.json`; `npm ci`, `CI=true npm test`, `npm run build` pass
- [x] `.nvmrc` = `22`; CLAUDE.md mentions it (in the intro line, next to Node ≥ 22.12)
**Files:** `.gitignore`, `package.json`, `.nvmrc`, `CLAUDE.md` · **Scope:** S

**Results (2026-12-10):** `.env.local`, `.env.production.local`, `.env.development.local` all shown as ignored (`!!`), then deleted.
`npm ci` (0 vulnerabilities), tests 4/4, build OK with the same bundle (`index-BJg8fkqm.js`). Lockfile unchanged.

## Task 2: index.html
- [ ] No blank line before `<!DOCTYPE html>`; icon links use `/logo*.png`
- [ ] `npm run build`: the diff of `build/index.html` against `origin/master`'s shows only those changes; the bundle file names are unchanged
- [ ] `npm run preview`: every URL in `build/index.html` and `manifest.json` returns 200; in Chrome the favicon shows, the editor loads, and the console is empty
**Files:** `index.html` · **Scope:** XS

## Task 3: Wrap-up in the same PR
- [ ] Delete `tasks/plan.md` and `tasks/todo.md`; remove the "Tidy CRA leftovers" line from `tasks/backlog.md`
- [ ] Open the PR against `develop`

## Checkpoint: owner merges; delete the branch locally and on GitHub, pull `develop`

## Task 4: Deploy (owner's explicit go-ahead required)
- [ ] Runbook steps 1–8; expected new `master` commit changes only `index.html`

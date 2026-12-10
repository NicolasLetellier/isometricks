# Todo: upgrade gh-pages 2.1.1 → 6.3.0

Status: plan approved 2026-12-10. Tasks 1–3 done; PR open against `develop` from `upgrade-gh-pages-to-6`. Next: owner reviews and merges (checkpoint B), then task 4.

## Task 1: Upgrade gh-pages and move it to devDependencies
**Acceptance criteria:**
- [x] `package.json`: `gh-pages` is in `devDependencies` as `^6.3.0` and no longer in `dependencies`
- [x] `npm ls gh-pages` → 6.3.0; lockfile updated by npm, not edited by hand
- [x] `npm audit` reports 0 findings (or each remaining one is explained in the PR)

**Results (2026-12-10, Node 22):** `npm uninstall gh-pages && npm install -D gh-pages@^6.3.0`; npm audit: 8 → 0.
Clean `npm ci` OK, `CI=true npm test` 4/4 pass, `npm run build` OK, `npx gh-pages --version` → 6.3.0.
Instead of a browser check: every file in `build/` has the same git blob hash as the live `origin/master` tree,
so visitors get exactly the same site.
Also fixed the `tasks/backlog.md` header to match CLAUDE.md.

**Verification:** `npm ci` from a clean `node_modules`, `CI=true npm test`, `npm run build`,
`npx gh-pages --version`
**Files:** `package.json`, `package-lock.json` · **Scope:** XS

## Task 2: Dry-run deploy without pushing
**Acceptance criteria:**
- [x] `npm run build && npx gh-pages -b master -d build --no-push` succeeds, with **no DEP0170** warning
- [x] The commit in `node_modules/.cache/gh-pages/<repo>` contains exactly the files in `build/`, including
      `CNAME` = `isometricks.com`, and nothing else (diff `git ls-tree -r --name-only HEAD` against `find build -type f`)
- [x] ~~Its message is "Updates" and its parent is the current `origin/master`~~ No commit was made (see below);
      `git ls-remote origin refs/heads/master` hasn't changed
- [x] Afterwards, clear the cache with `npx gh-pages-clean` so the dry-run commit can't be pushed later

**Results (2026-12-10):** output: only `Published`, no warning. `master` stayed at `60422c7` (the 2026-12-09 deploy) before and
after. The cache clone's HEAD is `60422c7` itself: 6.x only commits if `git diff-index --quiet HEAD` finds changes
(`lib/git.js`), and `build/` is byte-identical to `master`, so there was nothing to commit. The tree has every
`build/` file with the same blob hashes, including `CNAME` = `isometricks.com`, and no other files.
`npx gh-pages-clean` removed the cache.
**Effect on task 4:** while the app code doesn't change, the real deploy makes no new commit, so `master` and the
live site stay exactly as they are. That deploy only proves that 6.x can clone, check and push with no
DEP0170 warning, and the risk is close to zero.
**Files:** none (commands only; record the results here) · **Scope:** XS

## Checkpoint A: PR ready
- [ ] Tests and build pass; dry-run results recorded above; `npm start` editor works in the browser

## Task 3: Docs in the same PR
**Acceptance criteria:**
- [x] ADR 0001 runbook: "`gh-pages` 2.1.1" → 6.x in step 4, and add "no DEP0170 warning" as a check
- [x] New `docs/decisions/0002-upgrade-gh-pages-to-6.md`: why it was upgraded (audit, DEP0170), why we went straight to 6.x,
      why devDependencies, how it was checked (dry run)
- [x] CLAUDE.md still correct (checked: no edit needed). ADR 0001's historical mentions of 2.1.1 (Decision, Consequences) are left as they were
- [x] Open the PR against `develop`
**Files:** `docs/decisions/0001-…md`, `docs/decisions/0002-…md` · **Scope:** S

## Checkpoint B: PR reviewed and merged by the owner; delete the branch locally and on GitHub, then pull `develop`

## Task 4: Production deploy (owner's explicit go-ahead required)
**Acceptance criteria:**
- [ ] Runbook steps 1–3 (note the rollback commit), 4 deploy, 5–8 checks all pass; no DEP0170 in the output
- [ ] `master` is still `60422c7` (no new commit expected, see task 2) or, if `develop` changed the app in the meantime,
      the new "Updates" commit has exactly the files in `build/`
- [ ] If any check fails: runbook rollback (force push needs a second go-ahead)
**Files:** none · **Scope:** XS

## Task 5: Dependabot clean-up
**Acceptance criteria:**
- [ ] Close the Dependabot `gh-pages-5.0.0` PR with a comment linking our PR, and delete its branch
- [ ] `gh api repos/:owner/:repo/dependabot/alerts --jq '[.[]|select(.state=="open")]|length'` → 0, or list
      the ones left over in the backlog
**Files:** none (GitHub actions, outward-facing; confirm first) · **Scope:** XS

## Task 6: Wrap-up PR
**Acceptance criteria:**
- [ ] ADR 0002 updated with the deploy and Dependabot results
- [ ] Delete `tasks/plan.md` and `tasks/todo.md`; remove the gh-pages item and the "re-check Dependabot alerts" item from `tasks/backlog.md`
- [ ] PR against `develop`
**Files:** `docs/decisions/0002-…md`, `tasks/*` · **Scope:** S

## Open questions
None. The owner's decisions are in `tasks/plan.md`.

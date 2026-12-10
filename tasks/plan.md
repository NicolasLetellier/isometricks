# Implementation Plan: upgrade gh-pages 2.1.1 → 6.3.0

No SPEC.md: the backlog item is the requirement. **Deploys must behave exactly as before**: `npm run deploy`
replaces `master` with `build/`, keeps `CNAME`, and makes one commit named "Updates". It also removes
`npm audit` findings and the Node DEP0170 warning.

## Overview
`gh-pages` is the deploy tool (`npm run deploy` = `gh-pages -b master -d build`). Version 2.1.1 causes
all 8 `npm audit` findings (1 critical, 4 high, 3 moderate) and the 20 open Dependabot alerts. It
also prints `DEP0170` under Node 22: `filenamify-url` → `humanize-url` call `url.parse()` on the
remote `git@github.com:…`, which a future Node version will reject, and then `npm run deploy` stops
working. 6.3.0 (2025-01-02) is the latest version. It names the cache folder with plain
`filenamify` (no URL parsing) and supports Node ≥ 10.

## Findings (read from the 6.3.0 package, 2026-12-10)
- The defaults that matter to us are the same as in 2.1.1: `add: false` (replace everything),
  `dotfiles: false`, `message: 'Updates'`, `history: true`, `remote: origin`.
  `CNAME` has no leading dot, so `dotfiles: false` still includes it.
- New options we don't need: `--nojekyll`, `--cname` (we ship `public/CNAME` → `build/CNAME`).
- Cache moves from `node_modules/gh-pages/.cache` to `node_modules/.cache/gh-pages` (find-cache-dir).
  This has no effect on us. To clear it: `npx gh-pages-clean`.
- New dependencies: commander 13, fs-extra 11, globby 11, async 3, email-addresses, filenamify 4,
  find-cache-dir 3.

## Architecture Decisions
- **Go straight to 6.3.0**, not 3 → 4 → 5 → 6 one at a time. The CLI flags we use (`-b`, `-d`) and
  the defaults have not changed. A dry run checks the result before any deploy.
- **Move to `devDependencies`**. It's only a deploy tool and never ships to visitors (Vite bundles from
  `src/`, so where it is listed has no effect on the bundle).
- **Check without touching production**: `gh-pages -b master -d build --no-push` builds the real
  commit in the local cache clone. We compare that commit's tree with `build/` and with the
  current `master`, and nothing gets pushed.
- **Production deploy is a separate task, gated on the owner's explicit go-ahead** (CLAUDE.md), and
  follows the existing runbook including its rollback.
- Moving to a GitHub Actions deploy is out of scope (it stays in the backlog).

## Task List
See `tasks/todo.md`.

1. Upgrade and move to devDependencies (package.json + lockfile)
2. Dry-run deploy (`--no-push`) and compare trees
### Checkpoint A: PR ready (tests, build, dry run, audit)
3. Update the runbook in ADR 0001 and add ADR 0002, in the same PR
### Checkpoint B: PR merged into develop
4. Production deploy with the runbook (**owner go-ahead required**)
5. Dependabot clean-up: close the stale `gh-pages-5.0.0` branch/PR, re-check alerts
6. Wrap-up: delete plan files, update the backlog

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Deploy drops `CNAME` → custom domain lost | High | Dry run checks `CNAME` in the commit tree; runbook step 2 and step 8 |
| 6.x pushes a different file set (dotfiles, leftover files) | Med | Compare the dry-run tree with `ls -R build` and with `origin/master` |
| Stale 2.1.1 cache clone confuses 6.x | Low | 6.x uses a different cache folder; delete `node_modules/gh-pages/.cache` after `npm ci` anyway |
| A dev install no longer installs `gh-pages` | Low | `npm ci` installs devDependencies by default; deploys run from a dev machine |
| Bad deploy | Med | Runbook rollback (force-with-lease to the noted commit, owner go-ahead, ~5 min) |

## Decisions by the owner (2026-12-10)
- Deploy to production right after the PR is merged (task 4).
- Close the Dependabot `gh-pages-5.0.0` PR with a comment linking our PR, and delete its branch (task 5).
- Backlog items stay until the wrap-up PR (CLAUDE.md). The backlog header said otherwise and was corrected in task 1.

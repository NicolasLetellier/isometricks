# 0002: Upgrade gh-pages from 2.1.1 to 6.3.0 and make it a dev dependency

## Status
Accepted

## Date
2026-12-10

## Context
`npm run deploy` = `gh-pages -b master -d build` pushes `build/` to `master`, which GitHub Pages
serves at `isometricks.com` (see [0001](0001-migrate-cra-to-vite.md) and its runbook). After the
Vite migration, `gh-pages` 2.1.1 (2019) was:
- the source of all 8 `npm audit` findings (1 critical, 4 high, 3 moderate) and of the 20 open
  Dependabot alerts;
- a risk for the deploy: under Node 22 it printed `DEP0170: The URL http://git@github.com:… is
  invalid. Future versions of Node.js will throw an error`. The warning comes from its
  `filenamify-url` → `humanize-url` dependencies, which call `url.parse()` on the remote to name the
  cache folder. A future Node version could make `npm run deploy` fail.

It was listed in `dependencies`, although it never ships to visitors (Vite bundles from `src/`).

## Decision
Upgrade to **`gh-pages` 6.3.0** (latest, 2025-01-02) in a single step, and move it to
**`devDependencies`**. The `deploy` script is unchanged.

Why this is safe, from reading the 6.3.0 package:
- The defaults we rely on are the same as in 2.1.1: `add: false` (replace everything on the branch),
  `dotfiles: false` (`CNAME` has no leading dot, so it's still included), `message: 'Updates'`,
  `remote: origin`, and the `-b`/`-d` flags.
- 6.x names its cache folder with plain `filenamify` (no URL parsing), which removes the DEP0170 warning.
- The cache moves from `node_modules/gh-pages/.cache` to `node_modules/.cache/gh-pages`; `npx gh-pages-clean` empties it.
- 6.x only commits when something changed (`git diff-index --quiet HEAD`), so deploying an
  unchanged build makes no new commit.
- New options `--cname` and `--nojekyll` aren't needed: `public/CNAME` is copied into `build/`.

## Alternatives considered

### Upgrade one major version at a time (3 → 4 → 5 → 6)
- Rejected: we use two flags and the defaults, and those didn't change. A dry run against the real
  repo checks the final version directly. Intermediate versions would each need the same check and
  bring no extra safety.

### Merge Dependabot's `gh-pages-5.0.0` branch
- Rejected: it is stale (based on the pre-Vite tree) and stops at 5.0.0. It is closed in favour of
  this change.

### Deploy with a GitHub Actions workflow instead of `gh-pages`
- Not now: it changes the repo's Pages settings and the deploy path. Upgrading keeps the deploy as
  it is and fixes the urgent issues. It stays in `tasks/backlog.md`.

## Consequences
- `npm audit` went from 8 findings to 0.
- `npm ci` still installs `gh-pages` (devDependencies are installed by default). Deploys run from
  a developer's machine, so a production-only install would not need it.
- The deploy runbook in 0001 now refers to 6.x and checks that no DEP0170 warning is printed.

## Verification (2026-12-10, Node 22)
- Clean `npm ci`, `CI=true npm test` (4/4) and `npm run build` pass; `npx gh-pages --version` → 6.3.0.
- **Build unchanged:** every file in `build/` has the same git blob hash as the deployed
  `origin/master` tree (`60422c7`, the 2026-12-09 deploy).
- **Dry run against the real repo:** `npx gh-pages -b master -d build --no-push` printed only
  `Published` (no warning). Its working copy had exactly the files in `build/`, including `CNAME` =
  `isometricks.com`. Because nothing changed, it made no commit. `master` stayed at `60422c7`. The cache
  was then cleared with `npx gh-pages-clean`.

## Production deploy (2026-12-10, after merging #21)
- Runbook in 0001: steps 1–3 passed (rollback target `60422c7`). `npm run deploy` printed only
  `Published`, with no DEP0170 warning. As expected, it made no commit: `master` is still `60422c7`,
  and Pages didn't republish.
- Live checks: `/`, `/info.html`, both `/assets/index-*` files and `/manifest.json` return 200. The live
  `index.html` is byte-identical to the build. The Pages settings still show the custom domain
  `isometricks.com`, HTTPS enforced, source `master` `/`. Steps 6 and 7 (back link, draw and download)
  were not repeated: the files served are the ones checked on 2026-12-09. No rollback was needed.
- Dependabot: its PR #12 (`gh-pages` 5.0.0) was closed with a link to #21 and its branch deleted.
  Open alerts on `develop`: 0 (all 133 alerts fixed).

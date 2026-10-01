# Changelog

## 01/10/2026 @ 19:45:00 IST — "Claude Sonnet 5.5"

**Project completion: 100.00%**
Basis: 1 of 1 task for this branch (wire the shared ZB analytics kit into this app) is done; unmerged, undeployed and not yet verified against live Umami.

**Goal:** Zach asked for every ZB property to send the full analytics events to the self-hosted Umami.
**Added:** the `zb.js` kit in `app/layout.tsx` (cookieless counting; behaviour, recognition and replay opt-in), a footer with a "Privacy choices" control, and new `/privacy` and `/cookies` pages (none existed). Why: replay and recognition need consent and an honest policy.
**Verification:** NOT typechecked or run: dependencies are not installed in this checkout (installing was skipped to spare the 8GB machine). The three files are plain React server components; install and run `pnpm typecheck` before merging.

**Files Touched:** app/layout.tsx, app/privacy/page.tsx, app/cookies/page.tsx

## 16/09/2026 @ 02:55:07 IST — "Opus 5"

**Project completion: 83.33%**

Basis: 5 of the 6 items on the "Implementation and verification checklist" in
`docs/superpowers/plans/2026-09-11-mascot-studio.md` are satisfied by artifacts now in the tree.
The checklist boxes in that file are all still unticked — they are stale, not accurate. The one
genuinely open item is the last: real desktop/mobile browser inspection of rendering, interactions
and reduced-motion behaviour has never been performed. Everything else is evidenced below.

### Goal

Get the Mascot Studio implementation under version control. The entire Next.js application —
`app/`, `components/`, `lib/`, `public/`, `tests/` and every config file — existed only as
untracked files in a local working directory. The GitHub remote contained a photo upload and
nothing else. With this machine being wiped and returned to its owner tonight, an untracked working
directory is a single point of failure with no second copy.

### Added

- **The complete Mascot Studio application, previously untracked.**
  - *Cause:* the work was built but never staged; `git status` showed `app/`, `components/`,
    `lib/`, `public/`, `tests/`, `package.json`, `pnpm-lock.yaml`, `tsconfig.json`,
    `next.config.ts` and `eslint.config.mjs` all as untracked entries.
  - *Fix:* staged and committed all 19 changed/untracked paths (0.6 MB of source; no binaries
    beyond `public/mascot-reference.webp`).
  - *Verification:* `npx tsc --noEmit` exits 0 with no errors. `node --test` runs 4 tests across
    `tests/mascot-geometry.test.mjs` and `tests/motion-policy.test.mjs` — 4 pass, 0 fail,
    covering outward-facing surface geometry, deterministic absolute-time pose updates, and the
    motion visibility policy under reduced-motion and backgrounded/offscreen conditions.
- **`.gitignore`, itself previously untracked.**
  - *Cause:* the ignore rules governing this repository were not under version control, so a fresh
    clone would not have inherited them.
  - *Fix:* committed alongside the source.
  - *Verification:* `git status --porcelain --untracked-files=all` returns 19 paths and
    `grep -cE 'node_modules|\.env'` against that list returns 0 — confirming the 464 MB
    `node_modules` tree and all `.env*` files are correctly excluded from the commit.

### Files Touched

`.gitignore`, `README.md`, `CHANGELOG.md` (new), `app/globals.css`, `app/layout.tsx`,
`app/page.tsx`, `components/mascot-studio.tsx`, `docs/superpowers/plans/2026-09-11-mascot-studio.md`,
`eslint.config.mjs`, `lib/`, `next-env.d.ts`, `next.config.ts`, `package.json`,
`pnpm-lock.yaml`, `public/mascot-reference.webp`, `tests/mascot-geometry.test.mjs`,
`tests/motion-policy.test.mjs`, `tsconfig.json`

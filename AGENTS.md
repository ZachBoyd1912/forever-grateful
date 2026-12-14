# AGENTS.md

Notes for anyone — human or agent — changing the Forever Grateful mascot studio.

## Test commands

Run from the repository root with Node.js 22.18+ and pnpm 10:

```sh
pnpm install --frozen-lockfile   # once per checkout
pnpm typecheck                  # tsc --noEmit
pnpm lint                       # eslint .
pnpm test                       # node --test tests/*.test.mjs
```

- Never run a production build on a low-spec machine. This repository intentionally has no build script.
- Do not start a dev server just to verify a documentation change.
- If you touch geometry, pose timing or motion policy, add or update a test under `tests/`.
- The analytics/privacy branch from 01/10/2026 was never typechecked, run or checked against live Umami. Verify it before merging or deploying, and say so plainly if you cannot.

## Docs rules

- Documentation lives in `README.md`, `docs/`, `AGENTS.md` and `LICENSE`. Keep code comments in the code.
- Write in Forever Grateful's voice: this is the brand's mascot concept, for the brand, not ZB Automations.
- Never claim a check you did not run. Mark unverified work as unverified and point at `CHANGELOG.md`.
- When the tree changes, update the repo map in `README.md` and the reading order in `docs/README.md`.
- Keep the client's material private: no brand artwork, reference images or unreleased designs outside this repository.

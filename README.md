# Forever Grateful Mascot Studio

An interactive 3D mascot concept for the Forever Grateful streetwear brand, built from one flat print.

**Status (14/12/2026):** concept prototype for visual review. The 01/10/2026 analytics/privacy branch is **unverified and unmerged** — its changes were never typechecked or run, and were never checked against live Umami. See [CHANGELOG.md](CHANGELOG.md).

## What this is

A small Next.js + Three.js studio that turns the brand's mascot print into a draggable volumetric character you can pause, reset and compare side by side with the original artwork. It is for the brand owner, the designer and anyone reviewing likeness before a final sculpt is approved.

This is a 3D interpretation of a single flat print, with inferred depth and hidden surfaces. It is a concept for visual review, not an approved final sculpt. Shopify, storefront pages and production domain configuration are not part of this prototype.

## Overview

```mermaid
flowchart LR
    P["Flat print<br/>IMG_0533.HEIC"] --> C["Mascot concept<br/>inferred depth, hidden surfaces"]
    C --> S["Studio preview<br/>drag, pause, reset, compare"]
    S --> R["Brand review<br/>likeness check"]
```

## Quick start

Use Node.js 22.18+ and pnpm 10 (the exact pnpm version is pinned in `package.json`):

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:3000>. Drag the character to rotate, use the pause/reset controls, and select **See the original** to compare with the supplied print. Keyboard users can focus the canvas and use arrow keys; Home restores the reference camera.

## Repo map

```text
forever-grateful/
├── app/
│   ├── layout.tsx              # page shell, footer and privacy-choices control
│   ├── page.tsx                # Mascot Studio page
│   ├── globals.css             # responsive presentation
│   ├── privacy/page.tsx        # privacy policy (unverified branch)
│   └── cookies/page.tsx        # cookie policy (unverified branch)
├── components/
│   └── mascot-studio.tsx       # preview interface and accessible controls
├── lib/mascot/
│   ├── create-mascot.ts        # procedural character and local pose animation
│   ├── scene.ts                # renderer, camera, input, resize, cleanup
│   └── motion-policy.mjs       # reduced-motion and visibility policy
├── tests/
│   ├── mascot-geometry.test.mjs
│   └── motion-policy.test.mjs
├── docs/
│   ├── README.md               # reading-order index
│   └── superpowers/plans/2026-09-11-mascot-studio.md
├── public/mascot-reference.webp # browser-friendly viewing copy
├── IMG_0533.HEIC               # original reference print
├── photo.jpeg                  # older empty placeholder
├── AGENTS.md
├── CHANGELOG.md
├── LICENSE
├── README.md
├── package.json
├── pnpm-lock.yaml
├── next.config.ts
├── tsconfig.json
└── eslint.config.mjs
```

`IMG_0533.HEIC` is the original print supplied by the brand and `photo.jpeg` is an older empty placeholder that predates this work; neither is served by the app — `public/mascot-reference.webp` is the viewing copy the studio displays.

## Architecture

The studio is split so each piece owns one job: the geometry builder owns the character, the scene owns rendering and lifecycle, the motion policy decides whether animation may run, and React owns the accessible controls.

```mermaid
flowchart LR
    MC["Mascot creation<br/>lib/mascot/create-mascot.ts<br/>volumetric geometry + local pose"] --> SC["Scene<br/>lib/mascot/scene.ts<br/>renderer, camera, input, resize, cleanup"]
    SC --> MP["Motion policy<br/>lib/mascot/motion-policy.mjs<br/>reduced motion + visibility"]
    MP --> SC
    SC --> UI["Preview interface<br/>components/mascot-studio.tsx<br/>accessible controls"]
    UI --> SC
```

- **Mascot creation → scene:** the character is built procedurally from the print; the scene mounts it, caps the pixel ratio, handles resize and disposes GPU resources and listeners on unmount.
- **Scene → motion policy:** animation only runs when the policy allows it; reduced motion starts stationary, and nothing animates while the page is hidden or the canvas is offscreen.
- **Scene → interface:** drag, keyboard, pause, reset and the original-image comparison are wired through accessible React controls, with a usable fallback if WebGL fails.

## Testing and verification

```sh
pnpm typecheck   # tsc --noEmit
pnpm lint        # eslint .
pnpm test        # node --test tests/*.test.mjs
```

The tests cover outward-facing surface geometry, deterministic absolute-time pose updates, and the motion visibility policy under reduced motion and backgrounded/offscreen conditions. Real desktop/mobile browser inspection of rendering, interactions and reduced motion is still outstanding.

Never run a production build on a low-spec machine. This repository intentionally does not expose a build script yet.

## Docs

Start with [docs/README.md](docs/README.md) for the reading order.

## License

Proprietary, all rights reserved © Forever Grateful. See [LICENSE](LICENSE).

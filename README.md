# Forever Grateful

Interactive mascot concept for the Wicklow streetwear brand. The original reference is `IMG_0533.HEIC`; `public/mascot-reference.webp` is a viewing copy. The root `photo.jpeg` predates this work and is an empty placeholder.

## Run locally

Use Node.js 22.18+ and pnpm 10:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:3000. Drag the character to rotate, use the pause/reset controls, and select **See the original** to compare with the supplied print. Keyboard users can focus the canvas and use arrow keys; Home restores the reference camera.

## Verify

```sh
pnpm typecheck
pnpm lint
pnpm test --run
```

Do not run a production build on this 8GB Mac. This repository intentionally does not expose a build script yet.

## Structure

- `components/mascot-studio.tsx`: preview interface and accessible controls.
- `lib/mascot/create-mascot.ts`: procedural volumetric character and local pose animation.
- `lib/mascot/scene.ts`: renderer, camera, input, resize and resource lifecycle.
- `lib/mascot/motion-policy.mjs`: reduced-motion and visibility policy.
- `app/globals.css`: responsive presentation.

This is a 3D interpretation of a single flat print, with inferred depth and hidden surfaces. It is a concept for visual review, not an approved final sculpt. Shopify, storefront pages and production domain configuration are not part of this prototype.

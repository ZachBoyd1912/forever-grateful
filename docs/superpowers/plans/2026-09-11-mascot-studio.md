# Mascot Studio Implementation Plan

**Goal:** Make an animated, locally viewable 3D mascot concept informed by the actual supplied photograph.

**Architecture:** A Next.js page hosts a lazily loaded Three.js canvas. The geometry builder owns the character, the scene owns camera/rendering/cleanup, and React owns accessible controls. The original reference is visible alongside the model for comparison. This is a procedural concept; hidden surfaces are inferred and final likeness requires owner review.

**Tech stack:** Next.js 16, React 19.2, TypeScript, Three.js, custom CSS. No commerce integration in this milestone.

## Scope and constraints

- Original HEIC stays intact; produce a browser-friendly viewing copy.
- Keep the visible tumble pose, sleepy eye regions, broad smile, slouchy beanie, raised open hands, huge soles, and suspenders.
- Cream vinyl and forest-green presentation; no invented brand colours or storefront claims.
- Pause, reset camera, drag rotation, keyboard camera controls, and photo comparison.
- Reduced motion starts stationary; no animation when offscreen or the document is hidden.
- Dispose GPU resources and event handlers on unmount; a usable fallback remains if WebGL fails.
- Never run a local production build on this 8GB machine.

## Implementation and verification checklist

- [ ] Create Next.js foundation and install pinned runtime dependencies with a lockfile.
- [ ] Construct a volumetric mascot using the image as the visual reference.
- [ ] Integrate the scene with resize handling, capped pixel ratio, controlled animation, and resource cleanup.
- [ ] Implement responsive presentation, camera controls, pause and source comparison.
- [ ] Verify typecheck and lint, and test motion visibility policy.
- [ ] Inspect real desktop/mobile browser rendering and test interactions/reduced motion.

## Acceptance

The local preview renders the 3D concept, responds to controls, and exposes the original image. TypeScript and lint have zero errors. Runtime checks cover desktop/mobile, animation pause, reset, reduced motion and console errors. Final sculpt fidelity and production storefront/Shopify work remain outside completion of this prototype.

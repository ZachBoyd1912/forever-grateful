import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldAnimate } from '../lib/mascot/motion-policy.mjs';

const active = { playing: true, reducedMotion: false, documentVisible: true, inViewport: true };
test('visible scenes animate only when playback is enabled', () => {
  assert.equal(shouldAnimate(active), true);
  assert.equal(shouldAnimate({ ...active, playing: false }), false);
});
test('reduced motion and background/offscreen scenes suppress the animation loop', () => {
  assert.equal(shouldAnimate({ ...active, reducedMotion: true }), false);
  assert.equal(shouldAnimate({ ...active, documentVisible: false }), false);
  assert.equal(shouldAnimate({ ...active, inViewport: false }), false);
});

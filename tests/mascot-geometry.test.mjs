import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMascot } from '../lib/mascot/create-mascot.ts';

function signedVolume(geometry) {
  const positions = geometry.attributes.position;
  const indices = geometry.index;
  const count = indices?.count ?? positions.count;
  let volume = 0;
  for (let i = 0; i < count; i += 3) {
    const a = indices ? indices.getX(i) : i;
    const b = indices ? indices.getX(i + 1) : i + 1;
    const c = indices ? indices.getX(i + 2) : i + 2;
    volume += (
      positions.getX(a) * (positions.getY(b) * positions.getZ(c) - positions.getZ(b) * positions.getY(c)) +
      positions.getY(a) * (positions.getZ(b) * positions.getX(c) - positions.getX(b) * positions.getZ(c)) +
      positions.getZ(a) * (positions.getX(b) * positions.getY(c) - positions.getY(b) * positions.getX(c))
    ) / 6;
  }
  return volume;
}

test('closed sleeve, finger and crown surfaces face outward', () => {
  const mascot = createMascot();
  try {
    let checked = 0;
    mascot.group.traverse(object => {
      if (!object.isMesh || !/baggy-sleeve$|digit$|slouched-beanie-crown$/.test(object.name)) return;
      assert(signedVolume(object.geometry) > 0, `${object.name} is inside out`);
      checked++;
    });
    assert(checked >= 3, 'Must exercise closed body surfaces');
  } finally { mascot.dispose(); }
});

test('absolute-time pose updates are deterministic and can restore neutral', () => {
  const mascot = createMascot();
  const transforms = () => {
    mascot.group.updateMatrixWorld(true);
    const result = [];
    mascot.group.traverse(object => result.push([...object.matrixWorld.elements]));
    return result;
  };
  try {
    mascot.animate(0);
    const neutral = transforms();
    mascot.animate(1);
    const posed = transforms();
    assert.notDeepEqual(posed, neutral);
    mascot.animate(2);
    mascot.animate(1);
    assert.deepEqual(transforms(), posed);
    mascot.animate(0);
    assert.deepEqual(transforms(), neutral);
  } finally { mascot.dispose(); }
});

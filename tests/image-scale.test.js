import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scaleFromPoints, realSizeCm, exceedsLimit, MAX_SIDE_CM } from '../js/image-scale.js';
import { PX_PER_CM } from '../js/calibration.js';

const roundAll = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 1e6) / 1e6]));

test('scala', () => assert.ok(Math.abs(scaleFromPoints({ x: 0, y: 0 }, { x: 0, y: 100 }, 2.5) - (2.5 * PX_PER_CM) / 100) < 1e-9));
test('diagonale', () => assert.ok(Math.abs(scaleFromPoints({ x: 0, y: 0 }, { x: 30, y: 40 }, 1) - PX_PER_CM / 50) < 1e-9));
test('punti vicini', () => assert.throws(() => scaleFromPoints({ x: 0, y: 0 }, { x: 3, y: 4 }, 2), /Punti troppo vicini/));
test('punti coincidenti', () => assert.throws(() => scaleFromPoints({ x: 5, y: 5 }, { x: 5, y: 5 }, 2), /Punti troppo vicini/));
test('misura non valida', () => {
  for (const cm of [0, -1, NaN, Infinity]) assert.throws(() => scaleFromPoints({ x: 0, y: 0 }, { x: 0, y: 50 }, cm), /Misura non valida/);
});
test('dimensione reale', () => {
  const s = scaleFromPoints({ x: 0, y: 0 }, { x: 0, y: 100 }, 5);
  assert.deepEqual(roundAll(realSizeCm(1000, 200, s)), { wCm: 50, hCm: 10 });
});
test('limite', () => {
  assert.equal(MAX_SIDE_CM, 200);
  assert.equal(exceedsLimit({ wCm: 200, hCm: 10 }), false);
  assert.equal(exceedsLimit({ wCm: 200.1, hCm: 10 }), true);
  assert.equal(exceedsLimit({ wCm: 10, hCm: 201 }), true);
});

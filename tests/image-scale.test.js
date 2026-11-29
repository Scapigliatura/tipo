import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageCssSize, MAX_SIDE_CM } from '../js/image-scale.js';
import { PX_PER_CM } from '../js/calibration.js';

// La ghiera imposta l'altezza reale del ritaglio; la larghezza segue le proporzioni.
test('altezza del ritaglio in cm', () => {
  const s = imageCssSize({ w: 800, h: 100 }, 2.5);
  assert.ok(Math.abs(s.h - 2.5 * PX_PER_CM) < 1e-9);
  assert.ok(Math.abs(s.w - 20 * PX_PER_CM) < 1e-9);
  assert.equal(s.tooWide, false);
});
test('ritaglio più largo di 2 m segnalato', () => {
  assert.equal(MAX_SIDE_CM, 200);
  assert.equal(imageCssSize({ w: 8000, h: 100 }, 2.5).tooWide, false); // 200 cm esatti
  assert.equal(imageCssSize({ w: 8100, h: 100 }, 2.5).tooWide, true);
});
test('ritaglio non valido', () => assert.equal(imageCssSize({ w: 0, h: 0 }, 2.5), null));

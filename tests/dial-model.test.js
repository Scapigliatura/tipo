import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIALS, snap, dragToValue, snapToList, formatDial } from '../js/dial-model.js';

test('snap arrotonda', () => assert.equal(snap(2.54, DIALS.cap), 2.5));
test('snap clamp', () => {
  assert.equal(snap(25, DIALS.cap), 20);
  assert.equal(snap(0.1, DIALS.cap), 0.5);
});
test('snap senza errori float', () => assert.equal(snap(0.1 + 0.2 + 2.4, DIALS.cap), 2.7));
test('snap tracking negativo', () => assert.equal(snap(-12, DIALS.tracking), -10));
test('drag sinistra aumenta', () => assert.equal(dragToValue(2.5, -24, DIALS.cap), 2.7));
test('drag destra diminuisce', () => assert.equal(dragToValue(0, 36, DIALS.tracking), -15));
test('drag oltre il limite', () => assert.equal(dragToValue(19.9, -1200, DIALS.cap), 20));
test('snapToList', () => assert.equal(snapToList(560, [400, 700, 300]), 700));
test('format', () => {
  assert.equal(formatDial(2.5, DIALS.cap), 'CAP 2.5 CM');
  assert.equal(formatDial(3, DIALS.cap), 'CAP 3.0 CM');
  assert.equal(formatDial(40, DIALS.tracking), 'TRK +40');
  assert.equal(formatDial(-5, DIALS.tracking), 'TRK -5');
  assert.equal(formatDial(0, DIALS.tracking), 'TRK 0');
  assert.equal(formatDial(1.2, DIALS.leading), 'LEAD 1.2 ×');
});

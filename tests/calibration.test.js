import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PX_PER_CM, cmToPx, pxToCm, checkEnvironment, MSG_DEVICE, MSG_ZOOM } from '../js/calibration.js';

const ok = { dpr: 3, screenW: 393, screenH: 852, vvScale: 1, innerW: 393, standalone: true };

test('PX_PER_CM iPhone 16', () => assert.ok(Math.abs(PX_PER_CM - 60.3675) < 1e-4));
test('cmToPx/pxToCm', () => {
  assert.ok(Math.abs(cmToPx(2.5) - 150.919) < 1e-3);
  assert.ok(Math.abs(pxToCm(cmToPx(7)) - 7) < 1e-9);
});
test('ambiente corretto', () => assert.deepEqual(checkEnvironment(ok), { reliable: true, reasons: [], standalone: true }));
test('landscape ok', () => assert.equal(checkEnvironment({ ...ok, innerW: 852 }).reliable, true));
test('schermo ruotato riportato ok', () => assert.equal(checkEnvironment({ ...ok, screenW: 852, screenH: 393, innerW: 852 }).reliable, true));
test('Zoom schermo / altro device', () => assert.deepEqual(checkEnvironment({ ...ok, screenW: 375, screenH: 812 }).reasons, [MSG_DEVICE]));
test('dpr diverso', () => assert.deepEqual(checkEnvironment({ ...ok, dpr: 2 }).reasons, [MSG_DEVICE]));
test('zoom pagina', () => assert.deepEqual(checkEnvironment({ ...ok, vvScale: 1.15 }).reasons, [MSG_ZOOM]));
test('innerW incoerente = zoom pagina', () => assert.deepEqual(checkEnvironment({ ...ok, innerW: 342 }).reasons, [MSG_ZOOM]));
test('scheda Safari', () => assert.equal(checkEnvironment({ ...ok, standalone: false }).standalone, false));

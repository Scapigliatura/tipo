import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXTURES, readBytes } from './fixtures.js';
import { createFontRuntime } from '../js/ui/fonts-panel.js';
import { parseFont, FontError } from '../js/font-metrics.js';

const rec = (id, path) => ({ id, bytes: readBytes(path).buffer });
const noop = async () => {};

test('metricsFor con wght ricalcola', async () => {
  const rt = createFontRuntime([rec('v', FIXTURES.woff2var)], parseFont, noop);
  await rt.ready;
  const a = rt.metricsFor('v', 100), b = rt.metricsFor('v', 900);
  assert.ok(a.capUnits > 0 && b.capUnits > 0);
  assert.equal(a.variable, true);
  assert.equal(rt.familyFor('v'), 'tipo-v');
});
test('font statico non variabile', async () => {
  const rt = createFontRuntime([rec('s', FIXTURES.ttf)], parseFont, noop);
  await rt.ready;
  assert.equal(rt.metricsFor('s', null).variable, false);
  assert.match(rt.labelFor('s'), /DejaVu Sans/);
});
test('id sconosciuto', async () => {
  const rt = createFontRuntime([], parseFont, noop);
  assert.equal(rt.metricsFor('x', null), null);
  assert.equal(rt.familyFor(null), null);
});
test('file non font scartato', async () => {
  const rt = createFontRuntime([], parseFont, noop);
  await assert.rejects(rt.add({ id: 'bad', bytes: new TextEncoder().encode('no').buffer }), FontError);
  assert.equal(rt.familyFor('bad'), null);
});
test('record danneggiato in archivio non blocca gli altri', async () => {
  const rt = createFontRuntime([{ id: 'bad', bytes: new Uint8Array([1]).buffer }, rec('s', FIXTURES.ttf)], parseFont, noop);
  await rt.ready;
  assert.equal(rt.familyFor('bad'), null);
  assert.equal(rt.familyFor('s'), 'tipo-s');
});
test('remove', async () => {
  const rt = createFontRuntime([rec('s', FIXTURES.ttf)], parseFont, noop);
  await rt.ready;
  rt.remove('s');
  assert.equal(rt.metricsFor('s', null), null);
});

test('FontFace rifiutato in archivio non blocca l\'avvio', async () => {
  const rt = createFontRuntime([rec('s', FIXTURES.ttf), rec('v', FIXTURES.woff2var)], parseFont, async (fam) => { if (fam === 'tipo-s') throw new Error('WebKit rejected'); });
  await rt.ready;
  assert.equal(rt.familyFor('s'), null);
  assert.equal(rt.familyFor('v'), 'tipo-v');
});
test('metricsFor riporta il wght usato per la misura', async () => {
  const rt = createFontRuntime([rec('v', FIXTURES.woff2var), rec('s', FIXTURES.ttf)], parseFont, noop);
  await rt.ready;
  assert.equal(rt.metricsFor('v', null).wght, 400);
  assert.equal(rt.metricsFor('v', 700).wght, 700);
  assert.equal(rt.metricsFor('s', null).wght, null);
});
test('missingFor', async () => {
  const rt = createFontRuntime([rec('v', FIXTURES.woff2var)], parseFont, noop);
  await rt.ready;
  assert.deepEqual(rt.missingFor('v', 'AЖ'), ['Ж']);
  assert.deepEqual(rt.missingFor('x', 'AЖ'), []);
});

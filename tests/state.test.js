import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE, createStore, typographyCss, previewContent, presetFromState, stateFromPreset } from '../js/state.js';
import { PX_PER_CM } from '../js/calibration.js';

test('typographyCss', () => {
  const t = typographyCss({ ...DEFAULT_STATE, capCm: 2, tracking: 40, leading: 1.5 }, 700, 1000);
  assert.ok(Math.abs(t.fontSizePx * 0.7 - 2 * PX_PER_CM) < 1e-9);
  assert.equal(t.letterSpacingEm, 0.04);
  assert.ok(Math.abs(t.lineHeightPx - 3 * PX_PER_CM) < 1e-9);
});
test('placeholder su testo vuoto', () => {
  assert.deepEqual(previewContent({ ...DEFAULT_STATE, text: '  \n ' }), { kind: 'placeholder' });
  assert.deepEqual(previewContent({ ...DEFAULT_STATE, text: 'SALDI' }), { kind: 'text', text: 'SALDI' });
});
test('immagine', () => {
  assert.deepEqual(previewContent({ ...DEFAULT_STATE, mode: 'image', imageId: 'i1' }), { kind: 'image', imageId: 'i1' });
  assert.deepEqual(previewContent({ ...DEFAULT_STATE, mode: 'image', imageId: null }), { kind: 'placeholder' });
});
test('preset roundtrip', () => {
  const s = { ...DEFAULT_STATE, text: 'X', fontId: 'f1', capCm: 4 };
  const p = presetFromState(s, 'P', 0);
  assert.equal(p.name, 'P');
  assert.equal(typeof p.id, 'string');
  assert.deepEqual(stateFromPreset(p, new Set(['f1'])), { state: s, missingFont: false });
});
test('preset con font eliminato', () => {
  const r = stateFromPreset(presetFromState({ ...DEFAULT_STATE, fontId: 'gone' }, 'P', 0), new Set());
  assert.equal(r.state.fontId, null);
  assert.equal(r.missingFont, true);
});
test('preset vecchio con campi mancanti', () => {
  const r = stateFromPreset({ id: 'p', name: 'P', state: { capCm: 3 } }, new Set());
  assert.deepEqual(r.state, { ...DEFAULT_STATE, capCm: 3 });
});
test('store notifica', () => {
  const st = createStore(DEFAULT_STATE);
  let n = 0;
  const off = st.subscribe(() => n++);
  st.set({ capCm: 3 });
  off();
  st.set({ capCm: 4 });
  assert.equal(n, 1);
  assert.equal(st.get().capCm, 4);
});

// Stato dell'interfaccia, CSS tipografico e combinazioni salvate.
import { cmToPx } from './calibration.js';
import { fontSizePx } from './font-metrics.js';

export const DEFAULT_STATE = Object.freeze({
  mode: 'text', text: '', fontId: null, capCm: 2.5, wght: null, tracking: 0, leading: 1.2,
  fg: '#000000', bg: '#FFFFFF', imageId: null,
});

export function createStore(initial) {
  let state = { ...initial };
  const subs = new Set();
  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      for (const fn of subs) fn(state);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

export function typographyCss(state, capUnits, unitsPerEm) {
  return {
    fontSizePx: fontSizePx(state.capCm, unitsPerEm, capUnits),
    letterSpacingEm: state.tracking / 1000,
    lineHeightPx: state.leading * cmToPx(state.capCm),
  };
}

export function previewContent(state) {
  if (state.mode === 'image') return state.imageId ? { kind: 'image', imageId: state.imageId } : { kind: 'placeholder' };
  return state.text.trim() === '' ? { kind: 'placeholder' } : { kind: 'text', text: state.text };
}

const KEYS = Object.keys(DEFAULT_STATE);

export function presetFromState(state, name, now) {
  const saved = Object.fromEntries(KEYS.map((k) => [k, state[k]]));
  return { id: crypto.randomUUID(), name, state: saved, createdAt: now };
}

export function stateFromPreset(preset, availableFontIds) {
  const state = { ...DEFAULT_STATE };
  for (const k of KEYS) if (preset.state && k in preset.state) state[k] = preset.state[k];
  const missingFont = state.fontId != null && !availableFontIds.has(state.fontId);
  if (missingFont) state.fontId = null;
  return { state, missingFont };
}

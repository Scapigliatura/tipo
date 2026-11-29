import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXTURES, readBytes } from './fixtures.js';
import { parseFont, capHeightUnits, fontSizePx, FontError } from '../js/font-metrics.js';
import { PX_PER_CM } from '../js/calibration.js';

const pick = (o, ...keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

for (const [fmt, path] of Object.entries(FIXTURES)) {
  test(`parse ${fmt}`, () => {
    const info = parseFont(readBytes(path));
    assert.ok(info.family.length > 0 && info.unitsPerEm > 0);
    const c = capHeightUnits(info.font);
    assert.equal(c.source, 'H');
    assert.ok(c.units > 0.55 * info.unitsPerEm && c.units < 0.85 * info.unitsPerEm);
  });
}
test('asse wght', () => assert.deepEqual(pick(parseFont(readBytes(FIXTURES.woff2var)).wghtAxis, 'min', 'max'), { min: 100, max: 900 }));
test('statico senza asse', () => assert.equal(parseFont(readBytes(FIXTURES.ttf)).wghtAxis, null));
test('file non font', () => assert.throws(() => parseFont(new TextEncoder().encode('ciao')), /Formato non supportato/));
test('file non font è FontError', () => assert.throws(() => parseFont(new Uint8Array(0)), FontError));

// font finti per la logica
const fake = (hMaxY, os2) => ({
  glyphForCodePoint: () => (hMaxY == null ? { id: 0 } : { id: 5, bbox: { maxY: hMaxY } }),
  'OS/2': os2 == null ? {} : { capHeight: os2 },
});
test('H batte OS/2', () => assert.deepEqual(capHeightUnits(fake(700, 700)), { units: 700, source: 'H', mismatch: false }));
test('mismatch > 0,5%', () => assert.equal(capHeightUnits(fake(700, 690)).mismatch, true));
test('mismatch al limite', () => assert.equal(capHeightUnits(fake(700, 697)).mismatch, false));
test('fallback OS/2', () => assert.deepEqual(capHeightUnits(fake(null, 690)), { units: 690, source: 'OS2', mismatch: false }));
test('niente cap height', () => assert.throws(() => capHeightUnits(fake(null, 0)), /Impossibile determinare/));
test('getVariation usato', () => {
  let got;
  const f = { ...fake(700, 700), getVariation: (s) => { got = s; return fake(720, 700); } };
  assert.equal(capHeightUnits(f, 650).units, 720);
  assert.deepEqual(got, { wght: 650 });
});
test('fontSizePx', () => assert.ok(Math.abs((fontSizePx(2.5, 1000, 700) * 700) / 1000 - 2.5 * PX_PER_CM) < 1e-9));

// Fix finali dalla revisione
import { fileURLToPath } from 'node:url';
import { missingChars } from '../js/font-metrics.js';
const blackOtf = fileURLToPath(new URL('../node_modules/source-sans/OTF/SourceSans3-Black.otf', import.meta.url));
test('famiglia tipografica (name ID 16/17) per le famiglie statiche', () => {
  const info = parseFont(readBytes(blackOtf));
  assert.equal(info.family, 'Source Sans 3');
  assert.equal(info.style, 'Black');
});
test('caratteri mancanti nel font', () => {
  const info = parseFont(readBytes(FIXTURES.woff2var)); // Inter, sottoinsieme latino
  assert.deepEqual(missingChars(info.font, 'SALDI Ж\n漢 Ж'), ['Ж', '漢']);
  assert.deepEqual(missingChars(info.font, 'USCITA 30%'), []);
});

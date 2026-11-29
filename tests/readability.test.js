import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingDistances, contrastRatio, contrastGrade, parseHex } from '../js/readability.js';

test('distanze', () => assert.deepEqual(readingDistances(2.5), { comfortM: 3, limitM: 9 }));
test('distanze senza errori float', () => assert.deepEqual(readingDistances(0.7), { comfortM: 0.84, limitM: 2.52 }));
test('nero/bianco', () => assert.ok(Math.abs(contrastRatio('#000', '#FFFFFF') - 21) < 0.01));
test('#777 su bianco', () => assert.ok(Math.abs(contrastRatio('#777777', '#fff') - 4.48) < 0.01));
test('simmetrico', () => assert.equal(contrastRatio('#123456', '#abcdef'), contrastRatio('#abcdef', '#123456')));
test('soglie', () => {
  assert.equal(contrastGrade(2.99), 'scarso');
  assert.equal(contrastGrade(3), 'sufficiente');
  assert.equal(contrastGrade(4.49), 'sufficiente');
  assert.equal(contrastGrade(4.5), 'buono');
});
test('parseHex', () => assert.deepEqual(parseHex('#0aF'), { r: 0, g: 170, b: 255 }));
test('hex non valido', () => {
  for (const h of ['rosso', '#12', '#12345g', '123456']) assert.throws(() => parseHex(h), /Colore non valido/);
});

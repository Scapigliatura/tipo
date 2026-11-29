import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weightOptions } from '../js/weights.js';

const f = (id, family = 'Fam', weightClass = 400, style = 'Regular') => ({ id, family, style, weightClass });
const infos = (o) => new Map(Object.entries(o));

test('variabile', () =>
  assert.deepEqual(weightOptions(f('v'), [f('v')], infos({ v: { wghtAxis: { min: 100, max: 900, default: 400 } } })), {
    kind: 'variable', min: 100, max: 900, default: 400,
  }));
test('lista per famiglia', () =>
  assert.deepEqual(
    weightOptions(f('b', 'Acme', 700), [f('r', 'Acme', 400), f('b', 'acme', 700), f('x', 'Altro', 300)], infos({})).weights,
    [{ weight: 400, fontId: 'r' }, { weight: 700, fontId: 'b' }],
  ));
test('corsivi separati dai tondi', () =>
  assert.deepEqual(
    weightOptions(f('r', 'Acme', 400), [f('r', 'Acme', 400), f('i', 'Acme', 700, 'Bold Italic'), f('b', 'Acme', 700)], infos({})).weights,
    [{ weight: 400, fontId: 'r' }, { weight: 700, fontId: 'b' }],
  ));
test('nessuna', () => {
  const r = weightOptions(f('r', 'Acme', 400), [f('r', 'Acme', 400)], infos({}));
  assert.deepEqual(r, { kind: 'none', reason: 'Carica un font variabile o più pesi della stessa famiglia' });
});
test('nessun font selezionato', () => assert.equal(weightOptions(null, [], infos({})).kind, 'none'));

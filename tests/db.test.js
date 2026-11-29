import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, put, get, getAll, del, getMeta, setMeta, markChanged, markExported, importData, newId } from '../js/db.js';

let n = 0;
const rnd = () => `test-${process.pid}-${n++}`;

test('put/get/getAll/del', async () => {
  const db = await openDb(rnd());
  await put(db, 'presets', { id: 'a', name: 'A' });
  assert.equal((await get(db, 'presets', 'a')).name, 'A');
  assert.equal((await getAll(db, 'presets')).length, 1);
  await del(db, 'presets', 'a');
  assert.equal(await get(db, 'presets', 'a'), undefined);
});
test('meta', async () => {
  const db = await openDb(rnd());
  assert.equal(await getMeta(db, 'x'), undefined);
  await setMeta(db, 'x', 5);
  assert.equal(await getMeta(db, 'x'), 5);
});
test('markChanged non sovrascrive', async () => {
  const db = await openDb(rnd());
  await markChanged(db, 100);
  await markChanged(db, 200);
  assert.equal(await getMeta(db, 'firstUnexportedChangeAt'), 100);
});
test('markExported azzera', async () => {
  const db = await openDb(rnd());
  await markChanged(db, 100);
  await markExported(db, 300);
  assert.equal(await getMeta(db, 'firstUnexportedChangeAt'), null);
  assert.equal(await getMeta(db, 'lastExportAt'), 300);
});
test('importData non cancella', async () => {
  const db = await openDb(rnd());
  await put(db, 'presets', { id: 'old', name: 'Vecchio' });
  await importData(db, { fonts: [], images: [], presets: [{ id: 'new', name: 'Nuovo' }, { id: 'old', name: 'Agg' }] });
  const all = await getAll(db, 'presets');
  assert.equal(all.length, 2);
  assert.equal(all.find((p) => p.id === 'old').name, 'Agg');
});
test('importData salva font con bytes', async () => {
  const db = await openDb(rnd());
  await importData(db, { fonts: [{ id: 'f', family: 'X', bytes: new Uint8Array([1, 2]).buffer }], images: [], presets: [] });
  assert.deepEqual([...new Uint8Array((await get(db, 'fonts', 'f')).bytes)], [1, 2]);
});
test('newId unici', () => assert.notEqual(newId(), newId()));

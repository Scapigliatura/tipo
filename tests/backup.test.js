import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serializeBackup, parseBackup, needsBackupReminder, backupFileName, BackupError, BACKUP_VERSION } from '../js/backup.js';

test('roundtrip', async () => {
  const src = {
    fonts: [{ id: 'f', family: 'X', bytes: new Uint8Array([1, 2, 3]).buffer }],
    images: [{ id: 'i', blob: new Blob([new Uint8Array([9])], { type: 'image/png' }), crop: { x: 0, y: 0, w: 1, h: 1 }, scale: 2 }],
    presets: [{ id: 'p', name: 'P', state: {} }],
  };
  const out = parseBackup(await serializeBackup(src, 0));
  assert.deepEqual([...new Uint8Array(out.fonts[0].bytes)], [1, 2, 3]);
  assert.equal(out.fonts[0].family, 'X');
  assert.equal(out.images[0].blob.type, 'image/png');
  assert.deepEqual([...new Uint8Array(await out.images[0].blob.arrayBuffer())], [9]);
  assert.deepEqual(out.images[0].crop, { x: 0, y: 0, w: 1, h: 1 });
  assert.equal(out.presets[0].name, 'P');
});
test('roundtrip font grande', async () => {
  const big = new Uint8Array(300000).map((_, i) => i % 251);
  const out = parseBackup(await serializeBackup({ fonts: [{ id: 'f', bytes: big.buffer }], images: [], presets: [] }, 0));
  assert.deepEqual(new Uint8Array(out.fonts[0].bytes), big);
});
test('intestazione', async () => {
  const j = JSON.parse(await serializeBackup({ fonts: [], images: [], presets: [] }, 42));
  assert.deepEqual([j.app, j.version, j.exportedAt], ['tipo', BACKUP_VERSION, 42]);
});
test('JSON rotto', () => assert.throws(() => parseBackup('{'), BackupError));
test('app sbagliata', () => assert.throws(() => parseBackup(JSON.stringify({ app: 'altro', version: 1 })), /File di backup non valido/));
test('versione futura', () =>
  assert.throws(() => parseBackup(JSON.stringify({ app: 'tipo', version: 2, fonts: [], images: [], presets: [] })), /File di backup non valido/));
test('liste mancanti', () => assert.throws(() => parseBackup(JSON.stringify({ app: 'tipo', version: 1 })), BackupError));
test('record senza id', () =>
  assert.throws(() => parseBackup(JSON.stringify({ app: 'tipo', version: 1, fonts: [{ bytes: '' }], images: [], presets: [] })), BackupError));

const DAY = 86400000;
test('promemoria', () => {
  assert.equal(needsBackupReminder({ firstUnexportedChangeAt: null }, 99 * DAY), false);
  assert.equal(needsBackupReminder({ firstUnexportedChangeAt: 0 }, 7 * DAY), false);
  assert.equal(needsBackupReminder({ firstUnexportedChangeAt: 0 }, 7 * DAY + 1), true);
});
test('nome file', () => assert.equal(backupFileName(Date.UTC(2026, 10, 29)), 'tipo-backup-2026-11-29.json'));

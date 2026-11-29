import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, put } from '../js/db.js';
import { parseBackup } from '../js/backup.js';
import { prepareBackupFile } from '../js/ui/presets-panel.js';

test('prepareBackupFile crea il file completo prima della condivisione', async () => {
  const db = await openDb(`exp-${process.pid}`);
  await put(db, 'presets', { id: 'p', name: 'P', state: {}, createdAt: 0 });
  await put(db, 'fonts', { id: 'f', family: 'X', bytes: new Uint8Array([7]).buffer });
  const file = await prepareBackupFile(db, Date.UTC(2026, 10, 29));
  assert.equal(file.name, 'tipo-backup-2026-11-29.json');
  const data = parseBackup(await file.text());
  assert.equal(data.presets[0].name, 'P');
  assert.deepEqual([...new Uint8Array(data.fonts[0].bytes)], [7]);
});

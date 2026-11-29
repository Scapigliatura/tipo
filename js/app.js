// Avvio di Tipo: avvisi, memoria persistente, service worker, interfaccia.
import { checkEnvironment } from './calibration.js';
import { openDb, getMeta } from './db.js';
import { needsBackupReminder } from './backup.js';
import { readEnv, renderWarnings } from './ui/warnings.js';

const $ = (s) => document.querySelector(s);

export async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});

  const db = await openDb();
  const ctx = { db, onExport: null };

  const refreshWarnings = async () => {
    const meta = { firstUnexportedChangeAt: (await getMeta(db, 'firstUnexportedChangeAt')) ?? null };
    renderWarnings($('#warnings'), checkEnvironment(readEnv()), {
      backupDue: needsBackupReminder(meta, Date.now()),
      onExport: ctx.onExport,
    });
  };
  ctx.refreshWarnings = refreshWarnings;
  for (const ev of ['resize', 'orientationchange']) addEventListener(ev, refreshWarnings);
  window.visualViewport?.addEventListener('resize', refreshWarnings);
  await refreshWarnings();
  return ctx;
}

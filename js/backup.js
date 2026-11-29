// Backup completo (combinazioni, font e immagini) in un unico file JSON.
export const BACKUP_VERSION = 1;
const DAY_MS = 86400000;
const MSG_INVALID = 'File di backup non valido';

export class BackupError extends Error {
  constructor(message = MSG_INVALID) {
    super(message);
    this.name = 'BackupError';
  }
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  return btoa(bin);
}

function fromBase64(text) {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export async function serializeBackup({ fonts = [], images = [], presets = [] }, now) {
  const imgs = [];
  for (const { blob, ...rest } of images) imgs.push({ ...rest, type: blob.type, data: toBase64(await blob.arrayBuffer()) });
  return JSON.stringify({
    app: 'tipo',
    version: BACKUP_VERSION,
    exportedAt: now,
    fonts: fonts.map(({ bytes, ...rest }) => ({ ...rest, bytes: toBase64(bytes) })),
    images: imgs,
    presets,
  });
}

const hasId = (r) => r && typeof r === 'object' && typeof r.id === 'string' && r.id.length > 0;

export function parseBackup(text) {
  try {
    const j = JSON.parse(text);
    if (!j || j.app !== 'tipo' || j.version !== BACKUP_VERSION) throw new BackupError();
    const { fonts, images, presets } = j;
    if (![fonts, images, presets].every(Array.isArray)) throw new BackupError();
    if (![...fonts, ...images, ...presets].every(hasId)) throw new BackupError();
    return {
      fonts: fonts.map(({ bytes, ...rest }) => ({ ...rest, bytes: fromBase64(bytes) })),
      images: images.map(({ data, type, ...rest }) => ({ ...rest, type, blob: new Blob([fromBase64(data)], { type }) })),
      presets,
    };
  } catch (e) {
    throw e instanceof BackupError ? e : new BackupError();
  }
}

export function needsBackupReminder(meta, now) {
  const since = meta?.firstUnexportedChangeAt;
  return since != null && now - since > 7 * DAY_MS;
}

export function backupFileName(now) {
  return `tipo-backup-${new Date(now).toISOString().slice(0, 10)}.json`;
}

// Archiviazione sul dispositivo (IndexedDB): font, immagini, combinazioni, meta.
const VERSION = 1;
const RECORD_STORES = ['fonts', 'images', 'presets'];

const req = (r) =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const done = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

export function openDb(name = 'tipo') {
  const open = indexedDB.open(name, VERSION);
  open.onupgradeneeded = () => {
    const db = open.result;
    for (const s of RECORD_STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
    if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
  };
  return req(open);
}

async function write(db, store, fn) {
  const tx = db.transaction(store, 'readwrite');
  fn(tx.objectStore(store));
  await done(tx);
}

export const put = (db, store, rec) => write(db, store, (s) => s.put(rec));
export const del = (db, store, id) => write(db, store, (s) => s.delete(id));
export const get = (db, store, id) => req(db.transaction(store).objectStore(store).get(id));
export const getAll = (db, store) => req(db.transaction(store).objectStore(store).getAll());

export const getMeta = (db, key) => get(db, 'meta', key);
export const setMeta = (db, key, value) => write(db, 'meta', (s) => s.put(value, key));

export async function markChanged(db, now) {
  const tx = db.transaction('meta', 'readwrite');
  const s = tx.objectStore('meta');
  const current = await req(s.get('firstUnexportedChangeAt'));
  if (current == null) s.put(now, 'firstUnexportedChangeAt');
  await done(tx);
}

export async function markExported(db, now) {
  await write(db, 'meta', (s) => {
    s.put(null, 'firstUnexportedChangeAt');
    s.put(now, 'lastExportAt');
  });
}

export async function importData(db, { fonts = [], images = [], presets = [] }) {
  const tx = db.transaction(RECORD_STORES, 'readwrite');
  for (const r of fonts) tx.objectStore('fonts').put(r);
  for (const r of images) tx.objectStore('images').put(r);
  for (const r of presets) tx.objectStore('presets').put(r);
  await done(tx);
}

export const newId = () => crypto.randomUUID();

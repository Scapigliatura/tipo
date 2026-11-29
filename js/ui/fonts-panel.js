// Font caricati dall'utente: registrazione, metriche per istanza, pannello di gestione.
import { parseFont, capHeightUnits, missingChars, FontError } from '../font-metrics.js';
import { put, getAll, del, markChanged, newId } from '../db.js';

async function defaultRegister(family, bytes) {
  const face = new FontFace(family, bytes);
  await face.load();
  document.fonts.add(face);
  return face;
}

export function createFontRuntime(records, parse = parseFont, registerFace = defaultRegister) {
  const infoById = new Map();
  const faces = new Map();
  const cache = new Map();

  async function load(rec, strict) {
    let info, face;
    try {
      info = parse(new Uint8Array(rec.bytes));
      capHeightUnits(info.font); // un font senza cap height determinabile non si può usare
      face = await registerFace(`tipo-${rec.id}`, rec.bytes);
    } catch (e) {
      // All'avvio un font illeggibile si salta: non deve impedire di usare l'app e i backup.
      if (strict) throw e instanceof FontError ? e : new FontError('Formato non supportato o file danneggiato');
      return;
    }
    infoById.set(rec.id, info);
    faces.set(rec.id, face);
  }

  const ready = Promise.all(records.map((r) => load(r, false))).then(() => {});

  return {
    ready,
    infoById,
    add: (rec) => load(rec, true),
    remove(id) {
      infoById.delete(id);
      const face = faces.get(id);
      if (face && typeof document !== 'undefined') document.fonts.delete(face);
      faces.delete(id);
      for (const k of cache.keys()) if (k.startsWith(`${id}|`)) cache.delete(k);
    },
    familyFor: (id) => (id != null && infoById.has(id) ? `tipo-${id}` : null),
    missingFor(id, text) {
      const info = id != null && infoById.get(id);
      return info ? missingChars(info.font, text) : [];
    },
    labelFor(id) {
      const info = id != null && infoById.get(id);
      return info ? `${info.family} ${info.style}`.trim() : null;
    },
    metricsFor(id, wght) {
      const info = id != null && infoById.get(id);
      if (!info) return null;
      const w = info.wghtAxis ? (wght ?? info.wghtAxis.default) : null;
      const key = `${id}|${w}`;
      if (!cache.has(key)) {
        const c = capHeightUnits(info.font, w ?? undefined);
        cache.set(key, { capUnits: c.units, unitsPerEm: info.unitsPerEm, mismatch: c.mismatch, variable: Boolean(info.wghtAxis), wght: w });
      }
      return cache.get(key);
    },
  };
}

const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children);
  return n;
};

export function mountFontsPanel(root, store, runtime, db, { onFontsChanged, toast } = {}) {
  let records = [];
  let confirming = null;
  // Nessun filtro `accept`: su iOS il filtro per estensione può nascondere i .woff/.woff2. Il file viene comunque verificato.
  const input = el('input', { type: 'file', multiple: true, hidden: true });
  const error = el('p', { className: 'err', hidden: true });

  async function upload(files) {
    error.hidden = true;
    const bad = [];
    let lastId = null;
    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const id = newId();
      try {
        await runtime.add({ id, bytes });
      } catch {
        bad.push(file.name);
        continue;
      }
      const info = runtime.infoById.get(id);
      await put(db, 'fonts', { id, fileName: file.name, family: info.family, style: info.style, weightClass: info.weightClass, bytes, addedAt: Date.now() });
      lastId = id;
    }
    if (lastId) {
      await markChanged(db, Date.now());
      const info = runtime.infoById.get(lastId);
      store.set({ fontId: lastId, wght: info.wghtAxis ? info.wghtAxis.default : null });
    }
    if (bad.length) {
      error.textContent = `Formato non supportato o file danneggiato: ${bad.join(', ')}`;
      error.hidden = false;
    }
    await refresh();
    onFontsChanged?.(records);
  }

  async function remove(id) {
    await del(db, 'fonts', id);
    runtime.remove(id);
    await markChanged(db, Date.now());
    if (store.get().fontId === id) store.set({ fontId: null, wght: null });
    confirming = null;
    await refresh();
    onFontsChanged?.(records);
    toast?.('Font eliminato');
  }

  async function askRemove(id) {
    const presets = await getAll(db, 'presets');
    const used = presets.filter((p) => p.state?.fontId === id).length;
    confirming = { id, used };
    render();
  }

  input.addEventListener('change', () => { if (input.files.length) upload([...input.files]); input.value = ''; });

  function render() {
    const s = store.get();
    const list = el('ul', { className: 'list' });
    for (const r of records) {
      if (!runtime.infoById.has(r.id)) continue;
      const li = el('li', { className: 'item' });
      li.setAttribute('aria-current', String(r.id === s.fontId));
      const info = runtime.infoById.get(r.id);
      const name = el('button', { className: 'name' }, info.family, el('small', {}, info.wghtAxis ? `variabile ${info.wghtAxis.min}–${info.wghtAxis.max}` : `${info.style || 'Regular'} · ${info.weightClass}`));
      name.addEventListener('click', () => store.set({ fontId: r.id, wght: info.wghtAxis ? info.wghtAxis.default : null }));
      const x = el('button', { className: 'mini', textContent: 'Elimina' });
      x.setAttribute('aria-label', `Elimina ${r.family} ${r.style}`);
      x.addEventListener('click', () => askRemove(r.id));
      li.append(name, x);
      list.append(li);
      if (confirming?.id === r.id) {
        const msg = confirming.used ? `Usato in ${confirming.used} combinazioni salvate. Eliminare comunque?` : 'Eliminare questo font?';
        const yes = el('button', { className: 'mini key danger', textContent: 'Elimina' });
        const no = el('button', { className: 'mini', textContent: 'Annulla' });
        yes.addEventListener('click', () => remove(r.id));
        no.addEventListener('click', () => { confirming = null; render(); });
        list.append(el('li', { className: 'confirm' }, el('span', { textContent: msg }), no, yes));
      }
    }
    const addBtn = el('button', { className: 'key', style: 'width:100%' }, el('small', { textContent: 'Font' }), 'Carica .otf .ttf .woff .woff2');
    addBtn.addEventListener('click', () => input.click());
    const m = runtime.metricsFor(s.fontId, s.wght);
    const note = el('p', { className: 'info', hidden: !m?.mismatch, textContent: 'La cap height dichiarata dal font è diversa da quella della H: uso la H.' });
    const empty = el('p', { className: 'info', hidden: records.length > 0, textContent: 'Nessun font caricato: scegline uno dall’app File.' });
    root.replaceChildren(el('div', { className: 'panel' }, el('h2', { textContent: 'Font' }), list, empty, note, error, addBtn, input));
  }

  async function refresh() {
    records = (await getAll(db, 'fonts')).sort((a, b) => a.family.localeCompare(b.family) || a.weightClass - b.weightClass);
    render();
    return records;
  }

  return { refresh, render, records: () => records };
}

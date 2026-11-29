// Combinazioni salvate e backup completo (esporta/importa).
import { presetFromState, stateFromPreset } from '../state.js';
import { put, getAll, get, del, markChanged, markExported, importData } from '../db.js';
import { serializeBackup, parseBackup, backupFileName, BackupError } from '../backup.js';

const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// Il file si prepara prima: `navigator.share` va chiamato subito dentro un tocco, senza attese,
// altrimenti iOS lo rifiuta (NotAllowedError) quando il backup è grande.
export async function prepareBackupFile(db, now) {
  const [fonts, images, presets] = await Promise.all(['fonts', 'images', 'presets'].map((s) => getAll(db, s)));
  const text = await serializeBackup({ fonts, images, presets }, now);
  return new File([text], backupFileName(now), { type: 'application/json' });
}

export async function importBackup(db, file) {
  const data = parseBackup(await file.text()); // BackupError → nessuna scrittura
  await importData(db, data);
  return { fonts: data.fonts.length, images: data.images.length, presets: data.presets.length };
}

export function mountPresetsPanel(root, store, db, runtime, { toast, onImported, onBackupDone, openDrawer: ctxOpen } = {}) {
  let presets = [];
  let mode = null; // {kind: 'save'} | {kind: 'rename', id} | {kind: 'delete', id}
  const picker = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  const status = h('p', { className: 'info', hidden: true });
  const error = h('p', { className: 'err', hidden: true });

  const say = (el, text) => { el.textContent = text; el.hidden = !text; };

  async function changed() { await markChanged(db, Date.now()); await refresh(); }

  async function save(name) {
    const n = name.trim() || `Combinazione ${presets.length + 1}`;
    await put(db, 'presets', presetFromState(store.get(), n, Date.now()));
    mode = null;
    await changed();
    toast?.(`Salvata «${n}»`);
  }

  async function open(p) {
    const ids = new Set(runtime.infoById.keys());
    const { state, missingFont } = stateFromPreset(p, ids);
    if (state.imageId && !(await get(db, 'images', state.imageId))) state.imageId = null;
    store.set(state);
    document.querySelector('#text').value = state.text;
    toast?.(missingFont ? 'Font non più disponibile' : `Aperta «${p.name}»`);
  }

  picker.addEventListener('change', async () => {
    const f = picker.files[0];
    picker.value = '';
    if (!f) return;
    say(error, ''); say(status, '');
    try {
      const n = await importBackup(db, f);
      await onImported?.();
      await refresh();
      say(status, `Importati: ${n.fonts} font, ${n.images} immagini, ${n.presets} combinazioni`);
    } catch (e) {
      say(error, e instanceof BackupError ? 'File di backup non valido' : 'Importazione non riuscita');
    }
  });

  function render() {
    const list = h('ul', { className: 'list' });
    for (const p of presets) {
      if (mode?.kind === 'rename' && mode.id === p.id) {
        const f = h('input', { className: 'field', value: p.name, ariaLabel: 'Nuovo nome' });
        const ok = h('button', { className: 'mini', textContent: 'OK' });
        const commit = async () => { await put(db, 'presets', { ...p, name: f.value.trim() || p.name }); mode = null; await changed(); };
        ok.addEventListener('click', commit);
        f.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(); });
        list.append(h('li', { className: 'item' }, f, ok));
        requestAnimationFrame(() => f.focus());
        continue;
      }
      const name = h('button', { className: 'name' }, p.name, h('small', { textContent: `${p.state?.mode === 'image' ? 'Immagine' : (p.state?.text || '').split('\n')[0] || 'Testo vuoto'} · ${Number(p.state?.capCm ?? 0).toFixed(1)} cm` }));
      name.addEventListener('click', () => open(p));
      const ren = h('button', { className: 'mini', textContent: 'Rinomina' });
      ren.addEventListener('click', () => { mode = { kind: 'rename', id: p.id }; render(); });
      const rm = h('button', { className: 'mini', textContent: 'Elimina' });
      rm.addEventListener('click', () => { mode = { kind: 'delete', id: p.id }; render(); });
      list.append(h('li', { className: 'item' }, name, ren, rm));
      if (mode?.kind === 'delete' && mode.id === p.id) {
        const yes = h('button', { className: 'mini key danger', textContent: 'Elimina' });
        const no = h('button', { className: 'mini', textContent: 'Annulla' });
        yes.addEventListener('click', async () => { await del(db, 'presets', p.id); mode = null; await changed(); });
        no.addEventListener('click', () => { mode = null; render(); });
        list.append(h('li', { className: 'confirm' }, h('span', { textContent: `Eliminare «${p.name}»?` }), no, yes));
      }
    }
    const kids = [h('h2', { textContent: 'Combinazioni' })];
    if (mode?.kind === 'save') {
      const f = h('input', { className: 'field', placeholder: `Combinazione ${presets.length + 1}`, ariaLabel: 'Nome della combinazione' });
      const ok = h('button', { className: 'key acc', textContent: 'Salva' });
      const no = h('button', { className: 'key', textContent: 'Annulla' });
      ok.addEventListener('click', () => save(f.value));
      no.addEventListener('click', () => { mode = null; render(); });
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(f.value); });
      kids.push(h('div', { className: 'row' }, f, no, ok));
      requestAnimationFrame(() => f.focus());
    }
    kids.push(list, h('p', { className: 'info', hidden: presets.length > 0, textContent: 'Nessuna combinazione salvata.' }));
    const exp = h('button', { className: 'key' }, h('small', { textContent: 'Backup' }), 'Esporta');
    const imp = h('button', { className: 'key' }, h('small', { textContent: 'Backup' }), 'Importa');
    exp.addEventListener('click', runExport);
    imp.addEventListener('click', () => picker.click());
    kids.push(h('div', { className: 'grid3', style: 'grid-template-columns:1fr 1fr;margin-top:10px' }, exp, imp), status, error, picker);
    root.replaceChildren(h('div', { className: 'panel' }, ...kids));
  }

  async function runExport() {
    say(error, ''); say(status, '');
    let file;
    try {
      file = await prepareBackupFile(db, Date.now());
    } catch {
      say(error, 'Esportazione non riuscita');
      return;
    }
    const share = h('button', { className: 'key acc', style: 'width:100%;margin-top:8px' }, h('small', { textContent: `Backup pronto · ${(file.size / 1048576).toFixed(1)} MB` }), 'Salva in File');
    share.addEventListener('click', () => {
      const done = async () => { await markExported(db, Date.now()); share.remove(); say(status, 'Backup esportato'); onBackupDone?.(); };
      if (navigator.canShare?.({ files: [file] })) {
        navigator.share({ files: [file] }).then(done, (e) => { if (e?.name !== 'AbortError') say(error, 'Esportazione non riuscita'); });
      } else {
        say(error, 'Questo browser non può salvare il file: apri Tipo dall’icona sull’iPhone.');
      }
    });
    status.after(share);
    root.scrollIntoView({ block: 'nearest' });
    ctxOpen?.();
  }

  async function refresh() {
    presets = (await getAll(db, 'presets')).sort((a, b) => b.createdAt - a.createdAt);
    render();
  }

  return {
    refresh,
    startSave: () => { mode = { kind: 'save' }; render(); root.scrollIntoView({ block: 'nearest' }); },
    runExport,
  };
}

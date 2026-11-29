// Avvio di Tipo: avvisi, memoria persistente, service worker, interfaccia.
import { checkEnvironment } from './calibration.js';
import { openDb, getMeta, setMeta } from './db.js';
import { needsBackupReminder } from './backup.js';
import { readingDistances, contrastRatio, contrastGrade } from './readability.js';
import { DIALS } from './dial-model.js';
import { DEFAULT_STATE, createStore } from './state.js';
import { readEnv, renderWarnings } from './ui/warnings.js';
import { mountDial } from './ui/dial.js';
import { mountDrawer } from './ui/drawer.js';
import { mountPreview, drawRuler } from './ui/preview.js';

const $ = (s) => document.querySelector(s);
const HEX = /^#[0-9a-f]{6}$/i;

export function toast(message) {
  const t = $('#toast');
  t.textContent = message;
  t.classList.add('on');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('on'), 2200);
}

export async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});

  const db = await openDb();
  const saved = await getMeta(db, 'current');
  const store = createStore({ ...DEFAULT_STATE, ...(saved || {}) });
  const ctx = { db, store, fonts: null, images: undefined, onExport: null, ruler: false };

  // Avvisi
  const refreshWarnings = async () => {
    const meta = { firstUnexportedChangeAt: (await getMeta(db, 'firstUnexportedChangeAt')) ?? null };
    renderWarnings($('#warnings'), checkEnvironment(readEnv()), {
      backupDue: needsBackupReminder(meta, Date.now()),
      onExport: ctx.onExport,
    });
  };
  ctx.refreshWarnings = refreshWarnings;

  // Anteprima e drawer
  const previewEl = $('#preview');
  ctx.preview = mountPreview(previewEl, store, { metricsFor: (...a) => ctx.fonts?.metricsFor(...a) ?? null, familyFor: (id) => ctx.fonts?.familyFor(id) ?? null }, {
    urlFor: (id) => ctx.images?.urlFor(id) ?? null,
    sizeFor: (id) => ctx.images?.sizeFor(id) ?? null,
  });
  const dials = {};
  const drawer = mountDrawer($('#drawer'), {
    handle: $('#handle'),
    closeOn: [previewEl],
    onOpen: () => Object.values(dials).forEach((d) => d.refresh()),
  });
  ctx.drawer = drawer;

  // Ghiere
  const bind = (key) => [() => store.get()[key], (v) => store.set({ [key]: v })];
  dials.cap = mountDial($('#d-cap'), DIALS.cap, ...bind('capCm'));
  dials.trk = mountDial($('#d-trk'), DIALS.tracking, ...bind('tracking'));
  dials.lead = mountDial($('#d-lead'), DIALS.leading, ...bind('leading'));
  dials.wght = mountDial($('#d-wght'), { min: 100, max: 900, step: 1, label: 'WGHT', unit: '', decimals: 0 }, ...bind('wght'));
  dials.wght.setEnabled(false, 'Carica un font');
  ctx.dials = dials;

  // Testo, modalità, colori
  const text = $('#text');
  text.value = store.get().text;
  text.addEventListener('input', () => store.set({ text: text.value }));
  for (const b of document.querySelectorAll('.seg button')) {
    b.addEventListener('click', () => store.set({ mode: b.dataset.mode }));
  }
  const bindColor = (key, pick, hex) => {
    pick.addEventListener('input', () => store.set({ [key]: pick.value.toUpperCase() }));
    hex.addEventListener('change', () => {
      const v = hex.value.trim().startsWith('#') ? hex.value.trim() : `#${hex.value.trim()}`;
      if (HEX.test(v)) store.set({ [key]: v.toUpperCase() });
      else { hex.value = store.get()[key]; toast('Colore non valido: usa il formato #RRGGBB'); }
    });
  };
  bindColor('fg', $('#fg'), $('#fgx'));
  bindColor('bg', $('#bg'), $('#bgx'));
  $('#swap').addEventListener('click', () => { const s = store.get(); store.set({ fg: s.bg, bg: s.fg }); });
  $('#rul').addEventListener('click', () => { ctx.ruler = !ctx.ruler; drawer.close(); render(); });

  // Rendering
  function render() {
    const s = store.get();
    for (const b of document.querySelectorAll('.seg button')) b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode));
    text.hidden = s.mode !== 'text';
    $('#image-ctl').hidden = s.mode !== 'image';
    $('#fg').value = s.fg.toLowerCase(); $('#fgx').value = s.fg;
    $('#bg').value = s.bg.toLowerCase(); $('#bgx').value = s.bg;
    const d = readingDistances(s.capCm);
    $('#dist').textContent = `${d.comfortM.toFixed(1)}–${d.limitM.toFixed(1)} M`;
    const r = contrastRatio(s.fg, s.bg), g = contrastGrade(r);
    $('#ctr').textContent = `${r.toFixed(1)}:1`;
    const dot = document.createElement('span');
    dot.className = `grade ${g}`;
    $('#grade').replaceChildren(dot, document.createTextNode(g));
    $('#hcap').textContent = `CAP ${s.capCm.toFixed(1)} CM`;
    $('#hfont').textContent = ctx.fonts?.labelFor?.(s.fontId) || 'Nessun font';
    for (const k of ['cap', 'trk', 'lead', 'wght']) dials[k].refresh();
    ctx.preview.refresh();
    drawRuler($('#ruler'), previewEl, ctx.ruler);
  }
  ctx.render = render;

  let saveTimer;
  store.subscribe(() => {
    render();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => setMeta(db, 'current', store.get()).catch(() => {}), 300);
  });

  const onResize = () => { refreshWarnings(); render(); };
  for (const ev of ['resize', 'orientationchange']) addEventListener(ev, onResize);
  window.visualViewport?.addEventListener('resize', refreshWarnings);
  document.fonts?.ready.then(render);

  render();
  await refreshWarnings();
  return ctx;
}

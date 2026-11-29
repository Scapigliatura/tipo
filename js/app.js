// Avvio di Tipo: avvisi, memoria persistente, service worker, interfaccia.
import { checkEnvironment } from './calibration.js';
import { openDb, getMeta, setMeta, getAll } from './db.js';
import { needsBackupReminder } from './backup.js';
import { readingDistances, contrastRatio, contrastGrade } from './readability.js';
import { DIALS } from './dial-model.js';
import { DEFAULT_STATE, createStore } from './state.js';
import { readEnv, renderWarnings } from './ui/warnings.js';
import { mountDial } from './ui/dial.js';
import { mountDrawer } from './ui/drawer.js';
import { mountPreview, drawRuler } from './ui/preview.js';
import { createFontRuntime, mountFontsPanel } from './ui/fonts-panel.js';
import { weightOptions } from './weights.js';
import { createImageRuntime, mountImageFlow } from './ui/image-flow.js';
import { mountPresetsPanel } from './ui/presets-panel.js';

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
      backupDue: !ctx.backupLater && needsBackupReminder(meta, Date.now()),
      onExport: ctx.onExport,
      onLater: () => { ctx.backupLater = true; refreshWarnings(); },
    });
  };
  ctx.refreshWarnings = refreshWarnings;

  // Anteprima e drawer
  const previewEl = $('#preview');
  ctx.preview = mountPreview(previewEl, store, {
    metricsFor: (...a) => ctx.fonts?.metricsFor(...a) ?? null,
    familyFor: (id) => ctx.fonts?.familyFor(id) ?? null,
    missingFor: (id, t) => ctx.fonts?.missingFor(id, t) ?? [],
  }, {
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
  // Ghiera peso: asse variabile, oppure scorre tra i file della stessa famiglia.
  let weightList = null; // [{weight, fontId}] in modalità lista
  dials.wght = mountDial(
    $('#d-wght'),
    { min: 100, max: 900, step: 1, label: 'WGHT', unit: '', decimals: 0 },
    () => {
      const s = store.get();
      if (weightList) return weightList.find((w) => w.fontId === s.fontId)?.weight ?? null;
      return s.wght;
    },
    (v) => {
      if (weightList) {
        const hit = weightList.find((w) => w.weight === v);
        if (hit) store.set({ fontId: hit.fontId, wght: null });
      } else store.set({ wght: v });
    },
  );
  ctx.dials = dials;

  // Font
  const fontRecords = await getAll(db, 'fonts');
  ctx.fonts = createFontRuntime(fontRecords);
  await ctx.fonts.ready;
  const configureWeight = () => {
    const s = store.get();
    // Famiglia e stile dai dati del font (name ID 16/17), non dal record salvato.
    const recs = ctx.fontsPanel.records()
      .filter((r) => ctx.fonts.infoById.has(r.id))
      .map((r) => { const i = ctx.fonts.infoById.get(r.id); return { ...r, family: i.family, style: i.style, weightClass: i.weightClass }; });
    const sel = recs.find((r) => r.id === s.fontId) || null;
    const opt = weightOptions(sel, recs, ctx.fonts.infoById);
    weightList = null;
    if (opt.kind === 'variable') {
      dials.wght.setConfig({ min: opt.min, max: opt.max, step: 10, label: 'WGHT', unit: '', decimals: 0 });
      dials.wght.setEnabled(true);
    } else if (opt.kind === 'list') {
      weightList = opt.weights;
      dials.wght.setConfig({ min: 1, max: 1000, step: 1, label: 'WGHT', unit: '', decimals: 0 }, { list: opt.weights.map((w) => w.weight) });
      dials.wght.setEnabled(true);
    } else {
      dials.wght.setEnabled(false, sel ? opt.reason : 'Carica un font');
    }
  };
  ctx.fontsPanel = mountFontsPanel($('#fonts-panel'), store, ctx.fonts, db, { onFontsChanged: configureWeight, toast });
  await ctx.fontsPanel.refresh();
  if (store.get().fontId && !ctx.fonts.familyFor(store.get().fontId)) store.set({ fontId: null, wght: null });
  configureWeight();
  let lastFontId = store.get().fontId;
  store.subscribe((s) => {
    if (s.fontId !== lastFontId) { lastFontId = s.fontId; configureWeight(); ctx.fontsPanel.render(); }
  });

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
  $('#q-bw').addEventListener('click', () => store.set({ fg: '#000000', bg: '#FFFFFF' }));
  $('#q-wb').addEventListener('click', () => store.set({ fg: '#FFFFFF', bg: '#000000' }));
  $('#swap').addEventListener('click', () => { const s = store.get(); store.set({ fg: s.bg, bg: s.fg }); });
  $('#rul').addEventListener('click', () => { ctx.ruler = !ctx.ruler; drawer.close(); render(); });

  // Rendering
  function render() {
    const s = store.get();
    for (const b of document.querySelectorAll('.seg button')) b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode));
    // In modalità Immagine restano solo i comandi che agiscono sul ritaglio.
    const isImage = s.mode === 'image';
    for (const n of document.querySelectorAll('[data-only=text]')) n.hidden = isImage;
    $('#image-ctl').hidden = !isImage;
    $('#cap-lab').textContent = isImage ? 'Altezza del ritaglio · cap height' : 'Cap height';
    $('.readout').style.gridTemplateColumns = isImage ? '1fr' : '';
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
    $('#hfont').textContent = s.mode === 'image' ? 'Immagine' : ctx.fonts?.labelFor?.(s.fontId) || 'Nessun font';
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

  // Immagini
  ctx.images = createImageRuntime(db);
  ctx.imageFlow = mountImageFlow($('#image-flow'), store, db, ctx.images, { toast });
  $('#img-new').addEventListener('click', () => ctx.imageFlow.start());
  $('#img-recrop').addEventListener('click', () => ctx.imageFlow.recrop());
  let lastImageId = null;
  const syncImage = async (s) => {
    if (s.imageId === lastImageId) return;
    lastImageId = s.imageId;
    const ok = await ctx.images.ensure(s.imageId);
    if (s.imageId && !ok) store.set({ imageId: null });
    else render();
  };
  store.subscribe(syncImage);
  await syncImage(store.get());

  // Combinazioni e backup
  ctx.presets = mountPresetsPanel($('#presets-panel'), store, db, ctx.fonts, {
    toast,
    onBackupDone: refreshWarnings,
    openDrawer: () => drawer.open(),
    async onImported() {
      for (const r of await getAll(db, 'fonts')) {
        if (!ctx.fonts.infoById.has(r.id)) await ctx.fonts.add(r).catch(() => {});
      }
      await ctx.fontsPanel.refresh();
      configureWeight();
      render();
      await refreshWarnings();
    },
  });
  await ctx.presets.refresh();
  $('#save').addEventListener('click', () => ctx.presets.startSave());
  ctx.onExport = () => ctx.presets.runExport();

  const onResize = () => { refreshWarnings(); render(); };
  for (const ev of ['resize', 'orientationchange']) addEventListener(ev, onResize);
  window.visualViewport?.addEventListener('resize', refreshWarnings);
  document.fonts?.ready.then(render);

  render();
  await refreshWarnings();
  return ctx;
}

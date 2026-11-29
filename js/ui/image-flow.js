// Immagine in scala: scelta dalla Galleria e ritaglio della riga. L'altezza reale si regola con la ghiera.
import { put, get, markChanged, newId } from '../db.js';

const MAX_CANVAS_PX = 16_000_000; // limite dei canvas di iOS

/* Immagini salvate → URL e dimensioni in pixel del ritaglio */
export function createImageRuntime(db) {
  const cache = new Map(); // id → {url, w, h}
  async function ensure(id) {
    if (!id) return null;
    if (cache.has(id)) return cache.get(id);
    const rec = await get(db, 'images', id);
    if (!rec) return null;
    const entry = { url: URL.createObjectURL(rec.blob), w: rec.crop.w, h: rec.crop.h };
    cache.set(id, entry);
    return entry;
  }
  return {
    ensure,
    forget(id) { const e = cache.get(id); if (e) URL.revokeObjectURL(e.url); cache.delete(id); },
    urlFor: (id) => cache.get(id)?.url ?? null,
    sizeFor: (id) => (cache.has(id) ? { w: cache.get(id).w, h: cache.get(id).h } : null),
  };
}

const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* Palco con zoom a due dita e spostamento a un dito; `grab` decide se un tocco afferra un elemento */
function makeStage(stage, img, natW, natH, { grab, redraw }) {
  const v = { s: 1, tx: 0, ty: 0 };
  const fit = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    v.s = Math.min(W / natW, H / natH);
    v.tx = (W - natW * v.s) / 2; v.ty = (H - natH * v.s) / 2;
  };
  const apply = () => { img.style.transform = `translate(${v.tx}px,${v.ty}px) scale(${v.s})`; redraw(); };
  const toImg = (x, y) => ({ x: (x - v.tx) / v.s, y: (y - v.ty) / v.s });
  const toScreen = (p) => ({ x: p.x * v.s + v.tx, y: p.y * v.s + v.ty });
  const pts = new Map();
  let drag = null, pinch = null;
  const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) {
      drag = null;
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: v.s, c: toImg((a.x + b.x) / 2, (a.y + b.y) / 2) };
    } else if (pts.size === 1) {
      const p = local(e);
      const g = grab(p);
      drag = g ? { kind: 'item', move: g } : { kind: 'pan', x: p.x, y: p.y, tx: v.tx, ty: v.ty };
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const p = local(e);
    pts.set(e.pointerId, p);
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      v.s = Math.max(0.05, Math.min(20, pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      v.tx = m.x - pinch.c.x * v.s; v.ty = m.y - pinch.c.y * v.s;
      apply();
    } else if (drag?.kind === 'pan') {
      v.tx = drag.tx + p.x - drag.x; v.ty = drag.ty + p.y - drag.y; apply();
    } else if (drag?.kind === 'item') {
      drag.move(toImg(p.x, p.y)); redraw();
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 0) drag = null; };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  return { fit: () => { fit(); apply(); }, toScreen, view: v };
}

const loadImage = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });

export function mountImageFlow(root, store, db, images, { toast, onSaved } = {}) {
  let original = null; // {url, img} della sessione corrente: permette di rifare il ritaglio
  const picker = h('input', { type: 'file', accept: 'image/*', hidden: true });
  document.body.append(picker);
  picker.addEventListener('change', async () => {
    const f = picker.files[0];
    picker.value = '';
    if (!f) return;
    try {
      if (original) URL.revokeObjectURL(original.url);
      const url = URL.createObjectURL(f);
      original = { url, img: await loadImage(url) };
      cropStep();
    } catch { toast?.('Impossibile aprire questa immagine'); }
  });

  const close = () => { root.hidden = true; root.replaceChildren(); };

  function screen(title, hint, bar) {
    const stage = h('div', { className: 'stage' });
    const err = h('p', { className: 'err', hidden: true });
    root.replaceChildren(h('h2', { textContent: title }), h('p', { textContent: hint }), stage, err, bar);
    root.hidden = false;
    return { stage, err };
  }

  function cropStep() {
    const { img } = original;
    const W = img.naturalWidth, H = img.naturalHeight;
    const r = { x: W * 0.1, y: H * 0.4, w: W * 0.8, h: H * 0.2 };
    const cancel = h('button', { className: 'key', textContent: 'Annulla' });
    const ok = h('button', { className: 'key acc', textContent: 'Usa questo ritaglio' });
    const bar = h('div', { className: 'flowbar' }, cancel, h('span', { style: 'flex:1' }), ok);
    const { stage } = screen('Ritaglia la riga', 'Trascina i quattro angoli stretti attorno alle maiuscole della riga: l\u2019altezza del ritaglio sarà la cap height. Due dita per ingrandire.', bar);
    const pic = h('img', { src: original.url, alt: '' });
    const rect = h('div', { className: 'rect' });
    const handles = [0, 1, 2, 3].map(() => h('div', { className: 'h' }));
    stage.append(pic, rect, ...handles);
    const corner = (i) => ({ x: i % 2 ? r.x + r.w : r.x, y: i > 1 ? r.y + r.h : r.y });
    const st = makeStage(stage, pic, W, H, {
      grab(p) {
        const i = handles.findIndex((_, k) => { const c = st.toScreen(corner(k)); return Math.hypot(c.x - p.x, c.y - p.y) < 30; });
        if (i < 0) return null;
        const fx = i % 2 ? r.x : r.x + r.w, fy = i > 1 ? r.y : r.y + r.h; // angolo opposto fisso
        return (q) => {
          const x = Math.max(0, Math.min(W, q.x)), y = Math.max(0, Math.min(H, q.y));
          r.x = Math.min(fx, x); r.w = Math.abs(x - fx); r.y = Math.min(fy, y); r.h = Math.abs(y - fy);
        };
      },
      redraw() {
        const a = st.toScreen({ x: r.x, y: r.y }), b = st.toScreen({ x: r.x + r.w, y: r.y + r.h });
        Object.assign(rect.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${b.x - a.x}px`, height: `${b.y - a.y}px` });
        handles.forEach((el, k) => { const c = st.toScreen(corner(k)); el.style.left = `${c.x}px`; el.style.top = `${c.y}px`; });
      },
    });
    requestAnimationFrame(st.fit);
    cancel.addEventListener('click', close);
    ok.addEventListener('click', async () => {
      const w = Math.round(r.w), hh = Math.round(r.h);
      if (w < 10 || hh < 10) { toast?.('Ritaglio troppo piccolo'); return; }
      if (w * hh > MAX_CANVAS_PX) { toast?.('Ritaglio troppo grande: scegli una porzione più piccola'); return; }
      const c = document.createElement('canvas');
      c.width = w; c.height = hh;
      c.getContext('2d').drawImage(img, Math.round(r.x), Math.round(r.y), w, hh, 0, 0, w, hh);
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      const id = newId();
      await put(db, 'images', { id, blob, type: 'image/png', crop: { x: Math.round(r.x), y: Math.round(r.y), w, h: hh }, addedAt: Date.now() });
      await markChanged(db, Date.now());
      await images.ensure(id);
      close();
      store.set({ mode: 'image', imageId: id });
      onSaved?.(id);
    });
  }

  return {
    start: () => picker.click(),
    recrop: () => (original ? cropStep() : picker.click()),
  };
}

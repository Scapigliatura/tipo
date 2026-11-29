// Ghiera a rullo: trascina a sinistra per aumentare, uno scatto ogni 12 px.
import { snap, snapToList, formatDial } from '../dial-model.js';

const PX = 12;

export function mountDial(el, cfg, getValue, onChange, opts = {}) {
  const canvas = el.querySelector('canvas');
  const why = el.querySelector('.why');
  let btn = el.querySelector('.val');
  let list = opts.list || null;
  let enabled = true;

  const toIndex = (v) => (list ? list.indexOf(snapToList(v, list)) : Math.round((v - cfg.min) / cfg.step));
  const fromIndex = (n) => (list ? list[Math.max(0, Math.min(list.length - 1, n))] : snap(cfg.min + n * cfg.step, cfg));
  const count = () => (list ? list.length : Math.round((cfg.max - cfg.min) / cfg.step) + 1);
  const valueText = (v) => formatDial(v, { ...cfg, label: '', unit: '' }).trim();

  function showValue() {
    const v = getValue();
    btn.replaceChildren(document.createTextNode(v == null ? '—' : valueText(v)));
    if (cfg.unit && v != null) {
      const s = document.createElement('small');
      s.textContent = cfg.unit;
      btn.append(s);
    }
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const x = canvas.getContext('2d');
    x.scale(dpr, dpr);
    x.clearRect(0, 0, W, H);
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim(), acc = css.getPropertyValue('--acc').trim();
    const v = getValue();
    if (v == null) return;
    const n0 = toIndex(v), half = Math.ceil(W / 2 / PX) + 1, total = count();
    x.font = '600 9px "JetBrains Mono", monospace';
    x.textAlign = 'center';
    x.fillStyle = ink;
    for (let k = -half; k <= half; k++) {
      const n = n0 + k;
      if (n < 0 || n >= total) continue;
      const px = W / 2 + k * PX;
      const major = list ? true : n % 10 === 0, mid = !list && n % 5 === 0;
      x.globalAlpha = Math.max(0.15, 1 - Math.abs(k) / half);
      x.fillRect(Math.round(px) - 0.5, 4, major ? 1.5 : 1, major ? 16 : mid ? 11 : 7);
      if (major && (!list || Math.abs(k) % 3 === 0)) x.fillText(valueText(fromIndex(n)), px, 34);
    }
    x.globalAlpha = 1;
    x.fillStyle = acc;
    x.beginPath(); x.moveTo(W / 2 - 5, 0); x.lineTo(W / 2 + 5, 0); x.lineTo(W / 2, 6); x.fill();
    x.fillRect(W / 2 - 1, 0, 2, 24);
  }

  let x0 = null, n0 = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled || getValue() == null) return;
    x0 = e.clientX; n0 = toIndex(getValue());
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (x0 == null) return;
    const v = fromIndex(n0 + Math.round(-(e.clientX - x0) / PX));
    if (v !== getValue()) onChange(v);
  });
  const end = () => { x0 = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  function editValue() {
    if (!enabled || getValue() == null) return;
    const inp = document.createElement('input');
    inp.inputMode = 'decimal';
    inp.value = String(getValue());
    inp.setAttribute('aria-label', el.querySelector('.lab')?.textContent || 'Valore');
    btn.replaceWith(inp);
    inp.focus(); inp.select();
    let done = false;
    const commit = () => {
      if (done) return;
      done = true;
      const v = parseFloat(inp.value.replace(',', '.'));
      inp.replaceWith(btn);
      if (Number.isFinite(v)) onChange(list ? snapToList(v, list) : snap(v, cfg));
      refresh();
    };
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  }
  btn.addEventListener('click', editValue);

  function refresh() { showValue(); draw(); }

  function setEnabled(on, reason = '') {
    enabled = on;
    el.classList.toggle('off', !on);
    if (why) { why.hidden = on || !reason; why.textContent = reason; }
    refresh();
  }

  function setConfig(nextCfg, nextOpts = {}) {
    cfg = nextCfg;
    list = nextOpts.list || null;
    refresh();
  }

  refresh();
  return { refresh, setEnabled, setConfig };
}

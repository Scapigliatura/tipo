// Anteprima a grandezza reale (testo o riga d'immagine) e righello di verifica.
import { PX_PER_CM } from '../calibration.js';
import { typographyCss, previewContent } from '../state.js';
import { imageCssSize } from '../image-scale.js';

const NO_IMAGES = { urlFor: () => null, sizeFor: () => null };

export function mountPreview(el, store, fonts, images = NO_IMAGES) {
  const sign = el.querySelector('#sign');
  const img = el.querySelector('#crop');
  const over = document.querySelector('#over');
  const missingEl = document.querySelector('#missing');

  function placeholder(text) {
    sign.hidden = false; img.hidden = true;
    sign.className = 'placeholder';
    sign.removeAttribute('style');
    sign.textContent = text;
  }

  function refresh() {
    const s = store.get();
    let missing = [];
    el.style.background = s.bg;
    document.body.style.background = s.bg;
    const content = previewContent(s);
    if (content.kind === 'image') {
      const url = images.urlFor(content.imageId);
      const size = imageCssSize(images.sizeFor(content.imageId), s.capCm);
      if (!url || !size) placeholder('Scegli un’immagine e ritaglia la riga');
      else if (size.tooWide) placeholder('Ritaglio troppo largo: oltre 2 m a grandezza reale. Riduci l’altezza o ritaglia meno.');
      else {
        sign.hidden = true; img.hidden = false;
        if (img.src !== url) img.src = url;
        img.style.width = `${size.w}px`;
        img.style.height = `${size.h}px`;
      }
    } else if (content.kind === 'placeholder') {
      placeholder(s.mode === 'image' ? 'Scegli un’immagine e ritaglia la riga' : 'Scrivi un testo');
    } else {
      const m = fonts?.metricsFor(s.fontId, s.wght);
      const family = fonts?.familyFor(s.fontId);
      if (!m || !family) placeholder('Carica un font');
      else {
        sign.hidden = false; img.hidden = true;
        sign.className = '';
        const t = typographyCss(s, m.capUnits, m.unitsPerEm);
        Object.assign(sign.style, {
          fontFamily: `"${family}"`,
          fontSize: `${t.fontSizePx}px`,
          letterSpacing: `${t.letterSpacingEm}em`,
          lineHeight: `${t.lineHeightPx}px`,
          color: s.fg,
          // Sempre lo stesso wght usato per misurare la H (anche quando lo stato non ne ha uno).
          fontVariationSettings: m.variable ? `'wght' ${m.wght}` : 'normal',
          fontWeight: 'normal',
        });
        sign.textContent = content.text;
        missing = fonts.missingFor ? fonts.missingFor(s.fontId, content.text) : [];
      }
    }
    missingEl.textContent = missing.length ? `Caratteri non presenti nel font: ${missing.join(' ')}` : '';
    missingEl.hidden = missing.length === 0;
    requestAnimationFrame(() => {
      const tooBig = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      over.classList.toggle('on', tooBig);
    });
  }
  return { refresh };
}

export function drawRuler(canvas, previewEl, on) {
  canvas.classList.toggle('on', on);
  if (!on) return;
  const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const x = canvas.getContext('2d');
  x.scale(dpr, dpr);
  const top = parseFloat(getComputedStyle(previewEl).paddingTop) || 0;
  x.fillStyle = 'rgba(247,247,244,.94)';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#111214';
  x.font = '600 11px "JetBrains Mono", monospace';
  x.textBaseline = 'middle';
  for (let mm = 0; mm <= 100; mm++) {
    const py = top + (mm / 10) * PX_PER_CM;
    if (py > H) break;
    const w = mm % 10 === 0 ? 28 : mm % 5 === 0 ? 20 : 11;
    x.fillRect(0, Math.round(py), w, 1);
    if (mm % 10 === 0) x.fillText(String(mm / 10), 34, py);
  }
  x.fillText('cm', 34, Math.max(10, top - 10));
}

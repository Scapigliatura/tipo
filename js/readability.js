// Aiuto alla leggibilità: distanze di lettura empiriche e contrasto WCAG.

// 1 pollice ogni 10 piedi (comoda) e 1 pollice ogni 30 piedi (limite, indice MUTCD).
const COMFORT_M_PER_CM = 1.2;
const LIMIT_M_PER_CM = 3.6;

const round2 = (x) => Math.round(x * 100) / 100;

export function readingDistances(capCm) {
  return { comfortM: round2(capCm * COMFORT_M_PER_CM), limitM: round2(capCm * LIMIT_M_PER_CM) };
}

export function parseHex(hex) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) throw new Error('Colore non valido');
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

function luminance({ r, g, b }) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(fgHex, bgHex) {
  const a = luminance(parseHex(fgHex));
  const b = luminance(parseHex(bgHex));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function contrastGrade(ratio) {
  if (ratio >= 4.5) return 'buono';
  if (ratio >= 3) return 'sufficiente';
  return 'scarso';
}

// Lettura dei font e calcolo della dimensione CSS per una cap height esatta.
import { create } from '../vendor/fontkit.mjs';
import { PX_PER_CM } from './calibration.js';

export class FontError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FontError';
  }
}

const MSG_FORMAT = 'Formato non supportato o file danneggiato';
const MSG_NO_CAP = 'Impossibile determinare la cap height di questo font';
const CODE_H = 0x48;

export function parseFont(bytes) {
  let font;
  try {
    font = create(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  } catch {
    throw new FontError(MSG_FORMAT);
  }
  // Le collezioni (.ttc/.dfont) espongono `fonts` invece di un singolo font.
  if (!font || Array.isArray(font.fonts) || !font.unitsPerEm) throw new FontError(MSG_FORMAT);
  const os2 = font['OS/2'] || {};
  const axis = font.variationAxes?.wght;
  return {
    family: font.familyName || 'Senza nome',
    style: font.subfamilyName || '',
    weightClass: os2.usWeightClass || 400,
    unitsPerEm: font.unitsPerEm,
    sCapHeight: os2.capHeight > 0 ? os2.capHeight : null,
    wghtAxis: axis ? { min: axis.min, max: axis.max, default: axis.default } : null,
    font,
  };
}

export function capHeightUnits(font, wght) {
  const instance = wght != null && typeof font.getVariation === 'function' ? font.getVariation({ wght }) : font;
  const os2Cap = font['OS/2']?.capHeight > 0 ? font['OS/2'].capHeight : null;
  const glyph = instance.glyphForCodePoint(CODE_H);
  const hMaxY = glyph && glyph.id !== 0 ? glyph.bbox?.maxY : null;
  if (hMaxY > 0) {
    const mismatch = os2Cap != null && Math.abs(hMaxY - os2Cap) / os2Cap > 0.005;
    return { units: hMaxY, source: 'H', mismatch };
  }
  if (os2Cap != null) return { units: os2Cap, source: 'OS2', mismatch: false };
  throw new FontError(MSG_NO_CAP);
}

export function fontSizePx(capCm, unitsPerEm, capUnits) {
  return (capCm * PX_PER_CM * unitsPerEm) / capUnits;
}

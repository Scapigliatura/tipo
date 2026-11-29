// Opzioni della ghiera peso: asse variabile, pesi della stessa famiglia, o niente.
const REASON = 'Carica un font variabile o più pesi della stessa famiglia';
const isItalic = (style = '') => /italic|oblique/i.test(style);

export function weightOptions(selected, all, infoById) {
  if (!selected) return { kind: 'none', reason: REASON };
  const axis = infoById.get(selected.id)?.wghtAxis;
  if (axis) return { kind: 'variable', min: axis.min, max: axis.max, default: axis.default };
  const family = selected.family.toLowerCase();
  const italic = isItalic(selected.style);
  const same = all
    .filter((r) => r.family.toLowerCase() === family && isItalic(r.style) === italic)
    .sort((a, b) => a.weightClass - b.weightClass);
  if (same.length >= 2) return { kind: 'list', weights: same.map((r) => ({ weight: r.weightClass, fontId: r.id })) };
  return { kind: 'none', reason: REASON };
}

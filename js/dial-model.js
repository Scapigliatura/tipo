// Logica pura delle ghiere: valori discreti, trascinamento, etichette.
export const DIALS = {
  cap: { min: 0.5, max: 20, step: 0.1, label: 'CAP', unit: 'CM', decimals: 1 },
  tracking: { min: -100, max: 300, step: 5, label: 'TRK', unit: '', decimals: 0, signed: true },
  leading: { min: 1, max: 4, step: 0.1, label: 'LEAD', unit: '×', decimals: 1 },
};

export function snap(value, { min, max, step, decimals = 0 }) {
  const stepped = min + Math.round((value - min) / step) * step;
  const clamped = Math.min(max, Math.max(min, stepped));
  return Number(clamped.toFixed(decimals));
}

// Come una ghiera a rullo: trascinando a sinistra la scala scorre e il valore sale.
export function dragToValue(start, dxPx, cfg, pxPerStep = 12) {
  const steps = Math.round(-dxPx / pxPerStep);
  return snap(start + steps * cfg.step, cfg);
}

export function snapToList(value, list) {
  return list.reduce((best, v) => (Math.abs(v - value) < Math.abs(best - value) ? v : best), list[0]);
}

export function formatDial(value, cfg) {
  let text = value.toFixed(cfg.decimals ?? 0);
  if (cfg.signed && value > 0) text = `+${text}`;
  return [cfg.label, text, cfg.unit].filter(Boolean).join(' ');
}

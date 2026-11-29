// Misura reale sullo schermo dell'iPhone 16.
export const PPI = 460;
export const SCALE = 3;
// Correzione da regolare solo se la verifica col righello mostra un errore sistematico.
export const CORREZIONE = 1.0;
export const PX_PER_CM = (PPI / 2.54 / SCALE) * CORREZIONE;

export const MSG_DEVICE = 'Dispositivo o "Zoom schermo" non compatibili: le misure non sono affidabili.';
export const MSG_ZOOM = 'Zoom della pagina attivo: riporta lo zoom al 100%.';

const SHORT = 393;
const LONG = 852;

export function cmToPx(cm) {
  return cm * PX_PER_CM;
}

export function pxToCm(px) {
  return px / PX_PER_CM;
}

export function checkEnvironment({ dpr, screenW, screenH, vvScale, innerW, standalone }) {
  const reasons = [];
  const screenOk = Math.min(screenW, screenH) === SHORT && Math.max(screenW, screenH) === LONG;
  if (dpr !== SCALE || !screenOk) reasons.push(MSG_DEVICE);
  else if (Math.abs(vvScale - 1) >= 0.001 || (innerW !== SHORT && innerW !== LONG)) reasons.push(MSG_ZOOM);
  return { reliable: reasons.length === 0, reasons, standalone: Boolean(standalone) };
}

// Scala reale di un ritaglio d'immagine a partire da una misura nota tra due punti.
import { PX_PER_CM } from './calibration.js';

export const MAX_SIDE_CM = 200;
const MIN_POINT_DISTANCE_PX = 10;

export function scaleFromPoints(p1, p2, cm) {
  if (!Number.isFinite(cm) || cm <= 0) throw new Error('Misura non valida');
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  if (dist < MIN_POINT_DISTANCE_PX) throw new Error('Punti troppo vicini');
  return (cm * PX_PER_CM) / dist;
}

export function realSizeCm(wPx, hPx, scale) {
  return { wCm: (wPx * scale) / PX_PER_CM, hCm: (hPx * scale) / PX_PER_CM };
}

export function exceedsLimit({ wCm, hCm }) {
  return wCm > MAX_SIDE_CM || hCm > MAX_SIDE_CM;
}

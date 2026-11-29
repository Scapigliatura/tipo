// Dimensione reale di un ritaglio d'immagine: la ghiera imposta l'altezza del ritaglio in cm
// (ritagliando stretto attorno alle maiuscole, è la cap height); la larghezza segue le proporzioni.
import { PX_PER_CM } from './calibration.js';

export const MAX_SIDE_CM = 200;

export function imageCssSize(crop, heightCm) {
  if (!crop || !(crop.w > 0) || !(crop.h > 0)) return null;
  const widthCm = (heightCm * crop.w) / crop.h;
  return { w: widthCm * PX_PER_CM, h: heightCm * PX_PER_CM, tooWide: widthCm > MAX_SIDE_CM + 1e-9 };
}

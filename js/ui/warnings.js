// Avvisi persistenti: misure non affidabili, app aperta in Safari, backup da fare.
export const MSG_TAB = "Apri Tipo dall'icona nella schermata Home: i dati di Safari e dell'app sono separati.";
export const MSG_BACKUP = 'Hai modifiche non salvate in un backup da più di 7 giorni.';

export function readEnv() {
  return {
    dpr: window.devicePixelRatio,
    screenW: screen.width,
    screenH: screen.height,
    vvScale: window.visualViewport ? window.visualViewport.scale : 1,
    innerW: window.innerWidth,
    standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  };
}

export function renderWarnings(container, result, { backupDue = false, onExport } = {}) {
  container.replaceChildren();
  const add = (text, soft, action) => {
    const el = document.createElement('div');
    el.className = soft ? 'warn soft' : 'warn';
    const span = document.createElement('span');
    span.textContent = text;
    el.append(span);
    if (action) {
      const b = document.createElement('button');
      b.textContent = action.label;
      b.addEventListener('click', action.run);
      el.append(b);
    }
    container.append(el);
  };
  for (const r of result.reasons) add(r, false);
  if (!result.standalone) add(MSG_TAB, true);
  if (backupDue) add(MSG_BACKUP, true, onExport ? { label: 'Esporta', run: onExport } : null);
}

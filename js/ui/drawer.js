// Drawer dal basso: si apre dalla maniglia, si chiude tirando giù o toccando l'anteprima.
export function mountDrawer(el, { handle, closeOn = [], onOpen } = {}) {
  const grip = el.querySelector('.grip');
  const set = (open) => {
    el.classList.toggle('open', open);
    handle?.setAttribute('aria-expanded', String(open));
    if (open) requestAnimationFrame(() => onOpen?.());
  };
  handle?.addEventListener('click', () => set(true));
  for (const t of closeOn) t.addEventListener('click', () => set(false));
  let y0 = null;
  grip.addEventListener('pointerdown', (e) => { y0 = e.clientY; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointerup', (e) => {
    if (y0 == null) return;
    const dy = e.clientY - y0;
    if (dy > 30 || Math.abs(dy) < 5) set(false);
    y0 = null;
  });
  return { open: () => set(true), close: () => set(false), isOpen: () => el.classList.contains('open') };
}

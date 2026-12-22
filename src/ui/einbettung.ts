/**
 * Meldet der einbettenden Seite die Höhe, damit das iframe ohne eigenen Scrollbalken mitwächst.
 * Übertragen wird nur die Höhe, keine Angaben aus dem Rechner.
 */
export function meldeHoehe() {
  if (window.parent === window) return;
  const melde = () =>
    window.parent.postMessage(
      {
        typ: 'rentenrechner:hoehe',
        hoehe: Math.ceil(document.getElementById('app')!.getBoundingClientRect().height),
      },
      '*',
    );
  new ResizeObserver(melde).observe(document.getElementById('app')!);
}

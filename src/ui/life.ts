// Vida en reposo: de una en una, las figuras cambian el peso de pie.
// Se para con la pestaña oculta y no arranca si el sistema pide reducir el movimiento.
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export const reducedMotion = (): boolean => !!calm?.matches;

/** Se inclina desde los pies y vuelve, una sola vez y sin rebote. */
export function sway(pup: Element): void {
  const to = Math.random() < 0.5 ? -3 : 2.5;
  pup.querySelector('.p-fig')?.animate(
    [{ transform: 'skewX(0deg)' }, { transform: `skewX(${to}deg) scaleY(1.015)`, offset: 0.4 }, { transform: `skewX(${to}deg) scaleY(1.015)`, offset: 0.55 }, { transform: 'skewX(0deg)' }],
    // Se suma a su postura: quien va tocada no se endereza para mecerse.
    { duration: 1500, easing: 'ease-in-out', composite: 'add' },
  );
}

/**
 * Da vida a las figuras de un contenedor: cada cierto tiempo, una al azar se mueve.
 * Se para solo cuando el contenedor sale de la página.
 */
export function enliven(container: Element, every = 720): void {
  if (reducedMotion()) return;
  const timer = window.setInterval(() => {
    if (!container.isConnected) return window.clearInterval(timer);
    if (document.visibilityState !== 'visible') return;
    const figs = [...container.querySelectorAll('.pup')].filter((p) => !p.closest('.w2, .st-ko, .st-hurt, .st-attack, .st-cast, .st-ready, .st-cheer'));
    if (figs.length) sway(figs[Math.floor(Math.random() * figs.length)]);
  }, every);
}

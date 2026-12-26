// Vida en reposo: parpadeos y el gesto propio de cada figura, de una en una y nunca a la vez.
// Se para con la pestaña oculta y no arranca si el sistema pide reducir el movimiento.
import { gestureOf } from './puppets';

const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export const reducedMotion = (): boolean => !!calm?.matches;

export function blink(root: Element): void {
  root.querySelector('.p-eyes')?.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.08)', offset: 0.5 }, { transform: 'scaleY(1)' }], { duration: 170, easing: 'ease-in-out' });
}

/** Gesto propio: la parte señalada gira, sube, late o suelta burbujas; plumas y penachos se mecen. */
export function gesture(root: Element): void {
  const pup = root.querySelector<SVGElement>('[data-pup]');
  if (!pup) return;
  const g = gestureOf(pup.dataset.pup ?? '');
  const a = g.amount;
  const frames: Keyframe[] =
    g.kind === 'rot'
      ? [{ transform: 'rotate(0deg)' }, { transform: `rotate(${a}deg)` }, { transform: `rotate(${-a * 0.3}deg)` }, { transform: `rotate(${a * 0.6}deg)` }, { transform: 'rotate(0deg)' }]
      : g.kind === 'bob'
        ? [{ transform: 'translateY(0)' }, { transform: `translateY(${a}px)` }, { transform: 'translateY(0)' }, { transform: `translateY(${a * 0.5}px)` }, { transform: 'translateY(0)' }]
        : [{ transform: 'scale(1)' }, { transform: `scale(${a})` }, { transform: 'scale(1)' }, { transform: `scale(${1 + (a - 1) * 0.6})` }, { transform: 'scale(1)' }];
  const main = g.kind === 'puff' ? null : (pup.querySelector(g.part === 'head' ? '.p-head' : '.p-ge.g1') ?? pup.querySelector('.p-arm'));
  main?.animate(frames, { duration: g.ms * 1.7, easing: 'ease-in-out' });
  for (const puff of pup.querySelectorAll('.p-puff')) {
    const rise = g.kind === 'puff' ? a : 10;
    puff.animate(
      [
        { opacity: 0, transform: 'translateY(4px) scale(0.6)' },
        { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.25 },
        { opacity: 0, transform: `translateY(${-rise}px) scale(1.15)` },
      ],
      { duration: 1100, easing: 'ease-out' },
    );
  }
  for (const sway of pup.querySelectorAll('.p-ge.g2')) {
    sway.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0deg)' }], { duration: 900, easing: 'ease-in-out' });
  }
}

/**
 * Da vida a las figuras de un contenedor: cada cierto tiempo, una al azar parpadea o hace su gesto.
 * Devuelve la función que lo detiene.
 */
export function enliven(container: Element, every = 720): () => void {
  if (reducedMotion()) return () => undefined;
  // Si el contenedor sale de la página (se cambió de pantalla), deja de animar solo.
  let seen = false;
  const timer = window.setInterval(() => {
    if (!container.isConnected) {
      if (seen) window.clearInterval(timer);
      return;
    }
    seen = true;
    if (document.visibilityState !== 'visible') return;
    const figs = [...container.querySelectorAll('.pup')].filter((p) => !p.closest('.st-ko, .st-hurt, .st-attack'));
    if (!figs.length) return;
    const fig = figs[Math.floor(Math.random() * figs.length)].parentElement!;
    if (Math.random() < 0.55) blink(fig);
    else gesture(fig);
  }, every);
  return () => window.clearInterval(timer);
}

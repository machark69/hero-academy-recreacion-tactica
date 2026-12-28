// Las 20 figuras del juego (SVG por código), hechas con fig-kit.ts, y cómo se piden desde la interfaz.
// Los estados (reposo, lista, ataca, recibe, KO, celebra) se resuelven en puppets.css a partir de las clases de cada parte.
import { ALBA } from './fig-alba';
import { ESPINAS } from './fig-espinas';
import { FORJA } from './fig-forja';
import { type Fig, type Gesture, render } from './fig-kit';
import { MAREA } from './fig-marea';

const FIGS: Record<string, Fig> = { ...ALBA, ...ESPINAS, ...MAREA, ...FORJA };

export const gestureOf = (id: string): Gesture => FIGS[id].gesture;

/** Contenido del busto, ya encajado en un lienzo de 100 × 100 (para los retratos con marco). */
export function puppetInner(id: string, flip = false): string {
  const [x, y, side] = FIGS[id].bust;
  const mirror = flip ? 'translate(100 0) scale(-1 1) ' : '';
  return `<g class="pup" transform="${mirror}translate(0 6) scale(${(100 / side).toFixed(3)}) translate(${-x} ${-y})">${render(FIGS[id], true, true)}</g>`;
}

/** Figura completa de una unidad. `lod` 0 = compacta (casilla) · 1 = esbelta (panel y retrato). */
export function puppetSVG(id: string, lod: 0 | 1 = 0): string {
  const fig = FIGS[id];
  return `<svg viewBox="0 0 100 116" class="pup${fig.flat ? ' flat' : ''}" data-pup="${id}" aria-hidden="true">${render(fig, lod === 1)}</svg>`;
}

// Las figuras del juego: una imagen por personaje (hechas con IA; encargos en docs/arte-ia.md) y cómo se piden desde la interfaz.
// Los estados (reposo, lista, ataca, recibe, KO, celebra) y las heridas se resuelven en puppets.css.

import { GAITS } from './legs';

interface Fig {
  /** Ancho de la imagen; todas miden 360 de alto y miran a la derecha. */
  w: number;
  /** Por dónde pasa el eje del cuerpo: lo que queda centrado sobre la peana. */
  x: number;
  /** Dónde empieza el cuerpo, sin contar astas ni cuernos: así todos miden lo que les toca y no lo que mida su lanza. */
  top: number;
  /** Alto del cuerpo en el lienzo. */
  tall: number;
  /** Recorte cuadrado del retrato: x, y, lado. */
  bust: [number, number, number];
}

const fig = (w: number, x: number, top: number, tall: number, bust: Fig['bust']): Fig => ({ w, x, top, tall, bust });

const FIGS: Record<string, Fig> = {
  alba_guardian: fig(196, 120, 50, 95, [38, 24, 134]),
  alba_ballestera: fig(255, 97, 2, 94, [36, -6, 126]),
  alba_clariga: fig(170, 110, 0, 99, [48, -4, 128]),
  alba_heraldo: fig(278, 114, 34, 93, [38, 14, 142]),
  alba_paladina: fig(211, 130, 62, 99, [70, 36, 128]),
  marea_coloso: fig(314, 155, 40, 95, [76, -6, 168]),
  marea_arponera: fig(287, 92, 2, 94, [36, -10, 124]),
  marea_sirena: fig(188, 107, 30, 98, [34, -6, 132]),
  marea_hechicera: fig(268, 141, 18, 92, [66, 4, 146]),
  marea_leviatan: fig(231, 118, 16, 101, [62, -4, 156]),
  forja_automata: fig(212, 109, 28, 94, [42, 0, 138]),
  forja_mosquetera: fig(198, 80, 10, 94, [18, -6, 132]),
  forja_mecanica: fig(163, 95, 22, 92, [32, 2, 126]),
  forja_morterista: fig(272, 137, 2, 88, [66, -8, 152]),
  forja_coloso: fig(267, 137, 14, 101, [66, -8, 152]),
  espinas_bestia: fig(349, 178, 12, 84, [170, 36, 184]),
  espinas_cazadora: fig(224, 150, 38, 94, [82, 18, 136]),
  espinas_druida: fig(238, 141, 34, 95, [62, -2, 156]),
  espinas_fiera: fig(293, 145, 2, 100, [104, -10, 156]),
  espinas_micomante: fig(223, 119, 2, 90, [14, -16, 208]),
  teatro_forzudo: fig(273, 115, 16, 95, [40, -8, 156]),
  teatro_cuchillera: fig(226, 141, 2, 95, [86, -10, 126]),
  teatro_titiritera: fig(182, 82, 0, 95, [26, -6, 134]),
  teatro_ilusionista: fig(207, 122, 0, 97, [58, -6, 134]),
  teatro_arlequin: fig(349, 213, 34, 100, [134, 20, 156]),
};

/** `<image>` con la figura a escala `k` y el punto (x, y) de la imagen en el origen del lienzo. */
const image = (id: string, k: number, x: number, y: number, attrs = ''): string =>
  `<image${attrs} href="${new URL(`./arte/${id}.webp`, import.meta.url).href}" x="${(-x * k).toFixed(2)}" y="${(-y * k).toFixed(2)}" width="${(FIGS[id].w * k).toFixed(2)}" height="${(360 * k).toFixed(2)}"/>`;

/** Busto ya encajado en un lienzo de 100 × 100 (para los retratos con marco). */
export function puppetInner(id: string, flip = false): string {
  const [x, y, side] = FIGS[id].bust;
  return `<g class="pup"${flip ? ' transform="translate(100 0) scale(-1 1)"' : ''}>${image(id, 100 / side, x, y)}</g>`;
}

/** De qué está hecho quien no sangra: el metal se abolla y la piedra se raja. */
const HARD = new Set(['alba_guardian', 'alba_paladina', 'marea_coloso', 'forja_automata', 'forja_coloso']);

/** Un corte curvo, ancho en el centro y afilado en las puntas. */
const cut = (x: number, y: number, dx: number, dy: number, w: number): string => {
  const at = (k: number) => `${(x + dx / 2 - (dy * k) / 10).toFixed(1)} ${(y + dy / 2 + (dx * k) / 10).toFixed(1)}`;
  return `M${x} ${y}Q${at(3)} ${x + dx} ${y + dy}Q${at(3 - w)} ${x} ${y}Z`;
};
/** Un zarpazo: tres cortes a la par, el de en medio más largo. */
const claw = (x: number, y: number, dx: number, dy: number, gap: number): string =>
  [[0, 0.75], [1, 1], [2, 0.7]].map(([i, k]) => cut(x + i * gap, y - i * gap * 0.45, dx * k, dy * k, 2.3)).join('');

/**
 * Heridas sobre un cuerpo de 100 de alto con los pies en el origen, y la tierra y el golpe que llevan alrededor. El primer
 * grupo sale con el primer rasguño; los otros, al bajar del 60 y del 30 % de vida.
 */
const CUTS = [cut(3, -64, 10, 19, 2.6) + cut(11, -61, 7, 14, 2.4), claw(-17, -54, 7, 20, 6), claw(0, -34, -9, 19, 6) + cut(6, -87, 4, 13, 2.6)];
const GRIME = [
  'M1 -58Q9 -66 16 -50Q12 -40 5 -46Z',
  'M-21 -54Q-10 -66 3 -58Q6 -40 -4 -34Q-16 -34 -21 -54Z',
  'M-4 -36Q8 -46 15 -38Q12 -18 -2 -14Q-14 -14 -4 -36ZM2 -88Q12 -90 13 -76Q8 -70 3 -76Z',
];

/** Cuánto se le nota el castigo a una figura: nada, un rasguño (`w0`), tocada (`w1`) o malherida (`w2`). Los dos últimos, con los mismos cortes que la barra de vida. */
export const wound = (frac: number): '' | 'w0' | 'w1' | 'w2' => (frac > 0.9 ? '' : frac > 0.6 ? 'w0' : frac > 0.3 ? 'w1' : 'w2');

let masks = 0;

/** Figura completa de una unidad: lienzo de 100 × 116 con el suelo en y = 104. Las heridas solo pintan dentro de su silueta. */
export function puppetSVG(id: string): string {
  const { x, top, tall } = FIGS[id];
  const k = tall / (358 - top);
  const art = image(id, k, x, 358);
  const m = `wm${++masks}`;
  const size = (tall / 100).toFixed(2);
  // La mitad los lleva al otro lado: dos vecinas no enseñan la misma herida.
  const side = id.length % 2 ? '-' : '';
  const hurt = CUTS.map((d, i) => `<g class="c${i + 1}"><path class="grime" d="${GRIME[i]}"/><path d="${d}"/></g>`).join('');
  return `<svg viewBox="0 0 100 116" class="pup" data-pup="${id}" aria-hidden="true"><g class="p-fig"><g transform="translate(50 104)">${art}<mask id="${m}" style="mask-type:alpha">${art}</mask><g class="cuts${HARD.has(id) ? ' hard' : ''}" mask="url(#${m})"><g transform="scale(${side}${size} ${size})">${hurt}</g></g></g></g></svg>`;
}

/**
 * Desmonta la figura para andar: recorta las piernas de su imagen y pone detrás una copia de cada una, colgada de la cadera.
 * Devuelve las piernas, listas para girarlas, y cómo volver a dejar la figura de una pieza. Solo mientras anda: quieta es una sola imagen.
 */
export async function unhinge(pup: SVGSVGElement): Promise<{ legs: SVGGElement[]; open: number; mend: () => void }> {
  const id = pup.dataset.pup!;
  const { x, top, tall } = FIGS[id];
  const { legs, back } = GAITS[id];
  const k = tall / (358 - top);
  const n = `lg${++masks}`;
  /** Contorno con el punto (ox, oy) de la imagen en el origen. */
  const path = (o: string, ox: number, oy: number) => `M${o.split(' ').map((v, i) => ((+v - (i % 2 ? oy : ox)) * k).toFixed(1)).join(' ')}Z`;
  const box = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  // La pierna sube un poco más de lo que asoma: al girar, la ropa la tapa en vez de dejar un hueco.
  box.innerHTML =
    `<clipPath id="${n}"><path clip-rule="evenodd" d="M-200 -200H200V200H-200Z${legs.map((l) => path(l[2], x, 358)).join('')}"/></clipPath>` +
    (back ? `<path fill="${back[0]}" d="${path(back[1], x, 358)}"/>` : '') +
    legs
      .map(([hx, hy, o], i) => {
        const d = path(o, hx, hy);
        return `<clipPath id="${n}-${i}"><path d="${d}"/><path d="${d}" transform="translate(0 ${(-14 * k).toFixed(1)})"/></clipPath><g transform="translate(${((hx - x) * k).toFixed(2)} ${((hy - 358) * k).toFixed(2)})"><g class="leg">${image(id, k, hx, hy, ` clip-path="url(#${n}-${i})"`)}</g></g>`;
      })
      .join('');
  // Las copias llegan ya descodificadas: si no, habría un instante sin piernas. (TypeScript aún no conoce este `decode`.)
  const ready = [...box.querySelectorAll('image')].map((i) => (i as unknown as Partial<HTMLImageElement>).decode?.().catch(() => undefined));
  await Promise.race([Promise.all(ready), new Promise((r) => setTimeout(r, 150))]);
  const whole = pup.querySelectorAll('image');
  whole[0].before(box);
  whole.forEach((i) => i.setAttribute('clip-path', `url(#${n})`));
  return {
    legs: [...box.querySelectorAll<SVGGElement>('.leg')],
    // Con túnica solo asoma el pie: da pasos más cortos.
    open: Math.min(1, Math.max(0.45, (358 - Math.min(...legs[0][2].split(' ').filter((_, i) => i % 2).map(Number))) / 65)),
    mend: () => {
      whole.forEach((i) => i.removeAttribute('clip-path'));
      box.remove();
    },
  };
}

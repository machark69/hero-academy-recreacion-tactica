// Las figuras del juego: una imagen por personaje (hechas con IA; encargos en docs/arte-ia.md) y cómo se piden desde la interfaz.
// Los estados (reposo, lista, ataca, recibe, KO, celebra) y las heridas se resuelven en puppets.css.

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
const image = (id: string, k: number, x: number, y: number): string =>
  `<image href="${new URL(`./arte/${id}.webp`, import.meta.url).href}" x="${(-x * k).toFixed(2)}" y="${(-y * k).toFixed(2)}" width="${(FIGS[id].w * k).toFixed(2)}" height="${(360 * k).toFixed(2)}"/>`;

/** Busto ya encajado en un lienzo de 100 × 100 (para los retratos con marco). */
export function puppetInner(id: string, flip = false): string {
  const [x, y, side] = FIGS[id].bust;
  return `<g class="pup"${flip ? ' transform="translate(100 0) scale(-1 1)"' : ''}>${image(id, 100 / side, x, y)}</g>`;
}

/** De qué está hecho quien no sangra: el metal se abolla y la piedra se raja. */
const HARD = new Set(['alba_guardian', 'alba_paladina', 'marea_coloso', 'forja_automata', 'forja_coloso']);

/** Un corte: ancho en el centro y afilado en las puntas. */
const cut = (x: number, y: number, dx: number, dy: number, w: number): string => {
  const n = w / Math.hypot(dx, dy);
  const mid = (k: number) => `${(x + dx / 2 - dy * n * k).toFixed(1)} ${(y + dy / 2 + dx * n * k).toFixed(1)}`;
  return `M${x} ${y}Q${mid(1)} ${x + dx} ${y + dy}Q${mid(-1)} ${x} ${y}Z`;
};

/** Heridas sobre un cuerpo de 100 de alto con los pies en el origen: las primeras al bajar del 60 % de vida; el resto, del 30 %. */
const CUTS = [
  [cut(-17, -57, 19, 14, 3.4), cut(-13, -61, 17, 12, 2.8), cut(6, -27, 9, 12, 3.4), cut(-20, -31, 8, 7, 2.8)],
  [cut(-4, -42, 17, -15, 3.6), cut(1, -39, 13, -11, 2.8), cut(5, -85, 7, 10, 2.8), cut(-16, -18, 11, 7, 3.4), cut(12, -60, 9, 9, 3.1), cut(-23, -46, 10, 10, 2.8)],
].map((l) => l.join(''));

/** Manchas de tierra y golpe alrededor de los cortes. */
const GRIME = ['M-24 -56Q-12 -70 4 -52Q8 -38 -8 -40Q-22 -40 -24 -56ZM2 -28Q12 -34 18 -18Q12 -6 3 -14Z', 'M-6 -44Q8 -64 20 -56Q22 -36 6 -30Q-6 -30 -6 -44ZM-20 -20Q-8 -26 0 -10Q-8 -2 -18 -8ZM2 -88Q12 -92 14 -78Q8 -70 3 -76Z'];

/** Cuánto se le nota el castigo a una figura: nada, tocada (`w1`) o malherida (`w2`). Los mismos cortes que la barra de vida. */
export const wound = (frac: number): '' | 'w1' | 'w2' => (frac > 0.6 ? '' : frac > 0.3 ? 'w1' : 'w2');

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

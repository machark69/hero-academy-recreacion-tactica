// Muñecos por partes (SVG). Cada unidad es una figura de cabeza grande con cuerpo, cabeza, ojos, boca y brazo con arma.
// Los estados (reposo, listo, ataca, recibe, KO, celebra) se resuelven en puppets.css a partir de las clases de cada parte.
//
// Lienzo: 100 × 116. Los pies pisan en y = 104. La figura mira a la derecha; para mirar a la izquierda se voltea el envoltorio.

export const INK = '#161c26';

export interface Look {
  skin: string;
  hair: string;
  /** Color principal (armadura, piel de criatura). */
  main: string;
  /** Tono claro (tela, vientre). */
  light: string;
  /** Acento de la facción. */
  accent: string;
  /** Sombra del color principal. */
  shade: string;
}

export const LOOKS: Record<string, Look> = {
  alba: { skin: '#ffd9b0', hair: '#a8622a', main: '#f6b93b', light: '#fff6e0', accent: '#c2366b', shade: '#c98a1c' },
  marea: { skin: '#9fe6d2', hair: '#1c6f8c', main: '#18a999', light: '#e9fff8', accent: '#ff9a5c', shade: '#0f6f73' },
  forja: { skin: '#f0b98a', hair: '#5a3a28', main: '#c9773f', light: '#ffe2b8', accent: '#ffb52e', shade: '#8a4a26' },
  espinas: { skin: '#cfe58f', hair: '#6a4a2a', main: '#5fae4a', light: '#f1ffd6', accent: '#a56cf0', shade: '#3a7a35' },
};

const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const S2 = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const LINE = (c = INK, w = 2.4) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/** Forma con contorno. */
const P = (d: string, fill: string, thin = false) => `<path d="${d}" fill="${fill}" ${thin ? S2 : S}/>`;
/** Forma sin contorno (brillos, manchas). */
const F = (d: string, fill: string, op = 1) => `<path d="${d}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const C = (cx: number, cy: number, r: number, fill: string, thin = true) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${thin ? S2 : S}/>`;
const E = (cx: number, cy: number, rx: number, ry: number, fill: string, thin = true) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${thin ? S2 : S}/>`;
const L = (d: string, c = INK, w = 2.4) => `<path d="${d}" ${LINE(c, w)}/>`;
const R = (x: number, y: number, w: number, h: number, rx: number, fill: string, thin = false) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${thin ? S2 : S}/>`;
/** Palo con contorno: mango, cañón, mástil. */
const ROD = (d: string, fill: string, w = 4) => L(d, INK, w + 3.4) + L(d, fill, w);
/** Bola de púas. */
function spiky(cx: number, cy: number, n: number, r1: number, r2: number, fill: string): string {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? r1 : r2;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  }
  return P(`${d}Z`, fill);
}
const STEEL = '#9fb0c0';
const IRON = '#5b6b7c';
const WOOD = '#b97a45';
const DARK = '#3a2a3d';
/** Par de botas. */
const boots = (fill: string, x1 = 40, x2 = 60, y = 100) => E(x1, y, 9, 5, fill) + E(x2, y, 9, 5, fill);

export interface Face {
  x?: number;
  y: number;
  /** Mitad de la distancia entre los ojos. */
  dx?: number;
  eye?: 'eye' | 'dot' | 'glow';
  /** Tamaño de los ojos (1 = normal). */
  k?: number;
  /** Color de las líneas (ojos cerrados, boca). */
  ink?: string;
  /** Color de los ojos que brillan. */
  glow?: string;
  /** Párpados caídos: gesto presumido o cansado. */
  lid?: boolean;
  brow?: 'angry' | 'soft';
  /** Altura de la boca. */
  my?: number;
  /** Centro de la boca, si no coincide con el de los ojos. */
  mx?: number;
  mouth?: 'smile' | 'smirk' | 'flat' | 'grump' | 'fang' | 'none';
  /** Mitad del ancho de la boca. */
  mw?: number;
  blush?: string;
}

/** Cara con todas sus expresiones: la hoja de estilos enseña la que toca. */
export function face(f: Face, lod = 0): string {
  const cx = f.x ?? 50;
  const x = cx;
  const { y } = f;
  const dx = f.dx ?? 8;
  const k = f.k ?? 1;
  const ink = f.ink ?? INK;
  const kind = f.eye ?? 'eye';
  const xs = [x - dx, x + dx];
  let open = '';
  if (kind === 'eye') {
    open =
      xs.map((ex) => `<ellipse cx="${ex}" cy="${y}" rx="${4.6 * k}" ry="${5.2 * k}" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`).join('') +
      `<g class="p-pp">${xs.map((ex) => `<circle cx="${ex + 0.8}" cy="${y + 0.4}" r="${2.7 * k}" fill="${INK}"/><circle cx="${ex + 1.8}" cy="${y - 0.9}" r="${0.95 * k}" fill="#fff"/>`).join('')}</g>` +
      (f.lid ? xs.map((ex) => `<path d="M${ex - 5 * k} ${y - 1.2} h${10 * k}" ${LINE(INK, 2.2)}/>`).join('') : '');
  } else if (kind === 'dot') {
    open = `<g class="p-pp">${xs.map((ex) => `<ellipse cx="${ex}" cy="${y}" rx="${3.1 * k}" ry="${4.1 * k}" fill="${ink}"/><circle cx="${ex + 1}" cy="${y - 1.4}" r="${1.15 * k}" fill="#fff"/>`).join('')}</g>`;
  } else {
    const g = f.glow ?? '#ffe27a';
    open = `<g class="p-pp">${xs.map((ex) => `<ellipse cx="${ex}" cy="${y}" rx="${4.4 * k}" ry="${3.6 * k}" fill="${g}"/><ellipse cx="${ex + 0.8}" cy="${y - 0.6}" rx="${1.9 * k}" ry="${1.5 * k}" fill="#fff" opacity="0.85"/>`).join('')}</g>`;
  }
  const lc = kind === 'glow' ? (f.glow ?? '#ffe27a') : ink;
  const joy = xs.map((ex) => `<path d="M${ex - 4 * k} ${y + 1.5} q${4 * k} ${-6 * k} ${8 * k} 0" ${LINE(lc, 2.6)}/>`).join('');
  const hurt = `<path d="M${xs[0] - 3.5 * k} ${y - 3 * k} l${6 * k} ${3 * k} l${-6 * k} ${3 * k} M${xs[1] + 3.5 * k} ${y - 3 * k} l${-6 * k} ${3 * k} l${6 * k} ${3 * k}" ${LINE(lc, 2.6)}/>`;
  const ko = xs.map((ex) => `<path d="M${ex - 3.2 * k} ${y - 3.2 * k} l${6.4 * k} ${6.4 * k} M${ex + 3.2 * k} ${y - 3.2 * k} l${-6.4 * k} ${6.4 * k}" ${LINE(lc, 2.6)}/>`).join('');
  let brows = '';
  if (f.brow === 'angry') brows = `<path d="M${xs[0] - 5} ${y - 9} l8 3 M${xs[1] + 5} ${y - 9} l-8 3" ${LINE(ink, 2.6)}/>`;
  if (f.brow === 'soft' && lod) brows = `<path d="M${xs[0] - 4} ${y - 8.5} q4 -2 7 0 M${xs[1] - 3} ${y - 8.5} q3 -2 7 0" ${LINE(ink, 1.8)}/>`;
  let mouth = '';
  const m = f.mouth ?? 'smile';
  if (m !== 'none') {
    const my = f.my ?? y + 11;
    const w = f.mw ?? 4.5;
    const x = f.mx ?? cx;
    const idle =
      m === 'smile' ? `<path d="M${x - w} ${my - 1} q${w} ${w * 1.1} ${w * 2} 0" ${LINE(ink, 2.4)}/>`
      : m === 'smirk' ? `<path d="M${x - w} ${my} q${w * 1.2} ${w * 0.9} ${w * 2} ${-w * 0.5}" ${LINE(ink, 2.4)}/>`
      : m === 'flat' ? `<path d="M${x - w} ${my} h${w * 2}" ${LINE(ink, 2.4)}/>`
      : m === 'grump' ? `<path d="M${x - w} ${my + 1.5} q${w} ${-w * 0.9} ${w * 2} 0" ${LINE(ink, 2.4)}/>`
      : `<path d="M${x - w} ${my - 1} q${w} ${w * 1.1} ${w * 2} 0" ${LINE(ink, 2.4)}/><path d="M${x + w * 0.3} ${my + 1} l1.6 3.4 l1.6 -3.8" fill="#fff" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>`;
    mouth =
      `<g class="p-mouth"><g class="m-idle">${idle}</g>` +
      `<g class="m-open"><ellipse cx="${x}" cy="${my + 0.5}" rx="${w * 0.95}" ry="${w * 0.85}" fill="#5a1f3a" stroke="${ink}" stroke-width="2"/><ellipse cx="${x}" cy="${my + 2.4}" rx="${w * 0.5}" ry="${w * 0.35}" fill="#ff7d9a"/></g>` +
      `<g class="m-ouch"><path d="M${x - w} ${my + 0.5} q${w * 0.5} ${-w * 0.7} ${w} 0 t${w} 0" ${LINE(ink, 2.4)}/></g></g>`;
  }
  const blush = f.blush && lod ? xs.map((ex, i) => `<ellipse cx="${ex + (i ? 4 : -4)}" cy="${y + 7}" rx="3.6" ry="2.2" fill="${f.blush}" opacity="0.55"/>`).join('') : '';
  return (
    `<g class="p-face">${blush}<g class="p-eyes" style="transform-origin:${x}px ${y}px"><g class="e-open">${open}</g><g class="e-joy">${joy}</g><g class="e-hurt">${hurt}</g><g class="e-ko">${ko}</g></g>${brows}${mouth}</g>`
  );
}

/** Parte que hace el gesto propio de la figura en reposo (la anima el reloj de vida). */
const G = (inner: string, ox: number, oy: number, cls = '') => `<g class="p-ge ${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;

export interface Parts {
  /** Lo que queda detrás del cuerpo (capa, cola, mástil). */
  back?: string;
  body: string;
  head: string;
  face: Face;
  /** Lo que va por delante de la cara (ala del sombrero, bigote). */
  hat?: string;
  /** Brazo con el arma. Gira en torno a `pivot`. */
  arm?: string;
  pivot?: [number, number];
  /** El brazo se dibuja detrás del cuerpo. */
  armBehind?: boolean;
  /** Cuello: eje de giro de la cabeza. */
  neck?: [number, number];
  /** Recorte para el retrato (x, y, lado). */
  bust?: [number, number, number];
}

export interface Gesture {
  /** rot: gira · bob: sube y baja · pulse: late · puff: sube y se desvanece (burbujas, vapor, notas). */
  kind: 'rot' | 'bob' | 'pulse' | 'puff';
  amount: number;
  ms: number;
  /** Qué parte lo hace: por defecto la marcada en el dibujo o, si no hay, el brazo. */
  part?: 'head';
}

interface Puppet {
  draw: (p: Look, lod: number) => Parts;
  gesture: Gesture;
  /** Tamaño relativo: las élites son las más grandes. */
  size?: number;
  /** Figura ancha o a cuatro patas: al caer se aplasta en vez de tumbarse. */
  flat?: boolean;
}

const PUPPETS: Record<string, Puppet> = {
  // ───────────── Orden del Alba ─────────────
  alba_guardian: {
    size: 1.04,
    gesture: { kind: 'rot', amount: -7, ms: 520 },
    draw: (p, lod) => ({
      body: boots('#7a4a22') + P('M30 72 Q30 62 50 62 Q70 62 70 72 L72 95 Q50 101 28 95 Z', p.main) + (lod ? F('M33 72 Q34 65 46 64 L44 94 Q36 93 31 92 Z', '#fff', 0.3) : ''),
      head:
        G(P('M50 24 Q44 6 60 5 Q74 7 71 22 Q63 13 57 24 Z', p.accent), 52, 24, 'g2') +
        P('M30 42 Q30 22 50 22 Q70 22 70 42 L70 57 Q50 65 30 57 Z', p.main) +
        (lod ? F('M34 40 Q34 27 46 25 L44 56 Q38 55 34 53 Z', '#fff', 0.35) : '') +
        `<rect x="35.5" y="38" width="29" height="12" rx="5" fill="${INK}"/>` +
        L('M50 30 V38', INK, 2.2),
      face: { y: 44, dx: 7, eye: 'glow', glow: '#fff3c4', k: 0.72, ink: '#fff3c4', mouth: 'none' },
      hat: P('M50 58 Q42 53 33 59 Q41 69 50 62 Q59 69 67 59 Q58 53 50 58 Z', '#fff1d0', true),
      arm:
        P('M55 53 Q72 46 89 53 L89 82 Q85 97 72 102 Q59 97 55 82 Z', p.light) +
        P('M61 59 Q72 55 83 59 L83 80 Q80 90 72 94 Q64 90 61 80 Z', p.accent, true) +
        C(72, 74, 6.5, p.main),
      pivot: [58, 76],
      bust: [16, 2, 74],
    }),
  },
  alba_ballestera: {
    gesture: { kind: 'rot', amount: -9, ms: 700 },
    draw: (p, lod) => ({
      back: P('M33 62 Q26 90 33 100 L67 100 Q73 90 67 62 Z', '#8f2450'),
      body: boots('#5a3a22', 42, 58) + P('M38 70 Q50 63 62 70 L64 95 Q50 100 36 95 Z', p.light) + L('M37 84 Q50 88 63 84', '#8a5730', 3.2),
      head:
        L('M33 52 Q27 64 32 76', p.hair, 6) + C(32, 77, 3.2, p.main) +
        C(50, 47, 17, p.skin, false) +
        P('M31 53 Q24 28 42 19 Q33 13 27 4 Q46 5 57 16 Q76 23 70 53 Q66 37 50 36 Q35 37 31 53 Z', p.accent) +
        (lod ? F('M35 44 Q32 28 45 22 Q38 30 38 40 Z', '#fff', 0.3) : ''),
      face: { y: 48, dx: 7.5, eye: 'eye', k: 0.92, brow: 'angry', mouth: 'smirk', my: 58, mw: 4, blush: '#ff9d8a' },
      arm:
        L('M46 79 L84 75', '#8a5730', 6.5) + L('M46 79 L84 75', '#b97a45', 3.5) +
        L('M79 58 Q93 75 79 92', INK, 7) + L('M79 58 Q93 75 79 92', p.main, 3.6) +
        L('M79 59 L79 91', '#fff', 1.3) +
        P('M84 71 L94 75 L84 79 Z', '#e8eef5', true) +
        C(55, 78, 4.2, p.skin),
      pivot: [50, 78],
      bust: [12, 0, 74],
    }),
  },
  alba_clariga: {
    gesture: { kind: 'pulse', amount: 1.22, ms: 900 },
    draw: (p, lod) => ({
      body:
        P('M50 61 Q65 63 71 99 Q50 106 29 99 Q35 63 50 61 Z', '#ffffff') +
        P('M30.5 92 Q50 99 69.5 92 L71 99 Q50 106 29 99 Z', p.main, true) +
        C(50, 76, 4, p.main),
      head:
        P('M30 52 Q25 22 50 20 Q75 22 70 52 Q72 63 66 71 L62 56 Q62 36 50 35 Q38 36 38 56 L34 71 Q28 63 30 52 Z', '#ffffff') +
        C(50, 47, 15.5, p.skin, false) +
        P('M35 41 Q50 27 65 41 Q50 33 35 41 Z', p.hair, true) +
        L('M33.5 34 Q50 24 66.5 34', p.main, 4.2) +
        (lod ? L('M52 21 q5 -8 10 -2', p.hair, 2.4) : ''),
      face: { y: 49, dx: 7, eye: 'dot', k: 1, brow: 'soft', mouth: 'smile', my: 58, mw: 4, blush: '#ff9d8a' },
      arm:
        L('M81 104 L81 36', INK, 7.5) + L('M81 103 L81 37', '#b97a45', 4) +
        G(
          L('M81 8 v5 M81 37 v5 M64 25 h5 M93 25 h5 M69 13 l3.5 3.5 M93 13 l-3.5 3.5 M69 37 l3.5 -3.5 M93 37 l-3.5 -3.5', p.main, 3.2) + C(81, 25, 9, p.main, false) + (lod ? `<circle cx="78" cy="22" r="3" fill="#fff" opacity="0.6"/>` : ''),
          81, 25, 'g1',
        ) +
        C(79, 74, 4.2, p.skin),
      pivot: [80, 80],
      bust: [14, 6, 74],
    }),
  },
  alba_heraldo: {
    gesture: { kind: 'rot', amount: -10, ms: 620 },
    draw: (p, lod) => ({
      body:
        boots('#5a3a22', 42, 58) +
        P('M36 70 Q50 62 64 70 L66 95 Q50 101 34 95 Z', p.accent) +
        P('M50 64 L57 67 L48 98 L40 97 Z', p.light, true) +
        E(35, 73, 6, 6.5, p.main) ,
      head:
        C(50, 47, 16, p.skin, false) +
        P('M35 44 Q36 34 50 33 Q64 34 65 44 Q50 39 35 44 Z', p.hair, true) +
        P('M27 40 Q27 19 51 19 Q75 19 73 39 Q50 30 27 40 Z', p.accent) +
        G(P('M60 24 Q54 3 28 6 Q43 11 47 27 Z', '#ffffff'), 58, 25, 'g2') +
        C(60, 25, 3.4, p.main) +
        (lod ? P('M50 60 q-3 6 0 9 q3 -3 0 -9 Z', p.hair, true) : ''),
      face: { y: 48, dx: 7, eye: 'eye', k: 0.88, lid: true, mouth: 'smirk', my: 57.5, mw: 3.6, blush: '#ff9d8a' },
      arm:
        ROD('M58 57 L80 32', p.main, 4.2) +
        P('M76 30 Q82 22 80 9 L99 27 Q88 27 82 36 Z', p.main) +
        `<ellipse cx="89.5" cy="18" rx="13" ry="4.4" transform="rotate(43 89.5 18)" fill="${p.shade}" ${S2}/>` +
        P('M62 52 L73 40 L77 55 L70 61 Z', p.light, true) + C(70, 51, 2.6, p.accent) +
        C(61, 61, 4.2, p.skin),
      pivot: [58, 60],
      bust: [14, 0, 76],
    }),
  },
  alba_paladina: {
    size: 1.1,
    gesture: { kind: 'rot', amount: 6, ms: 900 },
    draw: (p, lod) => ({
      back: P('M30 64 Q22 92 30 102 L70 102 Q78 92 70 64 Z', p.accent),
      body:
        boots('#7a4a22', 42, 58) +
        P('M36 68 Q50 61 64 68 L66 84 L70 97 Q50 103 30 97 L34 84 Z', p.light) +
        P('M36 68 Q50 61 64 68 L64 82 Q50 89 36 82 Z', p.main) +
        (lod ? F('M39 69 Q43 65 48 65 L46 85 Q41 84 39 82 Z', '#fff', 0.35) : '') +
        C(50, 76, 3.6, p.accent),
      head:
        P('M33 46 Q25 60 31 72 L39 58 Z', p.hair, true) +
        C(50, 47, 16, p.skin, false) +
        P('M35 37 Q21 31 16 15 Q25 20 30 22 Q28 14 31 9 Q40 20 40 33 Z', '#ffffff') +
        P('M65 37 Q79 31 84 15 Q75 20 70 22 Q72 14 69 9 Q60 20 60 33 Z', '#ffffff') +
        P('M31 47 Q30 24 50 23 Q70 24 69 47 L64.5 45 Q62 35 50 35 Q38 35 35.5 45 Z', p.main) +
        (lod ? F('M34 42 Q34 29 46 26 Q38 33 38 43 Z', '#fff', 0.4) : '') +
        P('M50 23 L46 33 L50 37 L54 33 Z', p.accent, true),
      face: { y: 49, dx: 7, eye: 'eye', k: 0.9, brow: 'soft', mouth: 'smile', my: 58.5, mw: 4, blush: '#ff9d8a' },
      arm:
        L('M82 104 L82 6', INK, 7) + L('M82 103 L82 7', '#b97a45', 3.6) +
        G(P('M82 7 Q66 3 52 9 Q60 15 52 24 Q68 20 82 26 Z', p.light) + C(69, 15.5, 4, p.main), 82, 16, 'g1') +
        C(82, 5, 3.2, p.main) +
        C(80, 76, 4.2, p.skin),
      pivot: [82, 84],
      bust: [12, 2, 76],
    }),
  },
  // ───────────── Marea Abisal ─────────────
  marea_coloso: {
    size: 1.06,
    flat: true,
    gesture: { kind: 'puff', amount: 14, ms: 1100 },
    draw: (p, lod) => ({
      body: E(36, 100, 10, 5, p.shade) + E(64, 100, 10, 5, p.shade),
      head:
        P('M30 44 Q21 34 24 19 Q30 24 31 31 Q32 20 39 15 Q41 26 39 38 Z', p.accent) +
        P('M70 44 Q79 34 76 19 Q70 24 69 31 Q68 20 61 15 Q59 26 61 38 Z', p.accent) +
        P('M19 92 Q10 58 28 44 Q50 31 72 44 Q90 58 81 92 Q50 104 19 92 Z', '#6bb7ad') +
        (lod ? F('M25 84 Q18 60 32 48 Q28 64 32 86 Z', '#fff', 0.3) : '') +
        F('M30 84 Q50 93 70 84 Q64 96 50 97 Q36 96 30 84 Z', p.light, 0.55) +
        (lod ? C(27, 72, 2.6, p.accent) + C(74, 86, 2.2, p.accent) : '') +
        G(C(68, 26, 3.2, '#fff') + C(76, 16, 2.2, '#fff') + C(62, 12, 1.8, '#fff'), 68, 20, 'p-puff'),
      face: { y: 64, dx: 11, eye: 'eye', k: 1.05, lid: true, mouth: 'smile', my: 77, mw: 5, blush: '#ff9d8a' },
      arm: E(84, 79, 10, 11.5, '#58a39a', false) + (lod ? L('M79 76 q5 -3 10 0', INK, 1.6) : ''),
      pivot: [78, 68],
      neck: [50, 98],
      bust: [12, 12, 78],
    }),
  },
  marea_arponera: {
    gesture: { kind: 'rot', amount: 11, ms: 700 },
    draw: (p, lod) => ({
      body: boots('#0f6f73', 42, 58) + P('M38 70 Q50 63 62 70 L64 95 Q50 100 36 95 Z', p.main) + L('M37 83 Q50 87 63 83', p.accent, 3.2),
      head:
        L('M36 33 Q22 28 17 40', p.hair, 7) +
        P('M19 39 L7 31 Q11 43 7 55 L21 46 Z', p.accent) +
        C(50, 47, 16, p.skin, false) +
        P('M33 46 Q31 27 50 26 Q69 27 67 46 Q58 35 50 38 Q41 35 33 46 Z', p.hair) +
        L('M33.5 39 Q50 30 66.5 39', p.accent, 4),
      face: { y: 49, dx: 7.5, eye: 'eye', k: 0.92, mouth: 'fang', my: 58, mw: 4.2, blush: '#ff8a7a' },
      arm:
        ROD('M27 103 L88 27', WOOD, 3.4) +
        P('M82 27 L98 9 L94 32 L89 27 L84 34 Z', '#e8eef5', true) +
        (lod ? L('M36 92 q-8 2 -6 9', '#fff', 1.6) : '') +
        C(57, 66, 4.2, p.skin),
      pivot: [56, 68],
      bust: [10, 2, 76],
    }),
  },
  marea_sirena: {
    gesture: { kind: 'puff', amount: 12, ms: 1100 },
    draw: (p, lod) => ({
      back: P('M30 46 Q24 70 30 88 Q38 76 40 60 L60 60 Q62 76 70 88 Q76 70 70 46 Z', p.accent),
      body:
        P('M28 98 Q14 84 6 89 Q12 96 9 108 Q22 107 30 99 Z', p.accent) +
        P('M39 73 Q50 69 61 73 Q69 95 52 103 Q38 108 26 101 L30 93 Q38 97 45 92 Q37 85 39 73 Z', p.main) +
        (lod ? L('M46 82 q4 3 8 0 M48 89 q4 3 8 0', p.shade, 1.8) : '') +
        P('M41 62 Q50 58 59 62 L61 75 Q50 79 39 75 Z', p.skin) +
        P('M41 66 Q45.5 71 50 66 Q54.5 71 59 66 L59 63 Q50 59 41 63 Z', p.accent, true),
      head:
        C(50, 46, 15.5, p.skin, false) +
        P('M31 50 Q26 22 50 21 Q74 22 69 50 Q66 36 55 33 Q46 40 35 42 Q33 46 31 50 Z', p.accent) +
        P('M60 31 l3 -5 l3 5 l5 1 l-4 4 l1 5 l-5 -3 l-5 3 l1 -5 l-4 -4 Z', '#fff', true),
      face: { y: 48, dx: 7, eye: 'eye', k: 0.9, lid: true, mouth: 'smile', my: 57, mw: 3.6, blush: '#ff8a7a' },
      arm:
        P('M72 60 Q80 46 91 52 Q94 62 84 68 Q76 70 72 60 Z', p.light) +
        (lod ? L('M77 60 q5 -6 10 -2', INK, 1.6) : '') +
        C(72, 65, 4.2, p.skin) +
        G(P('M84 30 v-12 l7 -2 v11', 'none', true) + C(81.5, 30, 3, INK) + C(88.5, 28, 3, INK), 86, 30, 'p-puff'),
      pivot: [62, 68],
      bust: [14, 6, 74],
    }),
  },
  marea_hechicera: {
    gesture: { kind: 'rot', amount: 14, ms: 900 },
    draw: (p, lod) => ({
      body:
        P('M50 60 Q66 62 72 100 Q50 106 28 100 Q34 62 50 60 Z', p.shade) +
        P('M29.5 93 Q50 100 70.5 93 L72 100 Q50 106 28 100 Z', p.accent, true),
      head:
        P('M27 55 Q21 22 50 17 Q79 22 73 55 Q71 65 62 67 L38 67 Q29 65 27 55 Z', p.main) +
        (lod ? F('M31 50 Q28 28 46 21 Q36 32 36 50 Z', '#fff', 0.28) : '') +
        `<ellipse cx="50" cy="49" rx="15.5" ry="14" fill="#123848" ${S2}/>` +
        G(L('M52 18 Q60 0 78 9 Q88 15 86 28', INK, 5.4) + L('M52 18 Q60 0 78 9 Q88 15 86 28', p.main, 2.4) + C(86, 35, 7.5, '#ffe27a', false) + `<circle cx="83.5" cy="32.5" r="2.6" fill="#fff" opacity="0.8"/>`, 52, 18, 'g1'),
      face: { y: 48, dx: 7, eye: 'glow', glow: '#ffe27a', k: 0.95, ink: '#ffe27a', mouth: 'smile', my: 57, mw: 3.2 },
      arm: P('M58 70 Q72 67 79 77 Q73 87 60 82 Z', p.main) + C(79, 78, 3.8, p.skin),
      pivot: [60, 75],
      bust: [14, 0, 80],
    }),
  },
  marea_leviatan: {
    size: 1.08,
    flat: true,
    gesture: { kind: 'rot', amount: -8, ms: 420, part: 'head' },
    draw: (p, lod) => ({
      back: P('M22 80 Q4 74 2 56 Q13 62 26 64 Z', p.shade),
      body: E(36, 100, 10, 5, p.shade) + E(64, 100, 10, 5, p.shade),
      head:
        P('M40 35 Q43 11 62 8 Q58 22 66 33 Z', p.accent) +
        P('M12 70 Q10 36 48 32 Q90 30 94 60 Q96 88 60 97 Q22 101 12 70 Z', p.main) +
        (lod ? F('M18 74 Q14 46 40 37 Q24 50 24 78 Z', '#fff', 0.28) : '') +
        F('M22 86 Q40 97 60 94 Q40 100 26 92 Z', p.light, 0.6) +
        P('M50 67 Q72 57 93 60 Q94 84 62 93 Q49 85 50 67 Z', '#5a1f3a', true) +
        P('M56 65.5 l4 8 l4.5 -10.5 Z M68 61.5 l4 8 l4.5 -10.5 Z M80 59.5 l4 8 l4.5 -9.5 Z', '#fff', true) +
        P('M58 89 l3 -8 l5 6 Z M71 85 l3 -8 l5 5 Z M83 79 l2 -7 l5 3 Z', '#fff', true),
      face: { x: 68, y: 46, dx: 9, eye: 'eye', k: 0.95, mouth: 'none' },
      arm: P('M34 70 Q22 84 34 92 Q44 84 43 72 Z', p.shade),
      pivot: [38, 72],
      neck: [36, 96],
      bust: [20, 6, 80],
    }),
  },

  // ───────────── Forja de Bronce ─────────────
  forja_automata: {
    size: 1.04,
    gesture: { kind: 'rot', amount: 90, ms: 700 },
    draw: (p, lod) => ({
      back: ROD('M32 80 L17 80', STEEL, 3) + G(E(12, 73, 5.2, 6.5, p.accent) + E(12, 87, 5.2, 6.5, p.accent), 12, 80, 'g1'),
      body:
        R(33, 95, 13, 9, 3, IRON) + R(54, 95, 13, 9, 3, IRON) +
        R(31, 64, 38, 32, 6, p.main) +
        (lod ? F('M34 67 h8 v26 h-8 Z', '#fff', 0.25) : '') +
        C(50, 80, 7, p.light) + L('M50 80 L54 76', INK, 2),
      head:
        ROD('M50 27 V13', STEEL, 2.2) + C(50, 11, 4.6, p.accent) +
        C(27, 44, 4.5, STEEL) + C(73, 44, 4.5, STEEL) +
        R(29, 26, 42, 35, 8, p.main) +
        (lod ? F('M33 30 h9 v27 h-9 Z', '#fff', 0.28) : '') +
        `<rect x="34.5" y="34" width="31" height="20" rx="7" fill="${DARK}" ${S2}/>`,
      face: { y: 42, dx: 7.5, eye: 'glow', glow: '#ffd76a', k: 0.85, ink: '#ffd76a', mouth: 'flat', my: 49.5, mw: 3 },
      arm: ROD('M62 74 L80 77', STEEL, 4.4) + R(75, 67, 19, 20, 6, p.shade) + (lod ? L('M81 72 v10 M87 72 v10', INK, 1.6) : ''),
      pivot: [62, 74],
      bust: [12, 2, 78],
    }),
  },
  forja_mosquetera: {
    gesture: { kind: 'puff', amount: 12, ms: 1000 },
    draw: (p, lod) => ({
      back: P('M34 64 Q28 88 34 98 L66 98 Q72 88 66 64 Z', p.shade),
      body:
        boots('#3a2a3d', 42, 58) +
        P('M37 70 Q50 63 63 70 L65 95 Q50 100 35 95 Z', p.main) +
        P('M50 65 L56 67 L46 97 L40 96 Z', p.light, true),
      head:
        P('M33 44 Q28 58 34 66 L40 54 Z', p.hair, true) +
        C(50, 48, 16, p.skin, false) +
        G(P('M61 24 Q72 0 93 7 Q84 12 82 22 Q76 31 64 29 Z', '#ffffff'), 62, 26, 'g2') +
        P('M34 37 Q33 15 50 15 Q67 15 66 37 Z', p.shade) +
        L('M34.5 33 Q50 30 65.5 33', p.accent, 3.6) +
        `<ellipse cx="50" cy="37" rx="31" ry="7" fill="${p.shade}" ${S}/>` +
        (lod ? F('M24 36 Q50 31 76 36 Q50 34 24 36 Z', '#fff', 0.35) : ''),
      face: { y: 50, dx: 7, eye: 'eye', k: 0.88, lid: true, mouth: 'smirk', my: 59, mw: 3.8, blush: '#ff9d8a' },
      arm:
        P('M33 79 L49 74 L52 85 L37 92 Z', '#8a5730') +
        ROD('M47 80 L97 65', IRON, 3.6) +
        C(61, 77, 4.2, p.skin) +
        G(C(97, 56, 4, '#fff') + C(91, 49, 3, '#fff') + C(99, 45, 2.4, '#fff'), 96, 56, 'p-puff'),
      pivot: [48, 80],
      bust: [10, 4, 76],
    }),
  },
  forja_mecanica: {
    gesture: { kind: 'rot', amount: 14, ms: 620 },
    draw: (p, lod) => ({
      body:
        boots('#5a3a22', 42, 58) +
        P('M37 70 Q50 63 63 70 L65 95 Q50 100 35 95 Z', p.light) +
        P('M41 74 h18 l4 21 Q50 100 37 95 Z', '#4f7fb0') +
        (lod ? R(46, 80, 8, 7, 2, '#3f6590', true) : ''),
      head:
        C(27, 42, 9, p.hair, false) + C(73, 42, 9, p.hair, false) +
        C(50, 47, 16, p.skin, false) +
        P('M33 45 Q33 27 50 27 Q67 27 67 45 Q58 36 50 39 Q42 36 33 45 Z', p.hair) +
        R(35, 27, 30, 11, 5.5, STEEL, true) + C(43, 32.5, 3.8, '#aee9ff') + C(57, 32.5, 3.8, '#aee9ff') +
        (lod ? F('M37 55 q3 -2 5 1 q-3 2 -5 -1 Z', DARK, 0.5) : ''),
      face: { y: 49, dx: 7.5, eye: 'dot', k: 1.05, mouth: 'smile', my: 58, mw: 5, blush: '#ff9d8a' },
      arm:
        ROD('M71 95 L82 40', STEEL, 5.4) +
        P('M73 33 Q66 17 79 10 L84 20 Q79 23 82 29 Q87 32 91 27 L99 33 Q92 46 79 42 Q74 39 73 33 Z', STEEL) +
        C(74, 78, 4.2, p.skin),
      pivot: [72, 84],
      bust: [10, 4, 78],
    }),
  },
  forja_morterista: {
    gesture: { kind: 'pulse', amount: 1.7, ms: 520 },
    draw: (p, lod) => ({
      back:
        L('M42 80 L25 27', INK, 20) + L('M42 80 L25 27', IRON, 16) +
        `<ellipse cx="24.5" cy="25" rx="10.5" ry="4.6" transform="rotate(-18 24.5 25)" fill="${DARK}" ${S}/>`,
      body:
        boots('#3a2a3d', 40, 60) +
        P('M30 72 Q50 64 70 72 L72 96 Q50 102 28 96 Z', p.main) +
        L('M29.5 86 Q50 91 70.5 86', p.shade, 3.6) + R(46, 83, 8, 8, 2, p.accent, true),
      head:
        C(50, 48, 16.5, p.skin, false) +
        P('M32 46 Q30 25 50 24 Q70 25 68 46 Q50 37 32 46 Z', STEEL) +
        (lod ? F('M35 41 Q35 30 46 27 Q39 34 39 41 Z', '#fff', 0.4) : '') +
        E(32, 51, 5, 7.5, p.accent) + E(68, 51, 5, 7.5, p.accent),
      face: { y: 49, dx: 7, eye: 'dot', k: 0.95, brow: 'angry', mouth: 'none' },
      hat: P('M35 55 Q35 76 50 80 Q65 76 65 55 Q58 62 50 59 Q42 62 35 55 Z', '#f2ead8') + (lod ? L('M44 66 v6 M50 67 v8 M56 66 v6', '#cfc4ac', 1.6) : ''),
      arm:
        C(81, 76, 10.5, DARK, false) +
        `<circle cx="77.5" cy="72" r="3" fill="#fff" opacity="0.45"/>` +
        L('M85 66 Q88 58 93 59', WOOD, 2.6) +
        G(P('M93 52 l1.8 4.2 l4.4 0.6 l-3.3 3 l1 4.4 l-3.9 -2.3 l-3.9 2.3 l1 -4.4 l-3.3 -3 l4.4 -0.6 Z', '#ffd23f', true), 93, 58, 'g1') +
        C(71, 79, 4.2, p.skin),
      pivot: [66, 76],
      bust: [8, 6, 78],
    }),
  },
  forja_coloso: {
    size: 1.1,
    flat: true,
    gesture: { kind: 'puff', amount: 14, ms: 1100 },
    draw: (p, lod) => ({
      back: R(1, 80, 20, 23, 7, p.shade),
      body: R(30, 94, 15, 10, 3, IRON) + R(55, 94, 15, 10, 3, IRON),
      head:
        R(23, 9, 14, 30, 3, p.shade) + R(20, 6, 20, 8, 3, STEEL) +
        G(C(30, -2, 5, '#fff') + C(23, -10, 3.6, '#fff') + C(33, -13, 2.8, '#fff'), 30, 0, 'p-puff') +
        P('M17 60 Q17 27 50 27 Q83 27 83 60 L83 80 Q83 96 50 96 Q17 96 17 80 Z', p.main) +
        (lod ? F('M22 78 Q20 44 38 32 Q28 48 28 82 Z', '#fff', 0.28) + C(24, 62, 1.8, DARK, false) + C(76, 62, 1.8, DARK, false) + C(26, 84, 1.8, DARK, false) + C(74, 84, 1.8, DARK, false) : '') +
        R(36, 67, 28, 18, 8, DARK, true) +
        F('M41 81 q3 -10 6 -3 q3 -9 6 0 q3 -6 5 3 Z', '#ffb52e') +
        `<rect x="33" y="38" width="34" height="17" rx="8" fill="${DARK}" ${S2}/>`,
      face: { y: 46.5, dx: 8, eye: 'glow', glow: '#ffd76a', k: 0.9, ink: '#ffd76a', mouth: 'none' },
      arm: ROD('M79 56 L88 80', STEEL, 6) + R(78, 79, 21, 24, 7, p.shade) + (lod ? L('M84 86 v10 M91 86 v10', INK, 1.6) : ''),
      pivot: [79, 56],
      neck: [50, 98],
      bust: [10, 8, 80],
    }),
  },

  // ───────────── Círculo de Espinas ─────────────
  espinas_bestia: {
    size: 1.04,
    flat: true,
    gesture: { kind: 'rot', amount: 24, ms: 520 },
    draw: (p, lod) => ({
      body: E(38, 101, 9, 5, '#5a3a22') + E(62, 101, 9, 5, '#5a3a22'),
      head:
        spiky(50, 64, 15, 29, 38, p.shade) +
        C(50, 65, 25, p.main, false) +
        (lod ? F('M29 66 Q28 50 42 43 Q34 54 34 70 Z', '#fff', 0.28) : '') +
        `<ellipse cx="50" cy="69" rx="17" ry="14.5" fill="#bfe58a"/>` +
        G(
          C(50, 17, 5.4, p.accent) + C(41.5, 23, 5.4, p.accent) + C(58.5, 23, 5.4, p.accent) + C(45, 32, 5.4, p.accent) + C(55, 32, 5.4, p.accent) + C(50, 25, 4.4, '#ffd23f'),
          50, 34, 'g1',
        ),
      face: { y: 65, dx: 8.5, eye: 'eye', k: 0.95, brow: 'angry', mouth: 'grump', my: 77, mw: 4.5, blush: '#ff8fb0' },
      arm: E(84, 80, 8, 7, p.shade, false) + P('M88 76 l7 -3 l-3 6 Z M89 82 l7 2 l-6 3 Z', '#fff5e0', true),
      pivot: [76, 78],
      neck: [50, 100],
      bust: [10, 10, 80],
    }),
  },
  espinas_cazadora: {
    gesture: { kind: 'rot', amount: -20, ms: 420 },
    draw: (p, lod) => ({
      back: P('M38 90 Q14 96 9 74 Q7 60 20 54 Q18 68 30 73 Q39 78 41 86 Z', '#e07b2e') + F('M12 66 Q11 58 19 56 Q17 63 20 68 Z', '#fff5e0'),
      body: boots('#5a3a22', 42, 58) + P('M38 70 Q50 63 62 70 L64 95 Q50 100 36 95 Z', p.main) + L('M37 83 Q50 87 63 83', '#8a5730', 3.2),
      head:
        P('M35 35 L27 9 L47 26 Z', '#e07b2e') + (lod ? F('M35 30 L31 17 L41 26 Z', '#fff5e0') : '') +
        G(P('M65 35 L73 9 L53 26 Z', '#e07b2e') + (lod ? F('M65 30 L69 17 L59 26 Z', '#fff5e0') : ''), 60, 32, 'g1') +
        C(50, 47, 16, '#e07b2e', false) +
        F('M36 52 Q50 44 64 52 Q62 61 50 62.5 Q38 61 36 52 Z', '#fff5e0') +
        P('M33 44 Q34 27 50 26 Q66 27 67 44 Q50 33 33 44 Z', p.main) +
        `<ellipse cx="50" cy="53.5" rx="2.4" ry="1.8" fill="${INK}"/>`,
      face: { y: 46, dx: 7.5, eye: 'dot', k: 0.95, brow: 'angry', mouth: 'smirk', my: 58, mw: 3.4 },
      arm:
        L('M72 17 Q95 60 72 103', INK, 6.6) + L('M72 17 Q95 60 72 103', '#8a5730', 3.2) +
        L('M72 18 L72 102', '#fff', 1.3) +
        ROD('M56 61 L90 61', '#e8d8b0', 1.8) + P('M89 56 L99 61 L89 66 Z', '#e8eef5', true) +
        C(73, 61, 4.2, '#e07b2e'),
      pivot: [72, 62],
      bust: [12, 0, 76],
    }),
  },
  espinas_druida: {
    gesture: { kind: 'pulse', amount: 1.5, ms: 900 },
    draw: (p, lod) => ({
      body: P('M50 60 Q66 62 72 100 Q50 106 28 100 Q34 62 50 60 Z', p.main) + P('M29.5 93 Q50 100 70.5 93 L72 100 Q50 106 28 100 Z', p.shade, true),
      head:
        ROD('M39 33 Q30 24 28 8 M32 21 Q24 19 19 10', '#8a5730', 3.2) +
        ROD('M61 33 Q70 24 72 8 M68 21 Q76 19 81 10', '#8a5730', 3.2) +
        E(28, 7, 4.2, 3, p.main) + E(18, 9, 4.2, 3, p.main) + E(72, 7, 4.2, 3, p.main) + E(82, 9, 4.2, 3, p.main) +
        C(50, 46, 16, p.skin, false) +
        P('M33 44 Q33 28 50 28 Q67 28 67 44 Q58 36 50 37 Q42 36 33 44 Z', '#f2ead8'),
      face: { y: 47, dx: 7.5, eye: 'dot', k: 0.85, mouth: 'none' },
      hat:
        P('M34 52 Q30 82 44 101 Q50 105 56 101 Q70 82 66 52 Q58 60 50 57 Q42 60 34 52 Z', '#f2ead8') +
        (lod ? L('M44 70 q-1 12 3 22 M56 70 q1 12 -3 22', '#cfc4ac', 1.6) : '') +
        L('M39 40.5 q4 -3 8 0 M53 40.5 q4 -3 8 0', '#f2ead8', 3.4),
      arm:
        L('M81 104 L81 32 Q81 14 92 17 Q99 21 93 29', INK, 7) + L('M81 104 L81 32 Q81 14 92 17 Q99 21 93 29', '#8a5730', 3.4) +
        G(C(92, 26, 3.6, p.accent) + C(86.5, 30, 3.6, p.accent) + C(97.5, 30, 3.6, p.accent) + C(92, 34, 3.6, p.accent) + C(92, 30, 2.6, '#ffd23f'), 92, 30, 'g1') +
        C(80, 76, 4.2, p.skin),
      pivot: [81, 86],
      bust: [10, 0, 80],
    }),
  },
  espinas_micomante: {
    size: 0.96,
    flat: true,
    gesture: { kind: 'bob', amount: -5, ms: 620 },
    draw: (p, lod) => ({
      body: boots('#8a5730', 43, 57) + P('M40 72 Q50 67 60 72 L63 96 Q50 101 37 96 Z', '#fff5e0'),
      head: E(50, 60, 14.5, 13.5, '#fff5e0', false),
      face: { y: 61, dx: 6.5, eye: 'dot', k: 0.95, mouth: 'smile', my: 68.5, mw: 2.8, blush: '#ff8fb0' },
      hat: G(
        P('M6 51 Q8 13 50 11 Q92 13 94 51 Q72 59 50 56 Q28 59 6 51 Z', p.accent) +
          (lod ? F('M12 46 Q14 22 36 16 Q22 28 20 48 Z', '#fff', 0.3) : '') +
          C(29, 31, 6.5, '#fff') + C(58, 24, 5.4, '#fff') + C(76, 38, 4.8, '#fff') + C(46, 43, 3.2, '#fff'),
        50, 56, 'g1',
      ),
      arm:
        ROD('M61 82 L76 71', '#8a5730', 2.4) + C(79, 68, 5, p.main) +
        G(C(86, 58, 2.6, p.main) + C(79, 52, 2, p.main) + C(90, 49, 1.8, p.main), 84, 56, 'p-puff') +
        C(62, 82, 3.6, '#fff5e0'),
      pivot: [61, 82],
      neck: [50, 72],
      bust: [6, 8, 88],
    }),
  },
  espinas_fiera: {
    size: 1.1,
    flat: true,
    gesture: { kind: 'rot', amount: 22, ms: 380 },
    draw: (p, lod) => ({
      back:
        G(P('M22 72 Q3 66 6 43 Q17 50 27 62 Z', p.shade), 23, 70, 'g1') +
        R(20, 82, 10, 21, 4.5, '#2f6a2f') + R(60, 82, 10, 21, 4.5, '#2f6a2f'),
      body:
        P('M15 74 Q15 56 38 56 L64 58 Q78 62 77 78 Q75 91 60 91 L28 91 Q15 89 15 74 Z', p.shade) +
        F('M26 87 Q44 93 62 87 Q60 90 28 90 Z', p.light, 0.5) +
        R(31, 83, 10, 21, 4.5, p.shade),
      head:
        P('M52 44 L44 37 L52 36 L47 27 L56 30 L56 20 L63 28 L60 60 L52 66 L48 58 L54 54 L45 50 Z', p.main) +
        P('M60 33 L57 12 L70 26 Z', p.shade) + P('M73 30 L79 11 L86 31 Z', p.shade) +
        P('M57 44 Q57 28 70 28 L80 30 Q94 36 98 49 Q99 56 90 57 L74 61 Q58 60 57 44 Z', p.shade) +
        (lod ? F('M61 44 Q61 33 70 31 Q65 38 65 46 Z', '#fff', 0.25) : '') +
        `<ellipse cx="96" cy="48.5" rx="2.8" ry="2.2" fill="${INK}"/>`,
      face: { x: 75, y: 42, dx: 6, eye: 'eye', k: 0.78, brow: 'angry', mouth: 'fang', mx: 85, my: 54, mw: 4.2 },
      arm: R(69, 82, 10, 22, 4.5, p.shade) + (lod ? L('M72 100 v3 M76 100 v3', INK, 1.4) : ''),
      pivot: [74, 84],
      neck: [66, 62],
      bust: [42, 6, 60],
    }),
  },
};

/** Maniquí para las unidades que aún no tienen figura propia. */
const dummy = (p: Look): Parts => ({
  body: boots(p.shade) + P('M34 70 Q50 62 66 70 L68 96 Q50 102 32 96 Z', p.main),
  head: C(50, 46, 18, p.skin, false) + P('M32 44 Q32 26 50 26 Q68 26 68 44 Q50 36 32 44 Z', p.hair),
  face: { y: 48, dx: 8, eye: 'dot' },
});

export const gestureOf = (id: string): Gesture => PUPPETS[id]?.gesture ?? { kind: 'bob', amount: -3, ms: 600 };

/** Contenido del busto, ya encajado en un lienzo de 100 × 100 (para los retratos con marco). */
export function puppetInner(id: string, faction: string, flip = false): string {
  const full = puppetSVG(id, faction, { lod: 1, bust: true });
  const b = (PUPPETS[id] ? PUPPETS[id].draw(LOOKS[faction], 1).bust : undefined) ?? [14, 2, 74];
  const k = 100 / b[2];
  const inner = full.slice(full.indexOf('>') + 1, full.lastIndexOf('</svg>'));
  const mirror = flip ? 'translate(100 0) scale(-1 1) ' : '';
  return `<g class="pup" transform="${mirror}translate(0 6) scale(${k.toFixed(3)}) translate(${-b[0]} ${-b[1]})">${inner}</g>`;
}

/**
 * Figura completa de una unidad.
 * `lod` 0 = ficha de tablero (formas planas) · 1 = retrato (brillos, rubor y detalle).
 * `bust` recorta la cabeza y los hombros.
 */
export function puppetSVG(id: string, faction: string, o: { lod?: 0 | 1; bust?: boolean; cls?: string } = {}): string {
  const lod = o.lod ?? 0;
  const p = LOOKS[faction];
  const parts = PUPPETS[id] ? PUPPETS[id].draw(p, lod) : dummy(p);
  const [nx, ny] = parts.neck ?? [50, 62];
  const [ax, ay] = parts.pivot ?? [50, 76];
  const arm = parts.arm ? `<g class="p-arm" style="transform-origin:${ax}px ${ay}px">${parts.arm}</g>` : '';
  const b = parts.bust ?? [14, 2, 74];
  const vb = o.bust ? `${b[0]} ${b[1]} ${b[2]} ${b[2]}` : '0 0 100 116';
  const k = o.bust ? 1 : (PUPPETS[id]?.size ?? 1);
  const cls = `pup${PUPPETS[id]?.flat ? ' flat' : ''}${o.cls ? ` ${o.cls}` : ''}`;
  return (
    `<svg viewBox="${vb}" class="${cls}" data-pup="${id}" aria-hidden="true"><g transform="translate(50 104) scale(${k}) translate(-50 -104)"><g class="p-fig">` +
    (parts.back ?? '') +
    (parts.armBehind ? arm : '') +
    `<g class="p-body">${parts.body}</g>` +
    `<g class="p-head" style="transform-origin:${nx}px ${ny}px">${parts.head}${face(parts.face, lod)}${parts.hat ?? ''}</g>` +
    (parts.armBehind ? '' : arm) +
    `</g></g></svg>`
  );
}

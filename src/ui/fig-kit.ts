// Kit de dibujo de las figuras (SVG por código): materiales, trazos, cara y montaje en sus dos proporciones.
//
// Una figura es un objeto `Fig`: funciones que devuelven SVG hecho con P, F, L, C y ROD.
//   · Lienzo 100 × 116, suelo en y = 104, mirando a la derecha (la hoja de estilos la voltea).
//   · Esbelta (menú, hoja, álbum, retrato): cabeza de y 13 a 45 centrada en x 50, hombros 52, cintura 78.
//   · Compacta (casilla): adulto recio, no muñeco. Barbilla 52, hombros 57 (x de 20 a 80 con hombreras), torso de x 33 a 67,
//     cintura 75, faldón hasta 84 y piernas a la vista hasta 104 (x 36–48 y 52–64, con hueco entre ellas); cabeza ×1,10–1,12.
//     `body` y `back` se dibujan aparte; `head`, `hat`, `face` y `arm`
//     se dibujan una sola vez, en medidas de la esbelta, y `chibi` dice dónde caen su cuello y su pivote y cuánto crecen.
//   · El brazo del arma lleva todo lo que gira con ella (hombro, manos, arma); `pivot` es ese hombro.
//   · Criaturas y máquinas: igual, con `neck` donde gire su cabeza y `flat` si al caer se aplastan en vez de tumbarse.
//   · Lo que solo se aprecia en grande (remaches, costuras) va en `fine(...)`: en la compacta no sale.
//   · Armas y astas van en `gear(...)`: el retrato las quita para que el marco no enseñe trozos cortados.
export const LINE = '#161c26';
/** Material: [brillo, base, sombra]. Si brillo y base coinciden, la pieza es mate. */
export type Mat = readonly [light: string, base: string, shade: string];
const mat = (base: string, shade: string, light = base): Mat => [light, base, shade];
export const M = {
  steel: mat('#c3ccd7', '#8793a3', '#f4f7fa'),
  iron: mat('#5d6877', '#39424f', '#9aa7b7'),
  gold: mat('#e0a336', '#a56d14', '#ffe5a3'),
  brass: mat('#c4933f', '#83591b', '#f0d28c'),
  white: mat('#f0f2f4', '#b9c3cf'),
  crimson: mat('#98284a', '#641832'),
  plum: mat('#5d3c69', '#3c2446'),
  dark: mat('#434a59', '#2a303c'),
  leather: mat('#6b4c2c', '#432e1a'),
  bone: mat('#e6d8b6', '#b39d70'),
  skin: mat('#dba678', '#ab7450'),
} satisfies Record<string, Mat>;

// Estado del SVG que se está dibujando: ancho de línea, proporción y degradados usados.
let W = 1.4;
let slim = true;
let bust = false;
let used = new Map<Mat, string>();
let uid = 0;
const fill = (m: Mat | string): string => {
  if (typeof m === 'string') return m;
  if (!used.has(m)) used.set(m, `m${++uid}`);
  return `url(#${used.get(m)})`;
};
const n = (v: number) => +v.toFixed(2);
const pen = (c: string, w: number) => `stroke="${c}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"/>`;
/** Pieza con línea y volumen. */
export const P = (d: string, m: Mat | string) => `<path d="${d}" fill="${fill(m)}" ${pen(LINE, W)}`;
/** Mancha sin línea. */
export const F = (d: string, c: string, op = 1) => `<path d="${d}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
/** Humo o esporas: bolas redondas sin línea, [x, y, radio], que funden en una sola mancha translúcida. */
export const PUFF = (balls: [number, number, number][], c: string) => F(balls.map(([x, y, r]) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join(''), c, 0.8);
/** Línea suelta (costuras, pliegues). */
export const L = (d: string, c = LINE, w = W) => `<path d="${d}" fill="none" ${pen(c, w)}`;
export const C = (x: number, y: number, r: number, m: Mat | string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill(m)}" ${pen(LINE, W)}`;
/** Vara con canto oscuro (astas, cañones), con su filo de luz opcional. */
export const ROD = (d: string, c: string, w: number, hi?: string) => L(d, LINE, w + W * 2) + L(d, c, w) + (hi ? L(d, hi, w * 0.35) : '');
/** Detalle que solo se dibuja en la esbelta (o su versión simple para la compacta). */
export const fine = (s: string, compact = '') => (slim ? s : compact);
/** Arma u objeto que el retrato no enseña. */
export const gear = (s: string) => (bust ? '' : s);
/** Puño cerrado sobre un mango vertical que pasa por `x`. */
export const FIST = (x: number, y: number, m: Mat) =>
  P(`M${x - 4.6} ${y - 3.6}L${x + 3} ${y - 4.4}L${x + 5} ${y - 2}V${y + 3}L${x + 2.6} ${y + 4.6}H${x - 3.6}L${x - 5} ${y + 2}Z`, m) + fine(L(`M${x} ${y - 1.4}H${x + 4.6}M${x} ${y + 1.6}H${x + 4.6}`, LINE, 1));
/** Rostro adulto en tres cuartos: mandíbula marcada, pómulo y nariz en sombra. Lo enmarcan yelmo, toca o gorra. */
export const visage = (m: Mat = M.skin, lip = '') => {
  const d = 'M41.5 21H60V33L56.5 41L51.5 45L46 41.5L42 34.5Z';
  return F(d, m[1]) + F('M52.4 30L55.2 36.6L51.4 37.2ZM60 25V33L56.5 41L51.5 45L51.8 42.6L55 39.5L56.6 33Z', m[2]) + (lip && F('M49 41L53.2 40.7L51.3 42.1Z', lip)) + L(d);
};
/** Parte que mueve el reloj de vida: `g1` hace el gesto de la figura, `g2` se mece, `p-puff` sube y se desvanece. */
export const G = (inner: string, x: number, y: number, cls: 'g1' | 'g2' | 'p-puff') => `<g class="p-ge ${cls}" style="transform-origin:${x}px ${y}px">${inner}</g>`;

export interface Face {
  y: number;
  x?: number;
  /** Mitad de la distancia entre los ojos. */
  dx?: number;
  /** Tamaño (1 = visera de yelmo). */
  k?: number;
  /** Color de la luz; sin él, son ojos humanos: rendija clara con el iris pegado al párpado, y ceja. */
  glow?: string;
  /** Altura de la boca, si se ve. */
  mouth?: number;
}

/** Cara con todos sus estados: la hoja de estilos enseña el que toca. */
function face({ y, x = 50, dx = 5, k = 1, glow, mouth: m }: Face): string {
  const both = (fn: (cx: number, s: 1 | -1) => string) => fn(x - dx, 1) + fn(x + dx, -1);
  // Ojo humano abierto y firme: blanco mínimo, iris oscuro que cuelga del párpado y ceja casi recta.
  const human = (h: number) =>
    F(both((cx, s) => `M${n(cx - s * 3.7 * k)} ${n(y - 1.9 * k)}L${n(cx + s * 3.3 * k)} ${n(y - 1 * k)}L${n(cx + s * 2 * k)} ${n(y + h * k)}H${n(cx - s * 2.4 * k)}Z`), '#f4f1ea') +
    F(both((cx) => `M${n(cx - 1.5 * k)} ${n(y - 1.6 * k)}h${n(3.2 * k)}l${n(-0.4 * k)} ${n((h + 1.5) * k)}h${n(-2.4 * k)}Z`), LINE) +
    L(both((cx, s) => `M${n(cx - s * 4 * k)} ${n(y - 2.1 * k)}L${n(cx + s * 3.5 * k)} ${n(y - 1 * k)}`), LINE, 1);
  const eye = (h: number, w = 3.4, op = 1) =>
    F(both((cx, s) => `M${n(cx - s * w * k)} ${n(y - h * k)}L${n(cx + s * w * k)} ${n(y + h * 0.35 * k)}L${n(cx + s * w * 0.7 * k)} ${n(y + h * 1.1 * k)}L${n(cx - s * w * 0.8 * k)} ${n(y + h * 0.7 * k)}Z`), glow ?? LINE, op);
  const brow = glow ? '' : L(both((cx, s) => `M${n(cx - s * 4.4 * k)} ${n(y - 4.7 * k)}L${n(cx + s * 3.4 * k)} ${n(y - 3.3 * k)}`), LINE, 1.5);
  const shut = L(both((cx) => `M${n(cx - 2.8 * k)} ${y}h${n(5.6 * k)}`), glow ? '#6b7686' : LINE, 1.3);
  const mouth = m
    ? `<g class="p-mouth"><g class="m-idle">${L(`M${x - 2.6} ${m}L${x + 2.8} ${m - 0.4}`, LINE, 1.2)}</g><g class="m-open">${F(`M${x - 2.6} ${m - 1.4}L${x + 2.8} ${m - 1.7}L${x + 1.9} ${m + 1.6}H${x - 1.7}Z`, '#3a1c22')}</g>` +
      `<g class="m-ouch">${L(`M${x - 2} ${m + 0.4}L${x + 2.2} ${m + 0.1}`, LINE, 1.8)}</g></g>`
    : '';
  return (
    `<g class="p-face">${brow}<g class="p-eyes" style="transform-origin:${x}px ${y}px"><g class="e-open"><g class="p-pp">${glow ? eye(2.7, 4.4, 0.3) + eye(1.7) : human(1.9)}</g></g>` +
    `<g class="e-joy">${glow ? eye(3.4, 4.8, 0.45) + eye(2.3, 3.8) : human(2.4)}</g><g class="e-hurt">${eye(0.8, 2.8, 0.75)}</g><g class="e-ko">${shut}</g></g>${mouth}</g>`
  );
}

export interface Gesture {
  /** rot: gira · bob: sube y baja · pulse: late · puff: sube y se desvanece (burbujas, vapor, esporas). */
  kind: 'rot' | 'bob' | 'pulse' | 'puff';
  amount: number;
  ms: number;
  /** Qué parte lo hace: por defecto la marcada en el dibujo o, si no hay, el brazo. */
  part?: 'head';
}

export interface Fig {
  /** Tamaño relativo: las élites son las más grandes. */
  size?: number;
  /** Figura ancha o a cuatro patas: al caer se aplasta en vez de tumbarse. */
  flat?: boolean;
  gesture: Gesture;
  /** Lo que queda detrás del cuerpo (capa, cola, asta). */
  back?: (slim: boolean) => string;
  body: (slim: boolean) => string;
  head: () => string;
  /** Lo que va por delante de la cara. */
  hat?: () => string;
  face: Face;
  arm?: () => string;
  armBehind?: boolean;
  /** Eje de giro de la cabeza (por defecto, 50 45) y del brazo (50 60). */
  neck?: [number, number];
  pivot?: [number, number];
  /** Giro del brazo al caer (65°): el arma no debe tapar la cara. */
  fall?: number;
  /** Giro de la cabeza al caer (−8°): para que cuelgue en las figuras `flat`. */
  nod?: number;
  /** Compacta: dónde caen el cuello y el pivote, y cuánto crecen la cabeza y el arma. */
  chibi: { head: [x: number, y: number, k: number]; arm?: [x: number, y: number, k: number] };
  /** Recorte del retrato, sobre la esbelta. */
  bust: [x: number, y: number, side: number];
}

/** Contenido del `<svg>` de una figura, con sus degradados. Cada llamada usa `id` nuevos: una copia oculta no deja sin color a otra. */
export function render(f: Fig, isSlim: boolean, isBust = false): string {
  used = new Map();
  slim = isSlim;
  bust = isBust;
  const base = slim ? 1.4 : 2;
  // Pieza compartida: en la compacta se recoloca y crece, y la línea se compensa para que mida lo mismo.
  const place = (cls: string, [ox, oy]: [number, number], to: [number, number, number] | undefined, draw: () => string, vars = ''): string => {
    const [x, y, k] = slim || !to ? [ox, oy, 1] : to;
    W = base / k;
    const g = `<g class="${cls}" style="transform-origin:${ox}px ${oy}px${vars}">${draw()}</g>`;
    W = base;
    return slim ? g : `<g transform="translate(${x} ${y}) scale(${k}) translate(${-ox} ${-oy})">${g}</g>`;
  };
  W = base;
  const arm = f.arm ? place('p-arm', f.pivot ?? [50, 60], f.chibi.arm, f.arm, f.fall ? `;--fall:${f.fall}deg` : '') : '';
  const head = place('p-head', f.neck ?? [50, 45], f.chibi.head, () => f.head() + face(f.face) + (f.hat?.() ?? ''), f.nod ? `;--nod:${f.nod}deg` : '');
  const inner = `${f.back?.(slim) ?? ''}${f.armBehind ? arm : ''}<g class="p-body">${f.body(slim)}</g>${head}${f.armBehind ? '' : arm}`;
  const stop = (o: number, c: string) => `<stop offset="${o}" stop-color="${c}"/>`;
  const defs = [...used].map(([[a, b, c], id]) => `<radialGradient id="${id}" cx=".2" cy=".15" r="1.05">${a === b ? '' : stop(0.2, a) + stop(0.22, b)}${stop(0.62, b)}${stop(0.64, c)}</radialGradient>`).join('');
  return `<defs>${defs}</defs><g transform="translate(50 104) scale(${f.size ?? 1}) translate(-50 -104)"><g class="p-fig">${inner}</g></g>`;
}

/** Calzas y botas altas. */
export const boots = (breeches: Mat, m: Mat) =>
  P(fine('M40 78L39.5 90H48.5L49 78ZM51 78L51.5 90H60.5L60 78Z', 'M37.5 77V91H47V77ZM53 77V91H62.5V77Z'), breeches) +
  P(fine('M40 85H48.5L48 97L49 100V104H35.5L36.5 100.5L40.5 97ZM51.5 85H60L59.5 97L63.5 100.5L64.5 104H51V100L52 97Z', 'M36.5 88H47.5L46.6 97.5L48 100V104H32.5L33.5 100.4L37.6 97.5ZM52.5 88H63.5L62.4 97.5L66.5 100.4L67.5 104H52V100L53.4 97.5Z'), m);

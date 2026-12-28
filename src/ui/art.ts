// Arte dibujado por código (SVG): marcos de retrato, peanas, cristales, objetos de casilla, iconos y logotipo.
import { isUnitTile, unitDef } from '../engine';
import type { Role, TileKind } from '../engine';
import { puppetInner, puppetSVG } from './puppets';

const INK = '#161c26';
/** Material: [brillo, base, sombra]. */
type Mat = readonly [light: string, base: string, shade: string];
const M = {
  steel: ['#f4f7fa', '#c3ccd7', '#8793a3'],
  iron: ['#9aa7b7', '#5d6877', '#39424f'],
  gold: ['#ffe5a3', '#e0a336', '#a56d14'],
  brass: ['#f0d28c', '#c4933f', '#83591b'],
  white: ['#f0f2f4', '#f0f2f4', '#b9c3cf'],
  crimson: ['#98284a', '#98284a', '#641832'],
  plum: ['#5d3c69', '#5d3c69', '#3c2446'],
  dark: ['#434a59', '#434a59', '#2a303c'],
  leather: ['#6b4c2c', '#6b4c2c', '#432e1a'],
  bone: ['#e6d8b6', '#e6d8b6', '#b39d70'],
} satisfies Record<string, Mat>;

/** Fondo del retrato de cada facción: muro y suelo. */
const BACKDROP: Record<string, readonly [string, string]> = {
  alba: ['#c2bca9', '#a29b85'],
  marea: ['#a9bfbf', '#839d9f'],
  forja: ['#bfb0a6', '#9c8a7e'],
  espinas: ['#b2bca6', '#8d9a80'],
  teatro: ['#c3a7b6', '#99798b'],
};

export const TEAM_COLORS = ['#2f8fe6', '#e5483f'] as const;
export const TEAM_DARK = ['#155a9c', '#96211c'] as const;
export const TEAM_NAMES = ['Azul', 'Rojo'] as const;
export const ROLE_NAMES: Record<Role, string> = { tank: 'Tanque', ranged: 'Tirador', healer: 'Sanador', mage: 'Mago', elite: 'Élite' };

const o2 = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

/** Pieza tallada: contorno y tres caras (luz, media y sombra). */
const facet = (body: string, light: string, dark: string, [l, m, d]: readonly string[]): string =>
  `<path d="${body}" fill="${m}"/>${light && `<path d="${light}" fill="${l}"/>`}${dark && `<path d="${dark}" fill="${d}"/>`}<path d="${body}" fill="none" ${o2}/>`;

// ───────────── Equipos: la forma del marco distingue al equipo, no solo el color ─────────────

/** Contorno del marco en un lienzo de 100 × 100: círculo (Azul), hexágono (Rojo) o tarjeta (sin equipo). */
const FRAME = [
  'M50 5 A45 45 0 1 1 49.9 5 Z',
  'M27 8 L73 8 L97 50 L73 92 L27 92 L3 50 Z',
  'M20 6 H80 Q94 6 94 20 V80 Q94 94 80 94 H20 Q6 94 6 80 V20 Q6 6 20 6 Z',
];

/** Disco de piedra con canto, redondo (Azul) o hexagonal (Rojo), centrado en `y`: lo llevan peanas y cristales. */
const stoneDisc = (team: 0 | 1, y: number, rx: number, ry: number, h: number): string => {
  const hw = rx * 0.52;
  const top = team === 0 ? `M${50 - rx} ${y} A${rx} ${ry} 0 1 1 ${50 + rx} ${y} A${rx} ${ry} 0 1 1 ${50 - rx} ${y} Z` : `M${50 - rx} ${y} L${50 - hw} ${y - ry} H${50 + hw} L${50 + rx} ${y} L${50 + hw} ${y + ry} H${50 - hw} Z`;
  const side = team === 0 ? `M${50 - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${50 + rx} ${y + h} V${y} Z` : `M${50 - rx} ${y} V${y + h} L${50 - hw} ${y + ry + h} H${50 + hw} L${50 + rx} ${y + h} V${y} Z`;
  return `<path d="${side}" fill="#5a6677" ${o2}/><path d="${top}" fill="#98a3b3" ${o2}/>`;
};

/** Peana de la figura: piedra mellada con esmalte del equipo encima, redonda para Azul y hexagonal para Rojo. */
export function pedestalSVG(team: 0 | 1): string {
  const c = TEAM_COLORS[team];
  const d = TEAM_DARK[team];
  // Esmalte: canto oscuro, campo del color del equipo y sombra bajo la figura.
  const rim = team === 0 ? 'M8 15.5 A42 11.6 0 1 1 92 15.5 A42 11.6 0 1 1 8 15.5 Z' : 'M8 15.5 L28.5 3.9 H71.5 L92 15.5 L71.5 27.1 H28.5 Z';
  const field = team === 0 ? 'M12.5 16.3 A37.5 9.2 0 1 1 87.5 16.3 A37.5 9.2 0 1 1 12.5 16.3 Z' : 'M13.5 16.3 L31 7 H69 L86.5 16.3 L69 25.4 H31 Z';
  const inner = team === 0 ? 'M21 16.6 A29 6.6 0 1 1 79 16.6 A29 6.6 0 1 1 21 16.6 Z' : 'M21 16.6 L35.5 10 H64.5 L79 16.6 L64.5 23.2 H35.5 Z';
  const worn = `<path d="M20 20.6 L30 22.4 M27 20.4 L34 21.7 M72 11.2 L79 13.4" stroke="${d}" stroke-width="1.3" stroke-linecap="round"/><path d="M31 27.6 V33 M58 28.6 L60 32 L58.5 35 M80 23.6 V27.4" fill="none" stroke="#343d4b" stroke-width="1.5" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 100 38" aria-hidden="true">${stoneDisc(team, 15.5, 47, 13.8, 7)}<path d="${rim}" fill="${d}" ${o2}/><path d="${field}" fill="${c}"/><path d="${inner}" fill="${d}" opacity="0.5"/>${worn}</svg>`;
}

/** Figura de cuerpo entero sobre su peana. Azul mira a la derecha y Rojo a la izquierda. */
export function figureHTML(defId: string, team: 0 | 1): string {
  return (
    `<span class="fig t${team}"><span class="fig-ped">${pedestalSVG(team)}</span>` +
    `<span class="fig-pup"><span class="fig-dir">${puppetSVG(defId)}</span></span></span>`
  );
}

let uid = 0;

/** Retrato: busto dentro del marco de su equipo. Sin equipo, en una tarjeta o (`round`) en un círculo. */
export function portraitSVG(defId: string, team: 0 | 1 | null, round = false): string {
  const [wall, floor] = BACKDROP[unitDef(defId).faction];
  const shape = FRAME[team ?? (round ? 0 : 2)];
  const id = `pf${++uid}`;
  const ring = team === null ? '#d9dee5' : TEAM_COLORS[team];
  return (
    `<svg viewBox="0 0 100 100" class="por${team === null ? '' : ` t${team}`}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs>` +
    `<path d="${shape}" fill="${wall}"/><g clip-path="url(#${id})"><path d="M0 62 Q50 46 100 62 V100 H0 Z" fill="${floor}"/>${puppetInner(defId, team === 1)}</g>` +
    `<path d="${shape}" fill="none" stroke="${ring}" stroke-width="7"/><path d="${shape}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" transform="translate(50 50) scale(1.05) translate(-50 -50)"/></svg>`
  );
}

// ───────────── Ítems ─────────────

const TEAL: Mat = ['#8fdccd', '#2f9a8c', '#17635f'];
const COPPER: Mat = ['#f0b48a', '#b96a3b', '#773c1f'];
const BARK: Mat = ['#a8845a', '#6e4c2e', '#432c1a'];
const MAGENTA: Mat = ['#ee9cc6', '#c2478c', '#7d2459'];
const MOSS: Mat = ['#b4de78', '#659b3f', '#38612b'];
/** Trazo sin relleno; con `rim`, además, su contorno de tinta (astas, cordones, mechas). */
const rule = (d: string, c: string = INK, w = 1.8, rim = false): string =>
  (rim ? rule(d, INK, w + 4.4) : '') + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const flat = (d: string, c: string): string => `<path d="${d}" fill="${c}"/>`;
const dot = (x: number, y: number, r: number, c: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${o2}/>`;
const turn = (deg: number, s: string): string => `<g transform="rotate(${deg} 32 32)">${s}</g>`;
/** Frasco: vidrio, líquido con sus dos tonos y reflejo. Cada facción tiene su forma y su tapón. */
const flask = (glass: string, liquid: string, dark: string, [l, m, d]: Mat, shine: string): string =>
  flat(glass, '#dbe4ec') + flat(liquid, m) + flat(dark, d) + rule(shine, l, 2.6) + `<path d="${glass}" fill="none" ${o2}/>`;
/** Sector de rueda dentada, de un diente a otro. */
const cog = (from: number, to: number): string => {
  const pts: string[] = [];
  for (let i = from; i < to; i++) for (const [a, r] of [[-15, 21], [-10, 30], [10, 30], [15, 21]]) {
    const t = ((i * 45 + a) * Math.PI) / 180;
    pts.push(`${(32 + r * Math.cos(t)).toFixed(1)} ${(32 + r * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};

/** Un dibujo por ítem, en un lienzo de 64 × 64 que llenan casi entero: se tienen que reconocer a 22 px. */
const ITEM_ART: Record<string, string> = {
  // Orden del Alba: acero, oro y carmesí.
  alba_coraza: facet('M17 7L25 11Q32 18 39 11L47 7L58 18L50 29Q53 43 46 54Q32 62 18 54Q11 43 14 29L6 18Z', 'M17 7L6 18L14 29Q12 38 15 47Q17 36 19 29L14 18.6L21 9Z', 'M32 16Q36 15 39 11L47 7L58 18L50 29Q53 43 46 54Q39 58.5 32 58.6Z', M.steel) +
    facet('M14 43Q32 50 50 43L47.6 52Q32 59.5 16.4 52Z', '', 'M32 47V56Q41 55.6 47.6 52L50 43Q41 46.6 32 47Z', M.gold) + rule('M32 20V42M21.5 31H42.5M24.6 23.6L39.4 38.4M39.4 23.6L24.6 38.4', M.gold[1], 2.6) + dot(32, 31, 6, M.gold[1]),
  alba_hoja: turn(45, facet('M32 -3L38.5 7V40H25.5V7Z', 'M32 -3L25.5 7V40H29V8Z', 'M32 -3L38.5 7V40H32Z', M.steel) + facet('M29 45H35V59H29Z', '', 'M32 45H35V59H32Z', M.crimson) + facet('M15 38L32 41L49 38L47 46L32 48L17 46Z', '', 'M32 41L49 38L47 46L32 48Z', M.gold) + dot(32, 61, 4.4, M.gold[1])),
  alba_yelmo:
    facet('M13 22L4 12L16 12L17 3L27 8L32 0L37 8L47 3L48 12L60 12L51 22Z', '', 'M32 0L37 8L47 3L48 12L60 12L51 22H32Z', M.gold) +
    facet('M12 31Q12 10 32 9Q52 10 52 31L49 51L32 61L15 51Z', 'M12 31Q12 13 27 9.6Q18 16 18 30L20 53.8L15 51Z', 'M32 9Q52 10 52 31L49 51L32 61Z', M.steel) +
    `<path d="M15 30H49L47 38L32 43L17 38Z" fill="#111722" ${o2}/>` + facet('M28 9H36V34L32 39L28 34Z', '', 'M32 9H36V34L32 39Z', M.gold) + rule('M22 45V49M27 47V52M37 47V52M42 45V49'),
  alba_elixir: flask('M25 9H39V21Q53 26 53 41Q53 60 32 60Q11 60 11 41Q11 26 25 21Z', 'M13.6 37H50.4Q53 57.4 32 57.4Q11 57.4 13.6 37Z', 'M37 37H50.4Q53 57.4 32 57.4Q40 52 37 37Z', ['#ff9c8f', '#cf3344', '#86182f'], 'M18 40Q18 49 25 53') + facet('M21 3H43V11H21Z', '', 'M32 3H43V11H32Z', M.gold) + rule('M24 21H40', M.gold[1], 3, true),
  alba_llamarada:
    facet('M35 1Q33 14 45 23Q49 18 47 9Q61 25 57 42Q52 61 32 62Q11 61 7 43Q5 27 17 14Q17 24 22 28Q21 11 35 1Z', 'M17 14Q5 27 7 43Q9 50 13 54Q9 36 17 24ZM35 1Q21 11 22 28Q26 14 35 1Z', 'M47 9Q61 25 57 42Q52 61 32 62Q50 50 45 23Q49 18 47 9Z', ['#ffb45a', '#e2601f', '#a02d18']) +
    flat('M33 24Q46 37 43 48Q40 58 32 58Q22 57 21 47Q21 39 27 33Q29 39 32 39Q35 32 33 24Z', '#ffc94f') + flat('M32 43Q38 49 35 54Q32 57 29 54Q27 49 32 43Z', '#fff3cf'),
  alba_pergamino:
    facet('M13 10H51V54H13Z', '', 'M44 10H51V54H13V50H44Z', M.bone) + rule('M20 23H42M20 30H42M20 37H33', '#7a5c33', 2.6) +
    [4, 50].map((y) => facet(`M9 ${y}H55V${y + 10}H9Z`, `M9 ${y}H55V${y + 3}H9Z`, `M9 ${y + 6}H55V${y + 10}H9Z`, ['#f6ecd2', '#d9c597', '#a88f5f']) + dot(7, y + 5, 3.6, M.gold[1]) + dot(57, y + 5, 3.6, M.gold[1])).join('') + facet('M42 36L50 40V48L42 52L34 48V40Z', '', 'M42 36L50 40V48L42 52Z', M.crimson),

  // Marea Abisal: verdemar, nácar y acero.
  marea_escamas: facet('M17 10L25 14Q32 21 39 14L47 10L61 4L57 21L50 29L52 47L42 53L32 62L22 53L12 47L14 29L7 21L3 4Z', 'M3 4L7 21L14 29L13 41Q17 30 17 22L13 12Z', 'M47 10L61 4L57 21L50 29L52 47L42 53L32 62V19Q36 18 39 14Z', TEAL) +
    rule('M14 28Q18.5 36 23 28Q27.5 36 32 28Q36.5 36 41 28Q45.5 36 50 28M13 37Q18.5 46 23 38Q27.5 46 32 38Q36.5 46 41 38Q45.5 46 51 37M17 47Q23 54 27.5 47Q32 55 36.5 47Q41 54 47 47'),
  marea_tridente: turn(45, rule('M32 28V64', TEAL[1], 3.4, true) + facet('M32 -4L38 9L35 11V22Q42 21 42.5 13V10L40 9L46 -2L52 9L49 10V16Q47 30 36 31V36H28V31Q17 30 15 16V10L12 9L18 -2L24 9L21.5 10V13Q22 21 29 22V11L26 9Z', '', 'M32 -4L38 9L35 11V22Q42 21 42.5 13V10L46 9V-2L52 9L49 10V16Q47 30 36 31V36H32Z', M.steel) + rule('M28 40H36', M.gold[1], 3, true)),
  marea_perla:
    facet('M9 27Q7 45 22 53L17 61H47L42 53Q57 45 55 27L46 33L32 44L18 33Z', '', 'M55 27Q57 45 42 53L47 61H32V44L46 33Z', M.brass) + dot(32, 25, 20, '#2c3347') + flat('M44 9.6A19 19 0 1 1 16 35Q32 42 41 31Q48 21 44 9.6Z', '#171b28') +
    rule('M43 38Q49 32 49.4 25', '#4fb9ae', 2.6) + flat('M17 25Q17 13 29 10Q31 15 25 18Q21 20 17 25Z', '#c9d6ea') + facet('M27 40H37L35 55H29Z', '', 'M32 40H37L35 55H32Z', M.brass),
  marea_agua: rule('M23 24Q9 22 13 38M41 24Q55 22 51 38', M.steel[1], 3, true) + flask('M26 10H38L39 20Q50 32 47 46Q43 56 38 61H26Q21 56 17 46Q14 32 25 20Z', 'M18 33H46Q49 47 37 58.6H27Q15 47 18 33Z', 'M37 33H46Q49 47 37 58.6H32Q40 48 37 33Z', ['#c4f7f4', '#33a8c4', '#175a80'], 'M22 37Q22 46 27 52') + facet('M22 11L19 3L27 6L32 0L37 6L45 3L42 11Z', '', 'M32 0L37 6L45 3L42 11H32Z', M.steel),
  marea_remolino: [0, 120, 240].map((a) => turn(a, facet('M32 32Q20 24 26 11Q34 0 50 5Q60 9 62 20Q52 12 44 17Q36 22 38 31Z', 'M26 11Q34 0 50 5Q40 5 34 11Q28 18 32 28Q21 23 26 11Z', 'M62 20Q52 12 44 17Q36 22 38 31L33 31Q32 20 41 13Q52 8 62 20Z', ['#c4f7f4', '#36a6bd', '#17597a']))).join('') + dot(32, 32, 4.6, '#0e3a52'),
  marea_concha:
    facet('M32 60L22 58L20 49Q3 39 4 24Q9 11 21 10Q32 0 43 10Q55 11 60 24Q61 39 44 49L42 58Z', 'M21 10Q9 11 4 24L25 50ZM32 5Q26 6 21 10L30 50H32Z', 'M43 10L34 50H39L60 24Q55 11 43 10ZM44 49L42 58L32 60V50H42Z', ['#fdeee2', '#e5ae98', '#b06a58']) +
    rule('M20 49Q32 54 44 49M27 50L4.5 24M29.5 50L21 10M34.5 50L43 10M37 50L59.5 24M32 50V5'),

  // Forja de Bronce: cobre, hierro y latón.
  forja_placas:
    facet('M17 14H47L51 26L48 58H16L13 26Z', '', 'M32 14H47L51 26L48 58H32Z', COPPER) + rule('M14 31Q32 37 50 31M15 42Q32 48 49 42') + `<path d="M23 14Q32 25 41 14Z" fill="#22262f" ${o2}/>` +
    [1, -1].map((s) => `<g transform="translate(${32 - 32 * s} 0) scale(${s} 1)">${facet('M3 29Q1 10 19 7L25 19Q23 31 8 34Z', 'M3 29Q1 10 19 7L20.5 10Q8 13 8 33.6Z', s > 0 ? '' : 'M12 33Q21 29 21 14L25 19Q23 31 8 34Z', COPPER)}${rule('M10 25V25.1M17 14V14.1', M.brass[0], 3.4)}</g>`).join('') + rule('M22 39V39.1M42 39V39.1M22 51V51.1M42 51V51.1', M.brass[0], 3.4),
  forja_martillo: turn(38, rule('M32 24V63', BARK[1], 4.6, true) + rule('M32 56V63', M.brass[1], 4.6) + facet('M7 3H43L60 14L43 25H7Z', 'M7 3H43L49 7H7Z', 'M7 16H57L43 25H7Z', M.iron) + [14, 36].map((x) => facet(`M${x} 1H${x + 7}V27H${x}Z`, '', `M${x} 15H${x + 7}V27H${x}Z`, M.brass)).join('')),
  forja_casco:
    facet('M10 42Q8 8 32 7Q56 8 54 42L62 50V60H2V50Z', 'M10 42Q8 13 25 8Q16 16 16 42L9 50V60H2V50Z', 'M39 8Q56 12 54 42L62 50V60H42Q50 42 39 8Z', COPPER) + facet('M22 2H42V9H22Z', '', 'M32 2H42V9H32Z', M.brass) +
    [9, 55].map((x) => dot(x, 30, 5.4, M.brass[1])).join('') + rule('M10 48H54') + dot(32, 30, 15, M.brass[1]) + `<circle cx="32" cy="30" r="10" fill="#1d2a36" ${o2}/>` + flat('M24 30A8 8 0 0 1 32 22L35 23L25 33Z', '#7fb9c4') + rule('M22 30H42M32 20V40', M.brass[1], 2, true) + rule('M9 54.5V54.6M24 54.5V54.6M40 54.5V54.6M55 54.5V54.6', M.brass[0], 3.4),
  forja_aceite: flask('M24 13H40V20L53 28V60H11V28L24 20Z', 'M13.5 34H50.5V57.5H13.5Z', 'M38 34H50.5V57.5H38Z', ['#ffd98a', '#d98a1f', '#8f4f10'], 'M19 39V51') + facet('M11 44H53V51H11Z', '', 'M32 44H53V51H32Z', M.iron) + facet('M20 5H44V14H20Z', 'M20 5H44V8H20Z', 'M32 8H44V14H32Z', M.iron) + rule('M28 1H36', M.iron[1], 2.6, true),
  forja_bomba:
    rule('M42 20Q43 8 53 10', BARK[0], 3, true) + facet('M52 1Q54 7 61 7Q60 17 53 18Q45 17 47 9Q50 8 52 1Z', '', 'M61 7Q60 17 53 18Q57 13 56 6.4Z', ['#ffe08a', '#ffb03a', '#e2601f']) + dot(27, 39, 23, '#454e5e') + flat('M40 21.6A22 22 0 1 1 9.4 51.8Q28 58 37 45Q43 34 40 21.6Z', '#262c38') +
    flat('M10 38Q11 24 24 20.4Q26 26 20 28.6Q14 31 10 38Z', '#a9b5c4') + facet('M31 16L45 24L41 32L27 24Z', '', 'M43 28L41 32L27 24L29 20Z', M.brass),
  forja_engranaje: facet(cog(0, 8), '', `${cog(-1, 3)}`, M.brass) + dot(32, 32, 13, M.iron[1]) + flat('M23 36A9.6 9.6 0 0 1 32 22.4V26A6 6 0 0 0 26.5 34Z', M.iron[0]) + dot(32, 32, 5.4, '#161c26'),

  // Círculo de Espinas: corteza, musgo y hueso.
  espinas_corteza:
    facet('M20 8L26 14L32 17L38 14L44 8L50 15L61 9L54 26L50 31L53 43L46 47L47 57L38 54L32 61L26 54L17 57L18 47L11 43L14 31L10 26L3 9L14 15Z', 'M3 9L14 15L20 8L18 22L14 31L10 26ZM18 22L24 16L23 34L20 44L14 31Z', 'M44 8L50 15L61 9L54 26L50 31L53 43L46 47L47 57L38 54L32 61V17L38 14Z', BARK) +
    rule('M24 20Q21 32 26 44M40 20Q44 30 39 40M32 48V56') + facet('M32 22L39 31L32 42L25 31Z', '', 'M32 22L39 31L32 42Z', MOSS),
  espinas_colmillo: facet('M13 50Q8 40 16 33Q40 28 58 2Q62 34 36 51Q24 60 16 57Z', 'M16 33Q40 28 58 2Q46 32 20 42Z', 'M58 2Q62 34 36 51Q24 60 16 57L18 51Q46 44 58 2Z', M.bone) + facet('M6 45L18 31L34 48L20 61Q7 60 6 45Z', '', 'M12 55L27 40L34 48L20 61Q15 61 12 55Z', M.leather) + rule('M12 40L26 56M16 35L31 51', MOSS[1], 2.6),
  espinas_amuleto: rule('M13 3Q18 17 32 18Q46 17 51 3', BARK[0], 3, true) + facet('M32 11L53 36L32 63L11 36Z', 'M32 11L11 36L18 36L32 20Z', 'M32 11L53 36L32 63V54L46 36L32 20Z', BARK) + facet('M32 21L44 36L32 53L20 36Z', 'M32 21L20 36H28L32 21Z', 'M32 21L44 36L32 53L36 36Z', ['#e2ff9e', '#7cc142', '#3d7a2a']),
  espinas_savia: flask('M26 10H38Q45 19 38 26Q53 31 53 45Q53 61 32 61Q11 61 11 45Q11 31 26 26Q19 19 26 10Z', 'M14 40H50Q54 58.4 32 58.4Q10 58.4 14 40Z', 'M37 40H50Q54 58.4 32 58.4Q41 53 37 40Z', ['#dcf59a', '#6fae35', '#386f24'], 'M18 44Q19 51 25 54') + facet('M24 3H40V11H24Z', '', 'M32 3H40V11H32Z', BARK) + rule('M25 26H39', BARK[0], 3, true) + facet('M40 27Q44 17 58 17Q56 30 40 27Z', '', 'M40 27Q50 24 58 17Q56 30 40 27Z', MOSS),
  espinas_esporas:
    facet('M8 42Q-1 35 5 26Q4 13 18 14Q27 1 40 9Q55 6 57 21Q66 32 56 41Q50 46 43 42Q44 56 26 62Q31 54 26 45Q17 51 8 42Z', 'M5 26Q4 13 18 14Q27 1 40 9Q29 9 25 18Q13 17 12 28Q7 32 8 42Q-1 35 5 26Z', 'M57 21Q66 32 56 41Q50 46 43 42Q44 56 26 62Q31 54 26 45Q21 48.6 16 47Q28 44 33 36Q48 38 57 21Z', ['#c9a0e2', '#8453a5', '#4b2c66']) +
    [[20, 31, 4.4], [36, 21, 3.4], [45, 31, 4.6], [31, 42, 2.8], [52, 53, 3.6], [15, 57, 3]].map(([x, y, r]) => dot(x, y, r, '#c6dc5e')).join(''),
  espinas_semilla:
    facet('M32 17Q53 28 50 43Q46 56 32 63Q18 56 14 43Q11 28 32 17Z', 'M32 17Q11 28 14 43Q16 50 22 56Q17 36 32 17Z', 'M32 17Q53 28 50 43Q46 56 32 63Q46 42 32 17Z', BARK) + facet('M33 21L41 36L34 57L24 42L30 34Z', '', 'M33 21L41 36L34 57L35 38Z', ['', '#c9f06a', '#7cb83a']) +
    rule('M32 21Q31 13 36 9', MOSS[1], 3, true) + facet('M35 12Q38 1 57 2Q54 17 35 12Z', '', 'M35 12Q46 9 57 2Q54 17 35 12Z', MOSS) + facet('M32 15Q20 17 15 7Q28 4 32 15Z', '', 'M32 15Q25 9 15 7Q28 4 32 15Z', MOSS),

  // Teatro de Máscaras: marfil, negro y magenta.
  teatro_jubon: facet('M18 6L26 11H38L46 6L60 17L53 31L47 28V58H17V28L11 31L4 17Z', 'M18 6L4 17L11 31L17 28V58H22V26L18 20L22 9Z', 'M46 6L60 17L53 31L47 28V58H32V11H38Z', M.bone) +
    facet('M32 13L41 24L32 35L23 24Z', '', 'M32 13L41 24L32 35Z', MAGENTA) + facet('M32 36L41 47L32 58L23 47Z', '', 'M32 36L41 47L32 58Z', M.dark) + rule('M22 58V36M42 58V36', M.bone[2], 1.6),
  teatro_estilete: turn(45, facet('M32 -5L37 6V40H27V6Z', 'M32 -5L27 6V40H30V6Z', 'M32 -5L37 6V40H32Z', M.steel) + facet('M28 45H36V58H28Z', '', 'M32 45H36V58H32Z', M.dark) + facet('M14 36Q23 43 32 39Q41 43 50 36L48 45Q40 49 32 46Q24 49 16 45Z', '', 'M32 39Q41 43 50 36L48 45Q40 49 32 46Z', M.gold) + dot(32, 61, 4.6, MAGENTA[1])),
  teatro_antifaz: facet('M4 22Q14 12 32 21Q50 12 60 22Q63 40 50 46Q38 49 32 38Q26 49 14 46Q1 40 4 22Z', 'M4 22Q14 12 32 21V25Q15 18 8 27Q6 38 14 46Q1 40 4 22Z', 'M60 22Q63 40 50 46Q38 49 32 38V32Q40 43 50 40Q58 35 60 22Z', MAGENTA) +
    flat('M12 30Q18 23 27 31Q21 39 14 36ZM52 30Q46 23 37 31Q43 39 50 36Z', '#161c26') + facet('M32 20Q24 11 27 1Q32 6 32 6Q32 6 37 1Q40 11 32 20Z', '', 'M32 20V6L37 1Q40 11 32 20Z', M.gold),
  teatro_tonico: flask('M26 10H38V22L52 36V60H12V36L26 22Z', 'M14.5 40H49.5V57.5H14.5Z', 'M38 40H49.5V57.5H38Z', MAGENTA, 'M19 44V52') + facet('M24 3H40V12H24Z', '', 'M32 3H40V12H32Z', M.leather) + facet('M20 41H44V54H20Z', '', 'M32 41H44V54H32Z', M.bone) + rule('M25 47.5H39', M.dark[1], 2.4),
  teatro_humo: facet('M10 40Q-1 34 6 24Q4 11 18 13Q27 1 39 9Q54 5 56 20Q66 30 56 40Q46 48 34 44Q20 49 10 40Z', 'M6 24Q4 11 18 13Q27 1 39 9Q28 9 25 17Q13 17 12 26Q7 32 10 40Q-1 34 6 24Z', 'M56 20Q66 30 56 40Q46 48 34 44Q20 49 14 43Q30 44 36 35Q50 37 56 20Z', M.plum) +
    dot(32, 50, 12, '#454e5e') + flat('M22 54A12 12 0 0 0 43 53Q34 56 22 54Z', '#262c38') + rule('M40 41Q46 33 54 36', BARK[0], 2.6, true) + dot(56, 36, 3.6, '#ffb03a'),
  teatro_careta: facet('M10 8Q32 -1 54 8Q59 38 32 62Q5 38 10 8Z', 'M10 8Q21 4 27 3.6Q16 12 17 27Q20 46 32 62Q5 38 10 8Z', 'M54 8Q59 38 32 62V52Q47 34 45 5Q50 6 54 8Z', M.gold) +
    flat('M15 24Q22 16 29 25Q22 31 15 24ZM49 24Q42 16 35 25Q42 31 49 24ZM18 38Q32 47 46 38Q41 54 32 54Q23 54 18 38Z', '#161c26') + rule('M32 25L29 35H34', M.gold[2], 2),
};

export function itemSVG(itemId: string): string {
  return `<svg viewBox="0 0 64 64" class="itm" aria-hidden="true">${ITEM_ART[itemId]}</svg>`;
}

/** Estados: el mismo dibujo flota al aplicarse y queda de medallón junto a la figura. */
export const STATUS_ICONS = {
  poison: '<svg viewBox="0 0 20 20" class="itm"><path d="M10 1.5 Q16.5 9 16.5 12.6 A6.5 6 0 0 1 3.5 12.6 Q3.5 9 10 1.5Z" fill="#8fe36b" stroke="#161c26"/><path d="M10 1.5 Q16.5 9 16.5 12.6 A6.5 6 0 0 1 10 18.6 Z" fill="#4f9a35"/></svg>',
  // Espada rota y flecha hacia abajo.
  weak: '<svg viewBox="0 0 20 20" class="itm"><g stroke="#161c26" stroke-width=".9" stroke-linejoin="round"><path d="M4.4 11 V5.4 L6.4 7 L8.6 3 V11 H11 V13.4 H8 V18 H5 V13.4 H2 V11 Z" fill="#e4eaf0"/><path d="M12.6 3 H16.4 V10 H19 L14.5 16.4 L10 10 H12.6 Z" fill="#ff7d72"/></g></svg>',
  shell: itemSVG('marea_concha'),
  scroll: itemSVG('alba_pergamino'),
};

/** Imagen de una ficha de la mano: retrato si es unidad, dibujo si es un objeto. */
export function tileSVG(defId: string, team: 0 | 1 | null = null): string {
  return isUnitTile(defId) ? portraitSVG(defId, team) : itemSVG(defId);
}

// ───────────── Casillas especiales ─────────────

export const TILE_INFO: Record<Exclude<TileKind, 'plain'>, { name: string; desc: string; more: string }> = {
  deploy: { name: 'Despliegue', desc: 'Por aquí entran tus figuras.', more: 'Las unidades rivales no pueden pisarla.' },
  power: { name: 'Fuerza', desc: 'Quien está encima pega más fuerte.', more: '+100 de poder, antes de los porcentajes.' },
  armor: { name: 'Bastión', desc: 'Protege de los golpes.', more: '+20 % de resistencia física.' },
  ward: { name: 'Égida', desc: 'Protege de la magia.', more: '+20 % de resistencia mágica.' },
  assault: { name: 'Asedio', desc: 'Tus ataques rompen antes los cristales.', more: '+300 de daño a cristales mientras una unidad tuya esté encima. Se acumula.' },
};

const line = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;

/** Emblema incrustado en la losa: el rebaje oscuro, su canto iluminado, la pieza en un tono y las facetas (`shade`) en otro. */
const inlay = (d: string, fill: string, shade: string, dark: string, turn = ''): string =>
  `<g${turn && ` transform="rotate(${turn})"`}><path class="lip" transform="translate(0 3)" d="${d}"/><path class="cut" d="${d}"/><path d="${d}" fill="${fill}"/><path d="${shade}" fill="${dark}"/><path d="${d}" fill="none" ${line}/></g>`;

const TILE_GLYPH: Record<Exclude<TileKind, 'plain' | 'deploy'>, string> = {
  // Espada.
  power: inlay('M50 3 L63 18 L60 58 H68 L80 53 V66 L68 71 H57 V83 L61 89 L50 97 L39 89 L43 83 V71 H32 L20 66 V53 L32 58 H40 L37 18 Z', '#f0e4e0', 'M50 3 L63 18 L60 58 H68 L80 53 V66 L68 71 H57 V83 L61 89 L50 97 Z', '#94392d'),
  // Escudo cuartelado.
  armor: inlay('M50 5 L87 17 V46 Q86 77 50 95 Q14 77 13 46 V17 Z', '#e4ecf4', 'M50 5 L87 17 V46 H50 Z M50 46 V95 Q14 77 13 46 Z', '#34587f'),
  // Sello: estrella de ocho puntas.
  ward: inlay('M50 5 L57 33 L74 26 L67 43 L95 50 L67 57 L74 74 L57 67 L50 95 L43 67 L26 74 L33 57 L5 50 L33 43 L26 26 L43 33 Z', '#ece6f5', 'M50 5 L57 33 L50 50 Z M74 26 L67 43 L50 50 Z M95 50 L67 57 L50 50 Z M74 74 L57 67 L50 50 Z M50 95 L43 67 L50 50 Z M26 74 L33 57 L50 50 Z M5 50 L33 43 L50 50 Z M26 26 L43 33 L50 50 Z', '#573d8a'),
  // Maza de asedio, en diagonal.
  assault: inlay('M25 18 H75 L81 24 V46 L75 52 H57 V97 H43 V52 H25 L19 46 V24 Z', '#f5e9d3', 'M25 52 L19 46 V38 H81 V46 L75 52 H57 V97 H50 V52 Z M29 18 H36 V38 H29 Z M64 18 H71 V38 H64 Z', '#8a5512', '38 50 50'),
};

/** Emblema de una casilla especial. En las de despliegue, un anillo con la forma y el color del equipo y dos flechas. */
export function tileIcon(kind: TileKind, team: 0 | 1 | null): string {
  if (kind === 'plain') return '';
  if (kind === 'deploy') {
    const t = team ?? 0;
    const ring = t === 0 ? 'M50 6 A44 44 0 1 1 49.9 6 Z M50 20 A30 30 0 1 0 50.1 20 Z' : 'M27 10 H73 L97 50 L73 90 H27 L3 50 Z M35 24 L20 50 L35 76 H65 L80 50 L65 24 Z';
    // Flechas hacia el campo de batalla: el tablero ya gira la casilla entera según la orientación.
    return (
      `<svg viewBox="0 0 100 100" class="tobj deploy"><path class="cut" d="${ring}"/><path d="${ring}" fill="${TEAM_COLORS[t]}" ${line}/>` +
      `<path class="dep-arrow" d="M35 36 L49 50 L35 64 M51 36 L65 50 L51 64" fill="none" stroke="${TEAM_DARK[t]}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/></svg>`
    );
  }
  return `<svg viewBox="0 0 100 100" class="tobj ${kind}">${TILE_GLYPH[kind]}</svg>`;
}

// ───────────── Cristales ─────────────

/** Fase del cristal: 3 entero y brillante · 2 agrietado · 1 muy dañado · 0 roto. La vida se lee sin cifras. */
export const crystalPhase = (frac: number): 0 | 1 | 2 | 3 => (frac <= 0 ? 0 : frac < 0.34 ? 1 : frac < 0.67 ? 2 : 3);

const CRYSTAL_TONES = [
  ['#a4d2fa', TEAM_COLORS[0], TEAM_DARK[0]],
  ['#f8a69e', TEAM_COLORS[1], TEAM_DARK[1]],
] as const;

export function crystalSVG(team: 0 | 1, hpFrac: number): string {
  const ph = crystalPhase(hpFrac);
  const tones = ph === 0 ? ['#aab3bf', '#8a94a3', '#5b6678'] : CRYSTAL_TONES[team];
  const [light, , dark] = tones;
  const crack = (d: string) => `<path d="${d}" fill="none" ${o2}/>`;
  const mount = stoneDisc(team, 95, 40, 11, 8);
  const left = facet('M24 50 L36 64 L38 96 L24 94 L15 66 Z', 'M24 50 L15 66 L24 94 L27 68 Z', 'M24 50 L36 64 L38 96 L32 95 L27 68 Z', tones);
  const right = facet('M77 42 L87 60 L79 94 L62 96 L63 58 Z', 'M77 42 L63 58 L62 96 L70 95 L72 62 Z', 'M77 42 L87 60 L79 94 L74 94.6 L72 62 Z', tones);
  const art = [
    // Roto: un tocón gris y sus esquirlas.
    facet('M33 90 L36 74 L43 82 L50 68 L57 80 L65 73 L67 90 L50 99 Z', 'M36 74 L43 82 L42 95 L33 90 Z', 'M57 80 L65 73 L67 90 L58 95 Z', tones) + facet('M13 92 L23 82 L27 93 Z', '', 'M23 82 L27 93 L21 92.6 Z', tones) + facet('M74 95 L82 86 L90 96 Z', '', 'M82 86 L90 96 L83 95.7 Z', tones),
    // Muy dañado: partido por la mitad.
    facet('M30 58 L38 50 L44 60 L53 42 L60 56 L70 52 L68 88 L50 99 L32 88 Z', 'M30 58 L38 50 L44 60 L43 95 L32 88 Z', 'M60 56 L70 52 L68 88 L58 94 Z', tones) + crack('M53 42 L49 62 L56 72 L48 84 M38 50 L37 66 L41 76') + facet('M13 92 L21 78 L28 94 Z', '', 'M21 78 L28 94 L22 93 Z', tones) + facet('M74 95 L83 85 L90 96 Z', '', 'M83 85 L90 96 L83 95.7 Z', tones),
    // Agrietado: sin una aguja y con la punta mellada.
    right + facet('M41 20 L50 38 L59 25 L71 40 L68 88 L50 99 L32 88 L29 36 Z', 'M41 20 L29 36 L32 88 L42 94 L41 44 Z', 'M59 25 L71 40 L68 88 L59 93.6 L60 46 Z', tones) + crack('M50 38 L46 48 L55 56 L47 68 L53 80 M56 54 L64 60'),
    // Entero.
    left + right + facet('M50 5 L71 30 L68 88 L50 99 L32 88 L29 30 Z', 'M50 5 L29 30 L32 88 L42 94 L41 38 Z', 'M50 5 L71 30 L68 88 L59 93.6 L60 38 Z', tones) + `<path d="M41 38 H60" fill="none" stroke="${dark}" stroke-width="1.6"/><path d="M34 34 L36 74" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>`,
  ][ph];
  const halo = ph === 0 ? '' : `<g class="c-halo" fill="${light}"><ellipse cx="50" cy="60" rx="38" ry="46" opacity="${ph * 0.06}"/><ellipse cx="50" cy="60" rx="46" ry="54" opacity="${ph * 0.05}"/></g>`;
  const spark = ph === 3 ? `<path class="c-spark" d="M62 14 l2.4 6 l6 2.4 l-6 2.4 l-2.4 6 l-2.4 -6 l-6 -2.4 l6 -2.4 Z" fill="#fff"/>` : '';
  return `<svg viewBox="0 0 100 116" class="cry ph${ph}" aria-hidden="true">${halo}${mount}${art}${spark}</svg>`;
}

// ───────────── Iconos de la interfaz ─────────────

const st = (w = 2.6) => `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const ic = (inner: string, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${inner}</svg>`;

export const IC = {
  play: ic('<path d="M8 5 L19 12 L8 19 Z" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'),
  two: ic(`<circle cx="8" cy="8" r="3.4" fill="currentColor"/><path d="M2.5 20 Q2.5 13 8 13 Q13.5 13 13.5 20 Z" fill="currentColor"/><circle cx="17" cy="9" r="2.8" fill="currentColor" opacity="0.7"/><path d="M14.5 13.6 Q21.5 12.5 21.5 20 H15.5" fill="currentColor" opacity="0.7"/>`),
  book: ic(`<path d="M12 6.5 Q8 4 3 5 V18.5 Q8 17.5 12 20 Q16 17.5 21 18.5 V5 Q16 4 12 6.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 7.5 V19" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`),
  gear: ic(`<path d="M12 3 V21 M3 12 H21 M5.6 5.6 L18.4 18.4 M18.4 5.6 L5.6 18.4" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><circle cx="12" cy="12" r="6.6" fill="currentColor"/><circle cx="12" cy="12" r="2.7" fill="#fff"/>`),
  undo: ic(`<path d="M9 6 L4 11 L9 16 M4 11 H14 Q20 11 20 16.5 Q20 20 16 20" ${st()}/>`),
  end: ic(`<path d="M4 9.2 H12 V5 L21 12 L12 19 V14.8 H4 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  check: ic(`<path d="M4.5 12.5 L10 18 L19.5 6.5" ${st(3.4)}/>`),
  close: ic(`<path d="M6 6 L18 18 M18 6 L6 18" ${st(3)}/>`),
  pause: ic(`<path d="M8 5 V19 M16 5 V19" ${st(4)}/>`),
  home: ic(`<path d="M3.5 11.5 L12 4 L20.5 11.5 V20 H3.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6.2" rx="1" fill="#fff"/>`),
  back: ic(`<path d="M14 5 L7 12 L14 19" ${st(3.2)}/>`),
  sound: ic(`<path d="M4 9.5 H8 L13 5 V19 L8 14.5 H4 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16.5 9 Q19 12 16.5 15 M19 6.5 Q23 12 19 17.5" ${st(2.2)}/>`),
  note: ic(`<path d="M9 18 V5.5 L19 3.5 V16" ${st(2.6)}/><ellipse cx="6.3" cy="18" rx="3.3" ry="2.6" fill="currentColor"/><ellipse cx="16.3" cy="16" rx="3.3" ry="2.6" fill="currentColor"/>`),
  fast: ic(`<path d="M3 6 L11 12 L3 18 Z M12 6 L20 12 L12 18 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`),
  bulb: ic(`<path d="M8.5 15.5 Q5 13 5 9.5 A7 7 0 0 1 19 9.5 Q19 13 15.5 15.5 V18 H8.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 21.3 H14.5" ${st(2.6)}/><path d="M8.6 9 Q9.4 6.6 12 6.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`),
  info: ic(`<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 11 V17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="7" r="1.8" fill="#fff"/>`),
  flag: ic(`<path d="M6 21 V4" ${st(2.8)}/><path d="M6 5 H18.5 L15.5 9 L18.5 13 H6 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  sliders: ic(`<path d="M3.5 7.5 H20.5 M3.5 16.5 H20.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="9" cy="7.5" r="3.5" fill="#fff" stroke="currentColor" stroke-width="2.6"/><circle cx="15" cy="16.5" r="3.5" fill="#fff" stroke="currentColor" stroke-width="2.6"/>`),
  list: ic(`<path d="M5.5 3.5 H18.5 V20.5 H5.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 8.5 H15.5 M8.5 12 H15.5 M8.5 15.5 H12.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`),
  log: ic(`<path d="M10 5.5 H20.5 M10 12 H20.5 M10 18.5 H20.5" ${st(3)}/><circle cx="4.6" cy="5.5" r="2.2" fill="currentColor"/><circle cx="4.6" cy="12" r="2.2" fill="currentColor"/><circle cx="4.6" cy="18.5" r="2.2" fill="currentColor"/>`),
  chart: ic(`<path d="M3.5 3.5 V20.5 H21" ${st(2.4)}/><path d="M7.6 12.5 V16.4 M12.6 9 V16.4 M17.6 5.5 V16.4" fill="none" stroke="currentColor" stroke-width="3.4"/>`),
  trash: ic(`<path d="M5 6.8 H19" ${st(2.8)}/><path d="M9.5 6 V4.2 H14.5 V6" ${st(2.2)}/><path d="M7 9 H17 L16 20 H8 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  eye: ic(`<path d="M2.5 12 Q12 3.5 21.5 12 Q12 20.5 2.5 12 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.6" fill="#fff"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>`),
  turn: ic(`<path d="M5 9 A8 8 0 0 1 19.5 9 M19 15 A8 8 0 0 1 4.5 15" ${st(2.4)}/><path d="M20 4.5 V9.5 H15 M4 19.5 V14.5 H9" ${st(2.4)}/>`),
  // Acciones del tablero.
  sword: ic(`<path d="M9 15 L19.5 4.5 L19.5 8.5 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 19 L8.5 15.5 M6.5 13.5 L10.5 17.5" ${st(2.8)}/>`),
  heart: ic(`<path d="M12 20 Q3 13.5 3 8.5 A4.6 4.6 0 0 1 12 7 A4.6 4.6 0 0 1 21 8.5 Q21 13.5 12 20 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`),
  step: ic([[0, 0], [9, 7]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M4 7.5 Q3.4 2 7.2 1.6 Q11 2 10.2 7.5 L9.2 10.6 H5 Z M5.1 12 H9.1 V14 Q7.1 16.4 5.1 14 Z" fill="currentColor"/>`).join('')),
  spark: ic(`<path d="M12 2.5 L14.2 9.8 L21.5 12 L14.2 14.2 L12 21.5 L9.8 14.2 L2.5 12 L9.8 9.8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`),
  drop: ic(`<path d="M12 3.5 V15 M7 10.5 L12 15.5 L17 10.5 M5 20 H19" ${st(2.8)}/>`),
  gem: ic(`<path d="M12 2.5 L20 9 L12 21.5 L4 9 Z" fill="currentColor" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 2.5 L15 9 L12 21.5 L9 9 Z" fill="#fff" opacity="0.4"/>`),
  // Caída: calavera (la cifra que derriba) y reloj de arena (cuánto le queda en la casilla: lleno o en las últimas).
  skull: ic(`<path fill-rule="evenodd" d="M12 2 C6.4 2 3 5.7 3 10.4 C3 13.3 4.4 15.4 6.6 16.6 V21 H9.6 V18.6 H10.9 V21 H13.1 V18.6 H14.4 V21 H17.4 V16.6 C19.6 15.4 21 13.3 21 10.4 C21 5.7 17.6 2 12 2 Z M5.8 9.6 L10.6 10.6 L9.8 13.6 L6.6 13.4 Z M18.2 9.6 L13.4 10.6 L14.2 13.6 L17.4 13.4 Z M12 13.6 L13.2 16.2 H10.8 Z" fill="currentColor"/>`),
  sand: ic(`<path d="M6.5 4 V6.5 Q6.5 9.5 10.6 12 Q6.5 14.5 6.5 17.5 V20 M17.5 4 V6.5 Q17.5 9.5 13.4 12 Q17.5 14.5 17.5 17.5 V20" ${st(1.9)}/><path d="M4.5 3 H19.5 M4.5 21 H19.5" ${st(2.6)}/><path class="full" d="M8.3 6.6 H15.7 Q15 8.8 12 10.8 Q9 8.8 8.3 6.6 Z M8.6 19.4 Q10 18 12 18 Q14 18 15.4 19.4 Z" fill="currentColor"/><path class="last" d="M11 9.6 H13 L12 10.8 Z M8.2 19.4 V17 Q9.4 14.4 12 13.8 Q14.6 14.4 15.8 17 V19.4 Z" fill="currentColor"/>`),
  noeye: ic(`<path d="M2.5 12 Q12 3.5 21.5 12 Q12 20.5 2.5 12 Z" ${st(2.2)}/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M4 20.5 L20 3.5" ${st(2.6)}/>`),
  bag: ic(`<path d="M7.5 2.5 H16.5 L14.6 7.4 Q21 11 21 16.6 Q21 21.5 12 21.5 Q3 21.5 3 16.6 Q3 11 9.4 7.4 Z" fill="currentColor" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M8.6 7.6 H15.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`),
  toBag: ic(`<path d="M12 2.5 V9.5 M8.6 6.6 L12 10 L15.4 6.6" ${st(2.8)}/><path d="M5 13.5 Q12 11 19 13.5 L18 20.5 Q12 22 6 20.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  // Guantelete que señala (guía y pistas); la yema queda en 29, 5.
  hand:
    `<svg viewBox="0 0 64 64" aria-hidden="true">` +
facet('M22 34V12L24.5 6.5L29 4L33.5 6.5L36 12V25L42 23L48 25L54 28L57 33V44L51 53H27L18 44L8 35L8 29L13 26.5Z', 'M22 34V12L24.5 6.5L29 4V31L25 41L8 31V29L13 26.5Z', 'M57 33V44L51 53H27L23 49L46 46L52 37L50 26Z', M.steel) +
    rule('M22 14.5Q29 17.5 36 14.5M22 23.5Q29 26.5 36 23.5M36 25V38Q39 41 42.6 38V24M42.6 38Q46 41 49.4 38V26M49.4 38Q53 40 56.6 37M22 34L28 41') +
    facet('M23 50H54L58 61H19Z', '', 'M42 50H54L58 61H45Z', M.steel) + facet('M22 48H55V53H22Z', '', 'M42 48H55V53H42Z', M.gold) + '</svg>',
};

/** Emblema del juego: un cristal tallado con los dos colores, en un engaste de piedra. */
export function logoSVG(): string {
  const half = (t: 0 | 1) => {
    const [l, m, d] = CRYSTAL_TONES[t];
    // Corona, mesa y pabellón; el lado rojo es el espejo del azul, con la luz al revés.
    const [crown, table, side] = t === 0 ? [l, m, d] : [m, '#f0665c', d];
    return `<g${t ? ' transform="translate(120 0) scale(-1 1)"' : ''}>${flat('M60 4L28 40L45 46Z', crown)}${flat('M60 4L45 46L60 108Z', table)}${flat('M28 40L45 46L60 108L36 84Z', side)}</g>`;
  };
  const stone = (d: string, c: string) => `<path d="${d}" fill="${c}" ${line}/>`;
  return (
    `<svg viewBox="0 0 120 120" class="logo-gem" aria-hidden="true">${stone('M12 58L30 52L38 78L60 94L82 78L90 52L108 58L98 96L60 117L22 96Z', '#5b6678')}${half(0)}${half(1)}` +
    `<path d="M28 40L45 46L60 108L75 46L92 40M45 46H75" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M60 4L92 40L84 84L60 108L36 84L28 40Z" fill="none" ${line}/>` +
    stone('M12 58L24 54L34 83L60 101L86 83L96 54L108 58L98 96L60 117L22 96Z', '#aab4c1') + flat('M60 102.6L86.8 84.2L96.7 55.8L106.4 59L97 95.2L60 115.6Z', '#7c8797') + flat('M13.6 59L23.3 55.8L26 63.6L17.4 69.6Z', '#e3e8ee') +
    `<path d="M16 74L28 67M27 98L39 87M104 74L92 67M93 98L81 87M60 101V117" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/></svg>`
  );
}

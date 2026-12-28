// Arte original dibujado por código (SVG): figuras, retratos, peanas, cristales, objetos de casilla, iconos y logotipo.
import { itemDef, unitDef } from '../engine';
import type { ItemDef, Role, TileKind } from '../engine';
import { INK, puppetInner, puppetSVG } from './puppets';

interface Palette {
  skin: string;
  armor: string;
  cloth: string;
  accent: string;
  dark: string;
  /** Fondo del retrato. */
  bg1: string;
  bg2: string;
}

export const PALETTES: Record<string, Palette> = {
  alba: { skin: '#f3cfa8', armor: '#f6b93b', cloth: '#fff6e0', accent: '#c2366b', dark: '#4a3210', bg1: '#c2bca9', bg2: '#a29b85' },
  marea: { skin: '#86d8cd', armor: '#18a999', cloth: '#2bb3a3', accent: '#ff9a5c', dark: '#06303d', bg1: '#a9bfbf', bg2: '#839d9f' },
  forja: { skin: '#d39a6a', armor: '#c9773f', cloth: '#56606c', accent: '#ffb52e', dark: '#2a1d14', bg1: '#bfb0a6', bg2: '#9c8a7e' },
  espinas: { skin: '#a5cc72', armor: '#7a5a33', cloth: '#5fae4a', accent: '#a56cf0', dark: '#1f2c16', bg1: '#b2bca6', bg2: '#8d9a80' },
};

export const TEAM_COLORS = ['#2f8fe6', '#e5483f'] as const;
export const TEAM_DARK = ['#155a9c', '#96211c'] as const;
export const TEAM_NAMES = ['Azul', 'Rojo'] as const;
export const ROLE_NAMES: Record<Role, string> = { tank: 'Tanque', ranged: 'Tirador', healer: 'Sanador', mage: 'Mago', elite: 'Élite' };

const o2 = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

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
export function figureHTML(defId: string, team: 0 | 1, o: { lod?: 0 | 1 } = {}): string {
  return (
    `<span class="fig t${team}"><span class="fig-ped">${pedestalSVG(team)}</span>` +
    `<span class="fig-pup"><span class="fig-dir">${puppetSVG(defId, unitDef(defId).faction, { lod: o.lod ?? 0 })}</span></span></span>`
  );
}

let uid = 0;

/** Retrato: busto dentro del marco de su equipo. Sin equipo, en una tarjeta o (`round`) en un círculo. */
export function portraitSVG(defId: string, team: 0 | 1 | null, round = false): string {
  const d = unitDef(defId);
  const p = PALETTES[d.faction];
  const shape = FRAME[team ?? (round ? 0 : 2)];
  const id = `pf${++uid}`;
  const ring = team === null ? '#d9dee5' : TEAM_COLORS[team];
  return (
    `<svg viewBox="0 0 100 100" class="por${team === null ? '' : ` t${team}`}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs>` +
    `<path d="${shape}" fill="${p.bg1}"/><g clip-path="url(#${id})"><path d="M0 62 Q50 46 100 62 V100 H0 Z" fill="${p.bg2}"/>${puppetInner(defId, d.faction, team === 1)}</g>` +
    `<path d="${shape}" fill="none" stroke="${ring}" stroke-width="7"/><path d="${shape}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" transform="translate(50 50) scale(1.05) translate(-50 -50)"/></svg>`
  );
}

// ───────────── Ítems ─────────────

function itemGlyph(item: ItemDef, p: Palette): string {
  const f = item.faction;
  switch (item.kind) {
    case 'equip':
      switch (item.slot) {
        case 'armor':
          return `<path d="M16 14 L26 10 Q32 16 38 10 L48 14 L46 30 L42 32 L42 52 Q32 56 22 52 L22 32 L18 30 Z" fill="${p.armor}" ${o2}/><path d="M32 22 L32 50" stroke="${INK}" stroke-width="2"/>`;
        case 'weapon':
          if (f === 'marea') return `<path d="M32 58 L32 16" stroke="#e9e4d4" stroke-width="4" stroke-linecap="round"/><path d="M20 10 L20 22 Q32 30 44 22 L44 10 M32 6 L32 22" fill="none" stroke="#e9e4d4" stroke-width="4" stroke-linecap="round"/>`;
          if (f === 'forja') return `<path d="M30 58 L36 22" stroke="#7a5a33" stroke-width="5" stroke-linecap="round"/><rect x="20" y="10" width="28" height="14" rx="3" transform="rotate(10 34 17)" fill="#9aa3ad" ${o2}/>`;
          if (f === 'espinas') return `<path d="M22 10 Q50 20 40 56 Q36 34 22 10 Z" fill="#f4efe1" ${o2}/>`;
          return `<path d="M32 6 L38 14 L36 42 L28 42 L26 14 Z" fill="#e9eef5" ${o2}/><path d="M20 42 L44 42" stroke="${p.armor}" stroke-width="5" stroke-linecap="round"/><path d="M32 44 L32 56" stroke="#7a5a2a" stroke-width="5" stroke-linecap="round"/>`;
        case 'ward':
          if (f === 'marea') return `<circle cx="32" cy="32" r="14" fill="#2b2140" ${o2}/><circle cx="27" cy="27" r="4" fill="#ffffff" opacity="0.7"/>`;
          if (f === 'espinas') return `<path d="M20 12 Q32 30 44 12" fill="none" stroke="#7a5a33" stroke-width="3"/><path d="M32 22 L42 34 L32 52 L22 34 Z" fill="#8fd14f" ${o2}/>`;
          return `<path d="M16 36 Q16 12 32 11 Q48 12 48 36 L48 44 L16 44 Z" fill="${p.armor}" ${o2}/><rect x="22" y="28" width="20" height="5" rx="2" fill="${INK}"/>`;
        case 'boots':
          return `<circle cx="32" cy="32" r="13" fill="#9aa3ad" ${o2}/><circle cx="32" cy="32" r="5" fill="${INK}"/>` +
            [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="29" y="12" width="6" height="8" fill="#9aa3ad" stroke="${INK}" stroke-width="1.6" transform="rotate(${a} 32 32)"/>`).join('');
        case 'charm':
          return `<path d="M32 54 L32 30" stroke="#5f7f2f" stroke-width="4"/><path d="M32 34 Q18 30 18 16 Q30 18 32 34 Z M32 30 Q44 24 48 12 Q34 14 32 30 Z" fill="#8fd14f" ${o2}/><ellipse cx="32" cy="54" rx="10" ry="5" fill="#7a5a33" ${o2}/>`;
      }
      return '';
    case 'potion':
      return `<path d="M26 8 L38 8 L38 20 Q50 28 48 42 Q46 56 32 56 Q18 56 16 42 Q14 28 26 20 Z" fill="#e8f4ff" ${o2}/><path d="M18 40 Q32 34 46 40 Q46 54 32 54 Q18 54 18 40 Z" fill="${f === 'forja' ? '#f2a03d' : f === 'espinas' ? '#7bd36b' : f === 'marea' ? '#4fd1e8' : '#ff5d73'}"/><rect x="24" y="4" width="16" height="6" rx="2" fill="#7a5a33" ${o2}/>`;
    case 'aoe':
      if (f === 'marea') return `<path d="M32 32 m-18 0 a18 18 0 1 1 18 18 a12 12 0 1 1 -12 -12 a6 6 0 1 1 6 6" fill="none" stroke="#7ffcff" stroke-width="4" stroke-linecap="round"/>`;
      if (f === 'forja') return `<circle cx="30" cy="36" r="16" fill="#2b2b2b" ${o2}/><path d="M40 22 Q44 12 52 12" fill="none" stroke="#7a5a33" stroke-width="3"/><path d="M52 6 L54 12 L60 10 L56 15 L60 20 L54 18 L52 24 L50 18 L44 20 L48 15 L44 10 L50 12 Z" fill="#ffb347"/>`;
      if (f === 'espinas') return `<circle cx="24" cy="36" r="12" fill="#b07ae0" opacity="0.9" ${o2}/><circle cx="40" cy="30" r="14" fill="#c58cff" opacity="0.9" ${o2}/><circle cx="34" cy="44" r="10" fill="#9b4dca" opacity="0.9" ${o2}/>`;
      return `<path d="M32 4 Q44 22 40 30 Q50 26 50 16 Q60 34 52 48 Q46 58 32 58 Q18 58 12 48 Q4 34 14 18 Q16 28 24 30 Q18 18 32 4 Z" fill="#ff7b2e" ${o2}/><path d="M32 30 Q40 40 36 50 Q32 54 28 50 Q24 40 32 30 Z" fill="#ffe066"/>`;
    case 'scroll':
      return `<rect x="16" y="14" width="32" height="36" rx="3" fill="#f4e4bc" ${o2}/><rect x="12" y="10" width="40" height="8" rx="4" fill="#d9b77a" ${o2}/><rect x="12" y="46" width="40" height="8" rx="4" fill="#d9b77a" ${o2}/><path d="M22 26 H42 M22 32 H42 M22 38 H36" stroke="#7a5a2a" stroke-width="2"/>`;
    case 'shell':
      return `<path d="M32 54 L10 26 Q32 4 54 26 Z" fill="#ffd6e0" ${o2}/><path d="M32 54 L20 18 M32 54 L32 12 M32 54 L44 18" stroke="${INK}" stroke-width="1.8"/>`;
  }
}

export function itemSVG(itemId: string): string {
  const item = itemDef(itemId);
  const p = PALETTES[item.faction];
  return `<svg viewBox="0 0 64 64" class="itm" aria-hidden="true">${itemGlyph(item, p)}</svg>`;
}

/** Imagen de una ficha de la mano: retrato si es unidad, dibujo si es un objeto. */
export function tileSVG(defId: string, team: 0 | 1 | null = null): string {
  return defId.includes('_') && isUnit(defId) ? portraitSVG(defId, team) : itemSVG(defId);
}

function isUnit(id: string): boolean {
  try {
    unitDef(id);
    return true;
  } catch {
    return false;
  }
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

/** Prisma tallado: contorno y tres caras (luz, media y sombra). */
const gem = (body: string, light: string, dark: string, [l, m, d]: readonly string[]): string =>
  `<path d="${body}" fill="${m}"/><path d="${light}" fill="${l}"/><path d="${dark}" fill="${d}"/><path d="${body}" fill="none" ${o2}/>`;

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
  const left = gem('M24 50 L36 64 L38 96 L24 94 L15 66 Z', 'M24 50 L15 66 L24 94 L27 68 Z', 'M24 50 L36 64 L38 96 L32 95 L27 68 Z', tones);
  const right = gem('M77 42 L87 60 L79 94 L62 96 L63 58 Z', 'M77 42 L63 58 L62 96 L70 95 L72 62 Z', 'M77 42 L87 60 L79 94 L74 94.6 L72 62 Z', tones);
  const art = [
    // Roto: un tocón gris y sus esquirlas.
    gem('M33 90 L36 74 L43 82 L50 68 L57 80 L65 73 L67 90 L50 99 Z', 'M36 74 L43 82 L42 95 L33 90 Z', 'M57 80 L65 73 L67 90 L58 95 Z', tones) + gem('M13 92 L23 82 L27 93 Z', '', 'M23 82 L27 93 L21 92.6 Z', tones) + gem('M74 95 L82 86 L90 96 Z', '', 'M82 86 L90 96 L83 95.7 Z', tones),
    // Muy dañado: partido por la mitad.
    gem('M30 58 L38 50 L44 60 L53 42 L60 56 L70 52 L68 88 L50 99 L32 88 Z', 'M30 58 L38 50 L44 60 L43 95 L32 88 Z', 'M60 56 L70 52 L68 88 L58 94 Z', tones) + crack('M53 42 L49 62 L56 72 L48 84 M38 50 L37 66 L41 76') + gem('M13 92 L21 78 L28 94 Z', '', 'M21 78 L28 94 L22 93 Z', tones) + gem('M74 95 L83 85 L90 96 Z', '', 'M83 85 L90 96 L83 95.7 Z', tones),
    // Agrietado: sin una aguja y con la punta mellada.
    right + gem('M41 20 L50 38 L59 25 L71 40 L68 88 L50 99 L32 88 L29 36 Z', 'M41 20 L29 36 L32 88 L42 94 L41 44 Z', 'M59 25 L71 40 L68 88 L59 93.6 L60 46 Z', tones) + crack('M50 38 L46 48 L55 56 L47 68 L53 80 M56 54 L64 60'),
    // Entero.
    left + right + gem('M50 5 L71 30 L68 88 L50 99 L32 88 L29 30 Z', 'M50 5 L29 30 L32 88 L42 94 L41 38 Z', 'M50 5 L71 30 L68 88 L59 93.6 L60 38 Z', tones) + `<path d="M41 38 H60" fill="none" stroke="${dark}" stroke-width="1.6"/><path d="M34 34 L36 74" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>`,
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
  mute: ic(`<path d="M4 9.5 H8 L13 5 V19 L8 14.5 H4 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16.5 9.5 L21.5 14.5 M21.5 9.5 L16.5 14.5" ${st(2.4)}/>`),
  knob: ic(`<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 12 L16.4 6.8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`),
  fast: ic(`<path d="M3 6 L11 12 L3 18 Z M12 6 L20 12 L12 18 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`),
  bulb: ic(`<path d="M8.5 15.5 Q5 13 5 9.5 A7 7 0 0 1 19 9.5 Q19 13 15.5 15.5 V18 H8.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 21.3 H14.5" ${st(2.6)}/><path d="M8.6 9 Q9.4 6.6 12 6.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>`),
  info: ic(`<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 11 V17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="7" r="1.8" fill="#fff"/>`),
  flag: ic(`<path d="M6 21 V4" ${st(2.8)}/><path d="M6 5 H18.5 L15.5 9 L18.5 13 H6 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  sliders: ic(`<path d="M3.5 7.5 H20.5 M3.5 16.5 H20.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="9" cy="7.5" r="3.5" fill="#fff" stroke="currentColor" stroke-width="2.6"/><circle cx="15" cy="16.5" r="3.5" fill="#fff" stroke="currentColor" stroke-width="2.6"/>`),
  dice: ic(`<rect x="4" y="4" width="16" height="16" rx="4" ${st(2.2)}/><circle cx="9" cy="9" r="1.5" fill="currentColor"/><circle cx="15" cy="15" r="1.5" fill="currentColor"/><circle cx="15" cy="9" r="1.5" fill="currentColor"/><circle cx="9" cy="15" r="1.5" fill="currentColor"/>`),
  list: ic(`<path d="M5.5 3.5 H18.5 V20.5 H5.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 8.5 H15.5 M8.5 12 H15.5 M8.5 15.5 H12.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`),
  clock: ic(`<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 6.5 V12 L16 14.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  chart: ic(`<path d="M3 21 V15.5 H9 V11 H15 V17 H21 V21 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12.0 1.2 L12.9 3.4 L15.3 3.6 L13.5 5.2 L14.1 7.5 L12.0 6.2 L9.9 7.5 L10.5 5.2 L8.7 3.6 L11.1 3.4 Z" fill="currentColor"/>`),
  trash: ic(`<path d="M5 6.8 H19" ${st(2.8)}/><path d="M9.5 6 V4.2 H14.5 V6" ${st(2.2)}/><path d="M7 9 H17 L16 20 H8 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  eye: ic(`<path d="M2.5 12 Q12 3.5 21.5 12 Q12 20.5 2.5 12 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.6" fill="#fff"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>`),
  turn: ic(`<path d="M5 9 A8 8 0 0 1 19.5 9 M19 15 A8 8 0 0 1 4.5 15" ${st(2.4)}/><path d="M20 4.5 V9.5 H15 M4 19.5 V14.5 H9" ${st(2.4)}/>`),
  // Acciones del tablero.
  sword: ic(`<path d="M9 15 L19.5 4.5 L19.5 8.5 L11 17 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 19 L8.5 15.5 M6.5 13.5 L10.5 17.5" ${st(2.8)}/>`),
  heart: ic(`<path d="M12 20 Q3 13.5 3 8.5 A4.6 4.6 0 0 1 12 7 A4.6 4.6 0 0 1 21 8.5 Q21 13.5 12 20 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`),
  step: ic(`<ellipse cx="8" cy="8" rx="3.2" ry="4.6" fill="currentColor"/><ellipse cx="16" cy="15" rx="3.2" ry="4.6" fill="currentColor"/>`),
  spark: ic(`<path d="M12 2.5 L14.2 9.8 L21.5 12 L14.2 14.2 L12 21.5 L9.8 14.2 L2.5 12 L9.8 9.8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`),
  drop: ic(`<path d="M12 3.5 V15 M7 10.5 L12 15.5 L17 10.5 M5 20 H19" ${st(2.8)}/>`),
  gem: ic(`<path d="M12 2.5 L20 9 L12 21.5 L4 9 Z" fill="currentColor" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 2.5 L15 9 L12 21.5 L9 9 Z" fill="#fff" opacity="0.4"/>`),
  dizzy: ic(`<path d="M6 4 l1.3 3 l3.2 0.4 l-2.4 2.2 l0.7 3.2 L6 11.2 L3.2 12.8 l0.7 -3.2 L1.5 7.4 l3.2 -0.4 Z M17.5 9 l1.2 2.7 l2.9 0.4 l-2.2 2 l0.6 2.9 l-2.5 -1.5 l-2.5 1.5 l0.6 -2.9 l-2.2 -2 l2.9 -0.4 Z" fill="currentColor" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`),
  bag: ic(`<path d="M8 8 Q8 3.5 12 3.5 Q16 3.5 16 8" ${st(2)}/><path d="M5 9 Q12 6.5 19 9 L18 20 Q12 22 6 20 Z" fill="currentColor" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`),
  toBag: ic(`<path d="M12 2.5 V9.5 M8.6 6.6 L12 10 L15.4 6.6" ${st(2.8)}/><path d="M5 13.5 Q12 11 19 13.5 L18 20.5 Q12 22 6 20.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`),
  // Mano que señala (guía y pistas).
  hand: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 34 V12 Q24 6 29 6 Q34 6 34 12 V26 Q35 22 39 22 Q43 22 44 26 Q45 23 48.5 23.5 Q52 24 52.5 28 Q54 26.5 56.5 27.5 Q59 28.5 59 32 V44 Q59 58 44 58 H36 Q28 58 23 51 L12 37 Q9 33 12.5 30.5 Q16 28 19.5 31.5 Z" fill="#fff" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M34 26 V34 M44 27 V35 M52.5 29 V36" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></svg>`,
};

/** Emblema del juego: un cristal con los dos colores. */
export function logoSVG(): string {
  return (
    `<svg viewBox="0 0 120 120" class="logo-gem" aria-hidden="true">` +
    `<path d="M60 8 L94 42 L78 110 L42 110 L26 42 Z" fill="${TEAM_COLORS[0]}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="M60 8 L94 42 L78 110 L60 110 Z" fill="${TEAM_COLORS[1]}"/><path d="M60 8 L94 42 L60 54 L26 42 Z" fill="#fff" opacity="0.55"/>` +
    `<path d="M26 42 L60 54 L42 110 Z" fill="#fff" opacity="0.22"/><path d="M60 8 L94 42 L78 110 L42 110 L26 42 Z" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="M92 12 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" fill="#ffc83d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`
  );
}

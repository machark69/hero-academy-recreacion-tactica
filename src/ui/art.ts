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
export const TEAM_LIGHT = ['#bcdcf8', '#f7c4c0'] as const;
export const TEAM_NAMES = ['Azul', 'Rojo'] as const;
export const ROLE_NAMES: Record<Role, string> = { tank: 'Tanque', ranged: 'Tirador', healer: 'Sanador', mage: 'Mago', elite: 'Élite' };

const o2 = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

// ───────────── Equipos: la forma del marco distingue al equipo, no solo el color ─────────────

/** Contorno del marco en un lienzo de 100 × 100: círculo (Azul), hexágono (Rojo) o tarjeta (sin equipo). */
const FRAME = [
  'M50 5 A45 45 0 1 1 49.9 5 Z',
  'M27 8 L73 8 L97 50 L73 92 L27 92 L3 50 Z',
  'M20 6 H80 Q94 6 94 20 V80 Q94 94 80 94 H20 Q6 94 6 80 V20 Q6 6 20 6 Z',
];

/** Peana de la figura: disco para Azul, losa hexagonal para Rojo. */
export function pedestalSVG(team: 0 | 1): string {
  const c = TEAM_COLORS[team];
  const d = TEAM_DARK[team];
  const top = team === 0 ? 'M8 15 A42 12 0 1 1 92 15 A42 12 0 1 1 8 15 Z' : 'M8 15 L28 3 L72 3 L92 15 L72 27 L28 27 Z';
  const side = team === 0 ? 'M8 15 V23 A42 12 0 0 0 92 23 V15 A42 12 0 0 1 8 15 Z' : 'M8 15 V23 L28 35 L72 35 L92 23 V15 L72 27 L28 27 Z';
  const shine = team === 0 ? '<ellipse cx="42" cy="12" rx="24" ry="5" fill="#fff" opacity="0.35"/>' : '<path d="M24 8 L60 6 L50 12 L20 14 Z" fill="#fff" opacity="0.35"/>';
  return `<svg viewBox="0 0 100 38" class="ped" aria-hidden="true"><path d="${side}" fill="${d}" ${O}/><path d="${top}" fill="${c}" ${O}/>${shine}</svg>`;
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

export const TILE_INFO: Record<Exclude<TileKind, 'plain'>, { name: string; desc: string; more: string; color: string }> = {
  deploy: { name: 'Despliegue', desc: 'Por aquí entran tus figuras.', more: 'Las unidades rivales no pueden pisarla.', color: '#fff4d9' },
  power: { name: 'Fuerza', desc: 'Quien está encima pega más fuerte.', more: '+100 de poder, antes de los porcentajes.', color: '#ff6258' },
  armor: { name: 'Bastión', desc: 'Protege de los golpes.', more: '+20 % de resistencia física.', color: '#3aa8ff' },
  ward: { name: 'Égida', desc: 'Protege de la magia.', more: '+20 % de resistencia mágica.', color: '#b06cff' },
  assault: { name: 'Asedio', desc: 'Tus ataques rompen antes los cristales.', more: '+300 de daño a cristales mientras una unidad tuya esté encima. Se acumula.', color: '#ff9f2e' },
};

const TILE_GLYPH: Record<Exclude<TileKind, 'plain' | 'deploy'>, string> = {
  // Espada clavada en la losa.
  power: `<path d="M50 14 L59 26 L56 66 L44 66 L41 26 Z" fill="#f2f5fa" ${O}/><path d="M50 22 V62" stroke="#c6cfdb" stroke-width="3"/><path d="M30 66 H70" stroke="#ffc83d" stroke-width="9" stroke-linecap="round"/><path d="M30 66 H70" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" transform="translate(0 -4.5)"/><path d="M30 66 H70" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" transform="translate(0 4.5)"/><rect x="45" y="70" width="10" height="16" rx="3" fill="#8a5730" ${O}/>`,
  // Escudo.
  armor: `<path d="M50 14 L80 24 V48 Q80 74 50 88 Q20 74 20 48 V24 Z" fill="#3aa8ff" ${O}/><path d="M50 22 L72 29 V48 Q72 68 50 79 Z" fill="#8fd0ff"/><path d="M50 14 V88" stroke="${INK}" stroke-width="2.4"/>`,
  // Farol mágico.
  ward: `<path d="M50 8 L57 28 L78 30 L62 44 L67 65 L50 53 L33 65 L38 44 L22 30 L43 28 Z" fill="#d7b3ff" ${O}/><circle cx="50" cy="38" r="8" fill="#fff" opacity="0.8"/><path d="M36 76 Q50 68 64 76 Q50 92 36 76 Z" fill="#b06cff" ${O}/>`,
  // Mazo que rompe cristales.
  assault: `<path d="M34 86 L56 42" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M34 86 L56 42" stroke="#b97a45" stroke-width="6.5" stroke-linecap="round"/><rect x="34" y="14" width="46" height="30" rx="8" transform="rotate(26 57 29)" fill="#ff9f2e" ${O}/><rect x="40" y="19" width="12" height="20" rx="4" transform="rotate(26 57 29)" fill="#ffd08a"/><path d="M76 62 l5 8 l9 -2 l-5 8 l5 8 l-9 -2 l-5 8 l-2 -9 l-9 -3 l8 -4 Z" fill="#fff" ${o2}/>`,
};

/** Objeto de una casilla especial. En las de despliegue, una alfombra con flechas del color y la forma del equipo. */
export function tileIcon(kind: TileKind, team: 0 | 1 | null): string {
  if (kind === 'plain') return '';
  if (kind === 'deploy') {
    const t = team ?? 0;
    const c = team === null ? '#fff4d9' : TEAM_COLORS[t];
    const shape = team === 1 ? 'M30 16 L70 16 L92 50 L70 84 L30 84 L8 50 Z' : 'M50 10 A40 40 0 1 1 49.9 10 Z';
    // Flechas hacia el campo de batalla: el tablero ya gira la casilla entera según la orientación.
    return (
      `<svg viewBox="0 0 100 100" class="tobj deploy"><path d="${shape}" fill="${c}" opacity="0.5"/><path d="${shape}" fill="none" stroke="${c}" stroke-width="6" stroke-dasharray="10 8" stroke-linecap="round"/>` +
      `<g class="dep-arrow"><path d="M38 34 L54 50 L38 66 M54 34 L70 50 L54 66" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/><path d="M38 34 L54 50 L38 66 M54 34 L70 50 L54 66" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
    );
  }
  return `<svg viewBox="0 0 100 100" class="tobj ${kind}">${TILE_GLYPH[kind]}</svg>`;
}

// ───────────── Cristales ─────────────

/** Fase del cristal: 3 entero y brillante · 2 agrietado · 1 muy dañado · 0 roto. La vida se lee sin cifras. */
export const crystalPhase = (frac: number): 0 | 1 | 2 | 3 => (frac <= 0 ? 0 : frac < 0.34 ? 1 : frac < 0.67 ? 2 : 3);

export function crystalSVG(team: 0 | 1, hpFrac: number): string {
  const c = TEAM_COLORS[team];
  const dark = TEAM_DARK[team];
  const light = TEAM_LIGHT[team];
  const ph = crystalPhase(hpFrac);
  const rock = `<path d="M16 100 Q14 88 30 86 L70 86 Q86 88 84 100 Q50 110 16 100 Z" fill="#8d7f8f" ${O}/>`;
  if (ph === 0) {
    return (
      `<svg viewBox="0 0 100 116" class="cry ph0" aria-hidden="true">${rock}` +
      `<path d="M30 90 L36 66 L46 78 L52 60 L60 80 L68 70 L72 90 Z" fill="#6f647a" ${O}/><path d="M40 88 L45 76 L51 88 Z" fill="${c}" opacity="0.55"/>` +
      `<path d="M12 96 l8 -7 l4 9 Z M80 92 l9 -3 l-2 9 Z" fill="${c}" ${o2} opacity="0.7"/></svg>`
    );
  }
  const body = ph === 1 ? 'M50 22 L70 44 L62 92 L38 92 L30 50 L40 44 Z' : 'M50 8 L74 36 L64 92 L36 92 L26 36 Z';
  const top = ph === 1 ? 'M50 22 L70 44 L50 52 L40 44 Z' : 'M50 8 L74 36 L50 46 L26 36 Z';
  const mid = ph === 1 ? 52 : 46;
  const crack1 = ph <= 2 ? `<path d="M46 ${mid - 10} L53 ${mid + 6} L45 ${mid + 18} L55 ${mid + 32}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  const crack2 = ph === 1 ? `<path d="M60 48 L57 62 L64 72 M36 60 L41 72 L37 84" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 84 l9 -5 l2 10 Z" fill="${c}" ${o2}/>` : '';
  const side = ph === 3 ? `<path d="M22 92 L18 66 L28 56 L36 68 L34 92 Z" fill="${c}" ${O}/><path d="M66 92 L66 72 L75 62 L82 72 L78 92 Z" fill="${dark}" ${O}/>` : ph === 2 ? `<path d="M66 92 L66 72 L75 62 L82 72 L78 92 Z" fill="${dark}" ${O}/>` : '';
  const spark = ph === 3 ? `<path class="c-spark" d="M62 16 l2.4 6 l6 2.4 l-6 2.4 l-2.4 6 l-2.4 -6 l-6 -2.4 l6 -2.4 Z" fill="#fff"/>` : '';
  return (
    `<svg viewBox="0 0 100 116" class="cry ph${ph}" aria-hidden="true">` +
    `<ellipse class="c-halo" cx="50" cy="58" rx="46" ry="50" fill="${c}" opacity="${ph === 3 ? 0.28 : ph === 2 ? 0.14 : 0.05}"/>${rock}${side}` +
    `<path d="${body}" fill="${ph === 1 ? dark : c}" ${O}/><path d="${top}" fill="${light}"/>` +
    `<path d="M50 ${mid} L${ph === 1 ? 62 : 64} 92 L${ph === 1 ? 70 : 74} ${ph === 1 ? 44 : 36} Z" fill="${dark}" opacity="0.55"/>` +
    `<path d="M${ph === 1 ? 40 : 26} ${ph === 1 ? 44 : 36} L50 ${mid} L${ph === 1 ? 44 : 42} 92 L${ph === 1 ? 38 : 36} 92 Z" fill="#fff" opacity="${ph === 3 ? 0.4 : 0.2}"/>` +
    `<path d="${body}" fill="none" ${O}/>${crack1}${crack2}${spark}</svg>`
  );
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
  gem: ic(`<path d="M12 2.5 L20 9 L12 21.5 L4 9 Z" fill="currentColor" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M12 2.5 L15 9 L12 21.5 L9 9 Z" fill="#fff" opacity="0.4"/>`),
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

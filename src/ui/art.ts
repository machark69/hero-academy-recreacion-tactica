// Arte procedural original (SVG). Estilo "pegatina": formas planas con contorno grueso.
import { itemDef, unitDef } from '../engine';
import type { ItemDef, Role, TileKind } from '../engine';

interface Palette {
  skin: string;
  armor: string;
  cloth: string;
  accent: string;
  dark: string;
  bg1: string;
  bg2: string;
}

export const PALETTES: Record<string, Palette> = {
  alba: { skin: '#f3cfa8', armor: '#e2b54c', cloth: '#f7eedb', accent: '#c0392b', dark: '#4a3210', bg1: '#5a4413', bg2: '#2a1f0a' },
  marea: { skin: '#86d8cd', armor: '#1f7a94', cloth: '#2bb3a3', accent: '#f4fbf9', dark: '#06303d', bg1: '#0f4a5a', bg2: '#062731' },
  forja: { skin: '#d39a6a', armor: '#a4643c', cloth: '#56606c', accent: '#ffb347', dark: '#2a1d14', bg1: '#5b3420', bg2: '#2a170d' },
  espinas: { skin: '#a5cc72', armor: '#7a5a33', cloth: '#3f7a3a', accent: '#c58cff', dark: '#1f2c16', bg1: '#2f4a1d', bg2: '#16240d' },
};

export const TEAM_COLORS = ['#4cc9f0', '#ff6b6b'] as const;
export const TEAM_NAMES = ['Azul', 'Rojo'] as const;

const O = 'stroke="#141018" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const o2 = 'stroke="#141018" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';

const shoulders = (fill: string, wide = 0) =>
  `<path d="M${16 - wide} 100 C${16 - wide} 74 ${31 - wide / 2} 63 50 63 C${69 + wide / 2} 63 ${84 + wide} 74 ${84 + wide} 100 Z" fill="${fill}" ${O}/>`;
const head = (fill: string, cy = 43, r = 15) => `<circle cx="50" cy="${cy}" r="${r}" fill="${fill}" ${O}/>`;
const eyes = (cy = 45, color = '#141018', dx = 6) =>
  `<ellipse cx="${50 - dx}" cy="${cy}" rx="2.2" ry="2.8" fill="${color}"/><ellipse cx="${50 + dx}" cy="${cy}" rx="2.2" ry="2.8" fill="${color}"/>`;
const glowEyes = (cy = 45, color = '#ffd36b', dx = 6) =>
  `<ellipse cx="${50 - dx}" cy="${cy}" rx="3" ry="2.2" fill="${color}"/><ellipse cx="${50 + dx}" cy="${cy}" rx="3" ry="2.2" fill="${color}"/>`;

/** Dibujo del personaje (busto) por unidad. */
const FIGURES: Record<string, (p: Palette) => string> = {
  // ── Orden del Alba ──
  alba_guardian: (p) =>
    shoulders(p.armor, 4) +
    `<path d="M33 48 Q33 26 50 25 Q67 26 67 48 L67 56 Q50 62 33 56 Z" fill="${p.armor}" ${O}/>` +
    `<rect x="38" y="42" width="24" height="5" rx="2" fill="#141018"/>` +
    `<path d="M50 25 Q58 14 66 16 Q60 20 56 27" fill="${p.accent}" ${o2}/>` +
    `<path d="M14 66 L38 66 L38 84 Q26 96 14 84 Z" fill="${p.cloth}" ${O}/><circle cx="26" cy="77" r="5" fill="${p.armor}" ${o2}/>`,
  alba_ballestera: (p) =>
    shoulders(p.cloth) +
    `<path d="M30 52 Q30 24 50 23 Q70 24 70 52 Q62 44 50 44 Q38 44 30 52 Z" fill="#7a5a2a" ${O}/>` +
    head(p.skin, 47, 12) + eyes(48) +
    `<path d="M30 46 Q30 26 50 25 Q70 26 70 46" fill="none" ${o2}/>` +
    `<path d="M18 80 L82 80" stroke="#5a3d12" stroke-width="6" stroke-linecap="round"/><path d="M24 70 Q50 92 76 70" fill="none" stroke="#141018" stroke-width="3"/><path d="M50 72 L50 90" stroke="${p.armor}" stroke-width="4"/>`,
  alba_clariga: (p) =>
    shoulders(p.cloth) +
    `<path d="M32 60 Q28 30 50 26 Q72 30 68 60 Q60 52 50 52 Q40 52 32 60 Z" fill="#ffffff" ${O}/>` +
    head(p.skin, 45, 12) + eyes(46) +
    `<circle cx="50" cy="28" r="6" fill="${p.armor}" ${o2}/><path d="M50 18 L50 22 M41 21 L44 24 M59 21 L56 24" stroke="${p.armor}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M80 100 L80 62" stroke="#7a5a2a" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="58" r="7" fill="${p.armor}" ${o2}/>`,
  alba_heraldo: (p) =>
    shoulders('#3d6fb0') +
    head(p.skin, 46, 13) + eyes(47) +
    `<path d="M34 40 Q36 26 50 26 Q66 26 68 40 Z" fill="#3d6fb0" ${O}/><path d="M64 30 Q76 18 82 22 Q74 26 68 34" fill="${p.cloth}" ${o2}/>` +
    `<path d="M18 86 L36 76 L36 90 Z" fill="${p.armor}" ${O}/><path d="M36 83 L52 83" stroke="${p.armor}" stroke-width="5"/>` +
    `<path d="M74 58 L66 72 L74 72 L66 88" fill="none" stroke="#ffe066" stroke-width="4" stroke-linejoin="round"/>`,
  alba_paladina: (p) =>
    `<circle cx="50" cy="40" r="25" fill="none" stroke="#ffe8a3" stroke-width="4" opacity="0.9"/>` +
    shoulders(p.armor, 5) +
    head(p.skin, 46, 13) + eyes(47) +
    `<path d="M36 44 Q36 28 50 27 Q64 28 64 44 L60 40 Q50 36 40 40 Z" fill="${p.armor}" ${O}/>` +
    `<path d="M36 36 Q22 28 20 18 Q30 24 38 30 Z" fill="#ffffff" ${o2}/><path d="M64 36 Q78 28 80 18 Q70 24 62 30 Z" fill="#ffffff" ${o2}/>` +
    `<path d="M50 70 L50 92 M42 78 L58 78" stroke="${p.accent}" stroke-width="5" stroke-linecap="round"/>`,

  // ── Marea Abisal ──
  marea_coloso: (p) =>
    shoulders('#e76f51', 6) +
    `<path d="M30 52 Q28 26 50 24 Q72 26 70 52 Z" fill="#f4a261" ${O}/>` +
    `<path d="M34 30 L26 14 M44 25 L42 8 M56 25 L60 9 M66 31 L76 16" stroke="#e76f51" stroke-width="5" stroke-linecap="round"/>` +
    head(p.skin, 50, 11) + glowEyes(50, '#e9fffb') +
    `<circle cx="28" cy="80" r="4" fill="#f4a261"/><circle cx="70" cy="84" r="5" fill="#f4a261"/>`,
  marea_arponera: (p) =>
    shoulders(p.armor) +
    head(p.skin, 45, 14) + eyes(46) +
    `<path d="M35 42 L22 34 L32 48 Z M65 42 L78 34 L68 48 Z" fill="${p.cloth}" ${o2}/>` +
    `<path d="M36 36 Q40 24 50 24 Q62 24 66 36 Q56 30 50 32 Q42 30 36 36 Z" fill="${p.dark}" ${o2}/>` +
    `<path d="M14 96 L84 22" stroke="#d9d4c7" stroke-width="4" stroke-linecap="round"/><path d="M84 22 L74 24 L82 32 Z" fill="#d9d4c7" ${o2}/>`,
  marea_sirena: (p) =>
    shoulders(p.cloth) +
    `<path d="M32 70 Q24 40 34 30 Q50 18 66 30 Q76 40 68 70 Q60 56 50 56 Q40 56 32 70 Z" fill="#7b5ea7" ${O}/>` +
    head(p.skin, 45, 13) + eyes(46) +
    `<path d="M38 30 L42 20 L46 28 L50 18 L54 28 L58 20 L62 30 Z" fill="${p.accent}" ${o2}/>` +
    `<circle cx="50" cy="78" r="6" fill="${p.accent}" ${o2}/>`,
  marea_hechicera: (p) =>
    shoulders(p.dark) +
    `<path d="M30 60 Q28 26 50 22 Q72 26 70 60 Q62 50 50 50 Q38 50 30 60 Z" fill="#14506a" ${O}/>` +
    head(p.skin, 45, 11) + glowEyes(46, '#7ffcff', 5) +
    `<path d="M33 58 Q30 70 36 76 M41 56 Q40 70 44 78 M59 56 Q60 70 56 78 M67 58 Q70 70 64 76" fill="none" stroke="#14506a" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="78" cy="74" r="9" fill="#7ffcff" opacity="0.9" ${o2}/>`,
  marea_leviatan: () =>
    shoulders('#3b5b7a', 6) +
    `<path d="M24 64 Q22 30 50 20 Q78 30 76 64 Q50 72 24 64 Z" fill="#5c87ad" ${O}/>` +
    `<path d="M50 20 L58 6 L62 24 Z" fill="#5c87ad" ${O}/>` +
    `<path d="M30 54 Q50 64 70 54 Q50 58 30 54 Z" fill="#ffffff" ${o2}/>` +
    `<path d="M33 55 L36 59 L39 56 L42 60 L45 57 L48 61 L51 57 L54 61 L57 57 L60 60 L63 56 L66 59" fill="none" stroke="#141018" stroke-width="1.5"/>` +
    `<circle cx="37" cy="40" r="4" fill="#ffffff" ${o2}/><circle cx="63" cy="40" r="4" fill="#ffffff" ${o2}/><circle cx="37" cy="40" r="1.6" fill="#141018"/><circle cx="63" cy="40" r="1.6" fill="#141018"/>`,

  // ── Forja de Bronce ──
  forja_automata: (p) =>
    shoulders(p.cloth, 7) +
    `<rect x="31" y="25" width="38" height="36" rx="7" fill="${p.armor}" ${O}/>` +
    `<rect x="36" y="38" width="28" height="7" rx="3" fill="#141018"/><rect x="39" y="40" width="22" height="3" rx="1.5" fill="${p.accent}"/>` +
    `<circle cx="36" cy="30" r="1.8" fill="#141018"/><circle cx="64" cy="30" r="1.8" fill="#141018"/><circle cx="36" cy="56" r="1.8" fill="#141018"/><circle cx="64" cy="56" r="1.8" fill="#141018"/>` +
    `<path d="M50 25 L50 16" stroke="#141018" stroke-width="3"/><circle cx="50" cy="14" r="4" fill="${p.accent}" ${o2}/>`,
  forja_mosquetera: (p) =>
    shoulders(p.cloth) +
    head(p.skin, 47, 13) +
    `<circle cx="44" cy="46" r="5" fill="#ffd27a" ${o2}/><circle cx="56" cy="46" r="5" fill="#ffd27a" ${o2}/>` +
    `<path d="M26 36 Q50 22 74 36 Q66 28 50 27 Q34 28 26 36 Z" fill="${p.dark}" ${O}/><path d="M34 33 Q50 14 66 33 Z" fill="${p.dark}" ${O}/>` +
    `<path d="M16 92 L86 56" stroke="#5a3d22" stroke-width="6" stroke-linecap="round"/><path d="M60 69 L86 56" stroke="#9aa3ad" stroke-width="4" stroke-linecap="round"/>`,
  forja_mecanica: (p) =>
    shoulders('#3f7fa0') +
    head(p.skin, 46, 13) + eyes(48) +
    `<path d="M36 40 Q38 28 50 28 Q62 28 64 40 Z" fill="${p.accent}" ${O}/>` +
    `<circle cx="43" cy="36" r="4.5" fill="#9ee7ff" ${o2}/><circle cx="57" cy="36" r="4.5" fill="#9ee7ff" ${o2}/>` +
    `<path d="M72 96 L80 66" stroke="#9aa3ad" stroke-width="6" stroke-linecap="round"/><path d="M74 66 Q80 56 88 62 L84 66 L80 64 Z" fill="#9aa3ad" ${o2}/>`,
  forja_morterista: (p) =>
    shoulders(p.armor) +
    head(p.skin, 47, 13) + eyes(48) +
    `<path d="M34 44 Q34 28 50 27 Q66 28 66 44 Z" fill="${p.cloth}" ${O}/><path d="M34 44 L66 44" stroke="#141018" stroke-width="3"/>` +
    `<path d="M58 78 L84 52 L92 60 L66 86 Z" fill="#4a4e57" ${O}/><ellipse cx="88" cy="56" rx="5" ry="6" transform="rotate(45 88 56)" fill="#141018"/>` +
    `<circle cx="22" cy="80" r="7" fill="#2b2b2b" ${o2}/><path d="M24 72 Q28 66 32 68" stroke="${p.accent}" stroke-width="2.5" fill="none"/>`,
  forja_coloso: (p) =>
    `<path d="M70 18 Q74 8 82 10 Q78 4 70 6 Q62 8 66 16" fill="#cfd6dd" opacity="0.85"/>` +
    `<rect x="64" y="14" width="9" height="18" fill="#4a4e57" ${o2}/>` +
    `<path d="M10 100 Q10 64 26 58 L74 58 Q90 64 90 100 Z" fill="${p.armor}" ${O}/>` +
    `<rect x="26" y="22" width="48" height="44" rx="12" fill="${p.armor}" ${O}/>` +
    `<rect x="34" y="40" width="32" height="14" rx="3" fill="#141018"/>` +
    `<path d="M38 42 L38 52 M45 42 L45 52 M52 42 L52 52 M59 42 L59 52" stroke="${p.accent}" stroke-width="3"/>` +
    glowEyes(32, p.accent, 9),

  // ── Círculo de Espinas ──
  espinas_bestia: (p) =>
    shoulders(p.cloth, 7) +
    `<circle cx="50" cy="44" r="19" fill="${p.cloth}" ${O}/>` +
    `<path d="M33 36 L22 22 L37 30 M67 36 L78 22 L63 30 M42 27 L40 14 L48 25 M58 27 L62 14 L53 25" fill="${p.armor}" ${o2}/>` +
    glowEyes(45, '#ff5d5d', 7) +
    `<path d="M40 54 L44 51 L48 54 L52 51 L56 54 L60 51" fill="none" stroke="#141018" stroke-width="2"/>` +
    `<path d="M22 76 L16 72 M30 84 L24 86 M76 78 L84 74 M70 88 L78 90" stroke="${p.armor}" stroke-width="3" stroke-linecap="round"/>`,
  espinas_cazadora: (p) =>
    shoulders('#5f7f2f') +
    `<path d="M30 54 Q28 24 50 20 Q72 24 70 54 Q62 46 50 46 Q38 46 30 54 Z" fill="${p.cloth}" ${O}/>` +
    head(p.skin, 48, 12) + eyes(49) +
    `<path d="M50 20 Q64 10 72 14 Q62 18 56 24 Z" fill="#8fd14f" ${o2}/>` +
    `<path d="M80 54 Q94 76 80 98" fill="none" stroke="#7a5a33" stroke-width="5" stroke-linecap="round"/><path d="M80 54 L80 98" stroke="#ece7d4" stroke-width="1.5"/>`,
  espinas_druida: (p) =>
    shoulders('#6b4f9e') +
    head(p.skin, 47, 13) + eyes(48) +
    `<path d="M40 36 L34 22 L28 24 M34 22 L36 14 M60 36 L66 22 L72 24 M66 22 L64 14" fill="none" stroke="${p.armor}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M38 38 Q50 30 62 38" fill="none" stroke="#3f7a3a" stroke-width="4"/>` +
    `<circle cx="50" cy="78" r="6" fill="#ff9ec7" ${o2}/><circle cx="50" cy="78" r="2.5" fill="#ffe066"/>`,
  espinas_micomante: (p) =>
    shoulders(p.dark) +
    head(p.skin, 50, 12) + glowEyes(51, p.accent, 5) +
    `<path d="M22 44 Q22 18 50 16 Q78 18 78 44 Q64 38 50 38 Q36 38 22 44 Z" fill="#9b4dca" ${O}/>` +
    `<circle cx="38" cy="28" r="4" fill="#f4e9ff"/><circle cx="56" cy="23" r="3" fill="#f4e9ff"/><circle cx="66" cy="33" r="3.5" fill="#f4e9ff"/>` +
    `<circle cx="22" cy="80" r="4" fill="${p.accent}" opacity="0.8"/><circle cx="78" cy="74" r="3" fill="${p.accent}" opacity="0.8"/><circle cx="84" cy="86" r="2.5" fill="${p.accent}" opacity="0.8"/>`,
  espinas_fiera: () =>
    shoulders('#5b4a3a', 6) +
    `<path d="M28 30 L34 10 L44 26 Z M72 30 L66 10 L56 26 Z" fill="#7d6a58" ${O}/>` +
    `<path d="M26 46 Q26 24 50 22 Q74 24 74 46 Q74 60 50 70 Q26 60 26 46 Z" fill="#7d6a58" ${O}/>` +
    `<path d="M40 52 Q50 50 60 52 L56 62 Q50 66 44 62 Z" fill="#e8dccb" ${o2}/><ellipse cx="50" cy="53" rx="4" ry="3" fill="#141018"/>` +
    glowEyes(42, '#ffd166', 9),
};

const ROLE_BADGE: Record<Role, string> = {
  tank: '<path d="M12 6 L20 9 L20 15 Q20 21 12 24 Q4 21 4 15 L4 9 Z" fill="#cfe3ff" stroke="#141018" stroke-width="2"/>',
  ranged: '<path d="M5 22 L19 8 M13 8 L19 8 L19 14" fill="none" stroke="#ffe6a6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  healer: '<path d="M9 4 H15 V9 H20 V15 H15 V20 H9 V15 H4 V9 H9 Z" fill="#8ff0a4" stroke="#141018" stroke-width="1.6"/>',
  mage: '<path d="M12 3 L14.6 9.4 L21 10 L16 14.2 L17.6 21 L12 17.4 L6.4 21 L8 14.2 L3 10 L9.4 9.4 Z" fill="#d9a6ff" stroke="#141018" stroke-width="1.5"/>',
  elite: '<path d="M4 18 L5 7 L9.5 12 L12 5 L14.5 12 L19 7 L20 18 Z" fill="#ffd34d" stroke="#141018" stroke-width="1.6"/>',
};

export const ROLE_NAMES: Record<Role, string> = { tank: 'Tanque', ranged: 'Tirador', healer: 'Sanador', mage: 'Mago', elite: 'Élite' };

let uid = 0;

/** Ficha circular de unidad. `team` decide el aro (azul/rojo). */
export function unitSVG(defId: string, team: 0 | 1 | null, opts: { badge?: boolean } = {}): string {
  const d = unitDef(defId);
  const p = PALETTES[d.faction];
  const ring = team === null ? '#e8e2d0' : TEAM_COLORS[team];
  const gid = `g-${d.faction}-${++uid}`;
  const cid = `c-${uid}`;
  const badge = opts.badge === false ? '' : `<g transform="translate(70 70)"><circle cx="12" cy="12" r="13" fill="#141018" stroke="${ring}" stroke-width="2.5"/>${ROLE_BADGE[d.role]}</g>`;
  return (
    `<svg viewBox="0 0 100 100" class="tok" aria-hidden="true">` +
    `<defs><radialGradient id="${gid}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></radialGradient>` +
    `<clipPath id="${cid}"><circle cx="50" cy="50" r="44"/></clipPath></defs>` +
    `<circle cx="50" cy="50" r="46" fill="url(#${gid})"/>` +
    `<g clip-path="url(#${cid})">${FIGURES[defId](p)}</g>` +
    `<circle cx="50" cy="50" r="45" fill="none" stroke="${ring}" stroke-width="6"/>` +
    `<circle cx="50" cy="50" r="48.5" fill="none" stroke="#141018" stroke-width="2.5"/>` +
    badge +
    `</svg>`
  );
}

// ───────────── Ítems ─────────────

function itemGlyph(item: ItemDef, p: Palette): string {
  const f = item.faction;
  switch (item.kind) {
    case 'equip':
      switch (item.slot) {
        case 'armor':
          return `<path d="M16 14 L26 10 Q32 16 38 10 L48 14 L46 30 L42 32 L42 52 Q32 56 22 52 L22 32 L18 30 Z" fill="${p.armor}" ${o2}/><path d="M32 22 L32 50" stroke="#141018" stroke-width="2"/>`;
        case 'weapon':
          if (f === 'marea') return `<path d="M32 58 L32 16" stroke="#e9e4d4" stroke-width="4" stroke-linecap="round"/><path d="M20 10 L20 22 Q32 30 44 22 L44 10 M32 6 L32 22" fill="none" stroke="#e9e4d4" stroke-width="4" stroke-linecap="round"/>`;
          if (f === 'forja') return `<path d="M30 58 L36 22" stroke="#7a5a33" stroke-width="5" stroke-linecap="round"/><rect x="20" y="10" width="28" height="14" rx="3" transform="rotate(10 34 17)" fill="#9aa3ad" ${o2}/>`;
          if (f === 'espinas') return `<path d="M22 10 Q50 20 40 56 Q36 34 22 10 Z" fill="#f4efe1" ${o2}/>`;
          return `<path d="M32 6 L38 14 L36 42 L28 42 L26 14 Z" fill="#e9eef5" ${o2}/><path d="M20 42 L44 42" stroke="${p.armor}" stroke-width="5" stroke-linecap="round"/><path d="M32 44 L32 56" stroke="#7a5a2a" stroke-width="5" stroke-linecap="round"/>`;
        case 'ward':
          if (f === 'marea') return `<circle cx="32" cy="32" r="14" fill="#2b2140" ${o2}/><circle cx="27" cy="27" r="4" fill="#ffffff" opacity="0.7"/>`;
          if (f === 'espinas') return `<path d="M20 12 Q32 30 44 12" fill="none" stroke="#7a5a33" stroke-width="3"/><path d="M32 22 L42 34 L32 52 L22 34 Z" fill="#8fd14f" ${o2}/>`;
          return `<path d="M16 36 Q16 12 32 11 Q48 12 48 36 L48 44 L16 44 Z" fill="${p.armor}" ${o2}/><rect x="22" y="28" width="20" height="5" rx="2" fill="#141018"/>`;
        case 'boots':
          return `<circle cx="32" cy="32" r="13" fill="#9aa3ad" ${o2}/><circle cx="32" cy="32" r="5" fill="#141018"/>` +
            [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="29" y="12" width="6" height="8" fill="#9aa3ad" stroke="#141018" stroke-width="1.6" transform="rotate(${a} 32 32)"/>`).join('');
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
      return `<path d="M32 54 L10 26 Q32 4 54 26 Z" fill="#ffd6e0" ${o2}/><path d="M32 54 L20 18 M32 54 L32 12 M32 54 L44 18" stroke="#141018" stroke-width="1.8"/>`;
  }
}

export function itemSVG(itemId: string): string {
  const item = itemDef(itemId);
  const p = PALETTES[item.faction];
  return `<svg viewBox="0 0 64 64" class="itm" aria-hidden="true">${itemGlyph(item, p)}</svg>`;
}

export function tileSVG(defId: string): string {
  return defId.includes('_') && FIGURES[defId] ? unitSVG(defId, null) : itemSVG(defId);
}

// ───────────── Casillas especiales ─────────────

export const TILE_INFO: Record<Exclude<TileKind, 'plain'>, { name: string; desc: string; color: string }> = {
  deploy: { name: 'Despliegue', desc: 'Aquí entran tus unidades desde la mano. Las unidades rivales no pueden pisarla.', color: '#e8e2d0' },
  power: { name: 'Fuerza', desc: '+100 de poder a la unidad que esté encima (antes de los porcentajes).', color: '#ff6b5e' },
  armor: { name: 'Bastión', desc: '+20 % de resistencia física.', color: '#5aa9ff' },
  ward: { name: 'Égida', desc: '+20 % de resistencia mágica.', color: '#b78bff' },
  assault: { name: 'Asedio', desc: 'Mientras una unidad tuya esté encima, todos tus ataques contra cristales hacen +300 (se acumula).', color: '#ffb347' },
};

export function tileIcon(kind: TileKind, team: 0 | 1 | null): string {
  switch (kind) {
    case 'power':
      return `<svg viewBox="0 0 40 40"><path d="M20 4 L24 9 L23 26 L17 26 L16 9 Z" fill="#ff8a7a"/><path d="M11 26 H29" stroke="#ff8a7a" stroke-width="4" stroke-linecap="round"/><path d="M20 28 V36" stroke="#ff8a7a" stroke-width="4" stroke-linecap="round"/></svg>`;
    case 'armor':
      return `<svg viewBox="0 0 40 40"><path d="M20 4 L33 9 L33 19 Q33 30 20 36 Q7 30 7 19 L7 9 Z" fill="none" stroke="#7cbcff" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
    case 'ward':
      return `<svg viewBox="0 0 40 40"><path d="M4 20 Q20 4 36 20 Q20 36 4 20 Z" fill="none" stroke="#c9a6ff" stroke-width="3.5"/><circle cx="20" cy="20" r="5" fill="#c9a6ff"/></svg>`;
    case 'assault':
      return `<svg viewBox="0 0 40 40"><path d="M20 3 L30 14 L20 37 L10 14 Z" fill="none" stroke="#ffc46b" stroke-width="3.5" stroke-linejoin="round"/><path d="M14 18 L20 22 L17 27 L23 31" fill="none" stroke="#ffc46b" stroke-width="2.5"/></svg>`;
    case 'deploy': {
      const c = team === null ? '#e8e2d0' : TEAM_COLORS[team];
      return `<svg viewBox="0 0 40 40"><path d="M10 26 L20 16 L30 26 M10 34 L20 24 L30 34" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${team === 1 ? -90 : 90} 20 24) translate(0 -4)"/></svg>`;
    }
    default:
      return '';
  }
}

// ───────────── Cristales ─────────────

export function crystalSVG(team: 0 | 1, hpFrac: number): string {
  const c = TEAM_COLORS[team];
  const dark = team === 0 ? '#145c80' : '#8a2131';
  if (hpFrac <= 0) {
    return `<svg viewBox="0 0 100 100" class="cry broken"><path d="M22 86 L34 62 L44 78 L52 58 L62 80 L72 66 L80 86 Z" fill="#4b4b5a" stroke="#141018" stroke-width="3" stroke-linejoin="round"/><path d="M38 84 L44 70 L50 84 Z" fill="${c}" opacity="0.5"/></svg>`;
  }
  const cracks = hpFrac < 0.66 ? `<path d="M44 30 L52 44 L46 54 L56 66" fill="none" stroke="#141018" stroke-width="2.4" stroke-linecap="round"/>` : '';
  const cracks2 = hpFrac < 0.33 ? `<path d="M60 26 L56 40 L64 50 M36 52 L42 62 L38 74" fill="none" stroke="#141018" stroke-width="2.4" stroke-linecap="round"/>` : '';
  return (
    `<svg viewBox="0 0 100 100" class="cry">` +
    `<ellipse cx="50" cy="88" rx="26" ry="7" fill="#000" opacity="0.35"/>` +
    `<path d="M50 6 L74 32 L64 86 L36 86 L26 32 Z" fill="${dark}" stroke="#141018" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M50 6 L74 32 L50 40 Z" fill="${c}"/><path d="M50 6 L26 32 L50 40 Z" fill="#ffffff" opacity="0.85"/>` +
    `<path d="M26 32 L50 40 L36 86 Z" fill="${c}" opacity="0.75"/><path d="M74 32 L50 40 L64 86 Z" fill="${dark}" opacity="0.6"/>` +
    `<path d="M50 40 L36 86 L64 86 Z" fill="${c}" opacity="0.95"/>` +
    `<path d="M50 6 L74 32 L64 86 L36 86 L26 32 Z" fill="none" stroke="#141018" stroke-width="3.5" stroke-linejoin="round"/>` +
    cracks + cracks2 +
    `</svg>`
  );
}

/** Emblema del juego (logo original). */
export function logoSVG(): string {
  return (
    `<svg viewBox="0 0 120 120" class="logo-gem" aria-hidden="true">` +
    `<defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4cc9f0"/><stop offset="1" stop-color="#7b5cff"/></linearGradient>` +
    `<linearGradient id="lg2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#ffb347"/></linearGradient></defs>` +
    `<path d="M60 6 L92 40 L78 112 L42 112 L28 40 Z" fill="#141018"/>` +
    `<path d="M60 10 L60 108 L44 108 L32 42 Z" fill="url(#lg1)"/><path d="M60 10 L60 108 L76 108 L88 42 Z" fill="url(#lg2)"/>` +
    `<path d="M60 10 L88 42 L60 52 L32 42 Z" fill="#ffffff" opacity="0.35"/>` +
    `<path d="M60 6 L92 40 L78 112 L42 112 L28 40 Z" fill="none" stroke="#141018" stroke-width="5" stroke-linejoin="round"/>` +
    `</svg>`
  );
}

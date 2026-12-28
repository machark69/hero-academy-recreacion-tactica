// Círculo de Espinas: zarza, piel, corteza y seta. Cada figura tiene su verde (o su violeta) y un objeto.
import { C, F, fine, FIST, type Fig, G, gear, L, LINE, M, type Mat, P, ROD } from './fig-kit';

const BARK: Mat = ['#8a6a3f', '#6b4c2c', '#46301b'];
const WOOD = '#5e4226';
const WOOD_HI = '#94713f';
const AMBER: Mat = ['#ffe08a', '#f0a52c', '#a85f0e'];
const MOSS: Mat = ['#8da04a', '#64793a', '#3d5128'];
const CAPE: Mat = ['#3f8a4c', '#3f8a4c', '#245a33'];
const FUR: Mat = ['#b9542a', '#b9542a', '#7e321a'];
const CREAM: Mat = ['#ecdcc0', '#ecdcc0', '#bda483'];
const PINE: Mat = ['#24594c', '#24594c', '#143a33'];
const BEARD: Mat = ['#b4bcc2', '#b4bcc2', '#7f8a94'];
const CAP: Mat = ['#6a4a8c', '#4c3269', '#2f1e45'];
const PALE: Mat = ['#d3c6de', '#d3c6de', '#9a88ad'];
const HIDE: Mat = ['#2f4138', '#2f4138', '#19251f'];
const FELL: Mat = ['#50685a', '#374b40', '#1f2e27'];
const QUILL: Mat = ['#a3b09a', '#a3b09a', '#66735f'];

/** Espina clavada en `x, y`, girada `r` grados y de tamaño `k`. */
const thorn = (x: number, y: number, r: number, k = 1, m = M.bone) => {
  const a = (r * Math.PI) / 180;
  const at = (dx: number, dy: number) => `${(x + (dx * Math.cos(a) - dy * Math.sin(a)) * k).toFixed(1)} ${(y + (dx * Math.sin(a) + dy * Math.cos(a)) * k).toFixed(1)}`;
  return P(`M${at(-3.4, 1)}L${at(0.6, -10.5)}L${at(3.4, 1)}Z`, m);
};
/** Botas de cuero vendadas. */
const boots = (m = M.leather) =>
  P(fine('M40 76L39.5 97L36 100.5L35 104H49V77ZM51 77V104H65L64 100.5L60.5 97L60 76Z', 'M37 77L36.6 97L33.4 100.4L32.5 104H48V77ZM52 77V104H67.5L66.6 100.4L63.4 97L63 77Z'), m) +
  L(fine('M40 84L48.6 87M40 90L48.6 93M51.4 87L60 84M51.4 93L60 90', 'M37.4 88L47.4 92M52.6 92L62.6 88'), m[2], 1.4);

export const ESPINAS: Record<string, Fig> = {
  espinas_bestia: {
    size: 1.04,
    flat: true,
    gesture: { kind: 'rot', amount: -7, ms: 520 },
    back: (s) => thorn(40, 30, -4, 1.1) + thorn(26, 34, -30, 1.2) + thorn(15, 47, -58, 1.1) + thorn(10, 63, -84, 1.1) + (s ? thorn(13, 79, -108, 0.9) : ''),
    body: (s) =>
      P('M30 86L27 97L20 104L28 102L33 104H46L45 88Z', BARK) +
      P('M22 40L24 35L31 33L36 28L43 30L50 27L56 32L70 41L77 55L79 72L74 86L64 95L52 95L46 99L40 95L29 97L25 91L17 89L16 81L9 76L12 69L8 61L13 56L12 49Z', MOSS) +
      ROD('M15 57Q34 48 56 62T76 76', WOOD, 3.6, WOOD_HI) + ROD('M21 84Q31 70 50 79T72 88', WOOD, 3.2, WOOD_HI) +
      thorn(27, 52, -14) + thorn(40, 75, -8) + (s ? L('M20 66L24 70L22 76M52 88L48 84M30 40L34 37', MOSS[2], 1.5) : '') + C(38, 41, 4.2, AMBER) +
      P('M56 88L54 97L49 104L57 102L63 104L68 102L76 104L71 96L70 88Z', BARK),
    head: () =>
      thorn(50, 35, -22, 1.2) + thorn(75, 35, 24, 1.2) + thorn(62, 35, 2) +
      P('M46 38L55 32L64 34L73 32L80 39L79 54L73 65L64 70L53 64L47 54Z', BARK) + F('M62 47L66 58L61 58.6Z', BARK[2]) +
      L('M52 62.5L56 59.5L59.5 63L63 60L66.5 63.4L70 60L73.6 62.4', LINE, 1.8) + fine(L('M54 36L56 42M70 36L69 42M49 55L52.5 57', BARK[2], 1.4)),
    face: { x: 63.5, y: 49.5, dx: 8, k: 1.25, glow: '#ffc94a' },
    arm: () =>
      P('M79 97L77.6 105L82.6 99ZM84 98L85 106L88.6 99ZM90 97L95.6 104.4L95 95Z', M.bone) + P('M62 72Q62 60 74 60Q86 62 89 76L95 96L90 100L86 97L82 100L77 97L77 85Q74 80 66 79Z', BARK) +
      fine(L('M80 68Q84 76 85 90M74 66Q79 72 80 80', BARK[2], 1.4)) + thorn(80, 64, 30, 0.9),
    pivot: [70, 68],
    neck: [60, 62],
    chibi: { head: [60, 62, 1.08], arm: [70, 68, 1] },
    bust: [31, 16, 66],
  },
  espinas_cazadora: {
    gesture: { kind: 'rot', amount: 9, ms: 420, part: 'head' },
    back: (s) =>
      P(s ? 'M42 72Q28 78 21 70L22 61L15 66L13 56L7 64Q1 82 14 91Q28 98 44 84Z' : 'M40 74Q28 80 21 72L22 62L15 67L12 58L6 66Q1 83 14 91Q28 97 42 86Z', FUR) + P(s ? 'M21 70L22 61L15 66L13 56L7 64L5 72L11 71L13 76Z' : 'M21 72L22 62L15 67L12 58L6 66L4.4 74L11 73L13 78Z', CREAM) +
      P(s ? 'M37 51Q27 66 28 86L36 82L42 88L50 82V54Z' : 'M34 57Q26 70 27 85L35 81L42 86L50 80V58Z', CAPE),
    body: (s) =>
      boots() +
      (s
        ? P('M39 52Q50 47 61 52L60 78H40Z', M.leather) + P('M39 75H61L64 87L57 83L53 90L48 84L42 89L36 86Z', CAPE) + P('M38.6 73H61.4V77.6H38.6Z', M.dark) + L('M44 60L58 73', M.leather[2], 1.6)
        : P('M35.5 58Q50 51 64.5 58L62.5 77H37.5Z', M.leather) + P('M37.5 74H62.5L66 85L57 81L52 87L46 82L39 87L34 84Z', CAPE) + P('M37 72H63V77H37Z', M.dark)),
    head: () =>
      P('M35 46L50 42L62 46L66 55L57 56L49 62L41 57L32 56Z', CAPE) +
      P('M38 27L29 0L41 10L49 16Z', FUR) + F('M40 23L34.4 8.6L44.6 17Z', LINE) + P('M52 16L64 -1L63 25Z', FUR) + F('M56 16L61.6 6L61 20Z', LINE) +
      P('M37 22L49 14L59 19L63 28L73.6 36.6L72.6 41.6L62 46L51 49L45 44L34 48L37 41L29 39L35.6 32Z', FUR) +
      P('M45 44L34 48L37 41L45 38.6L54 41L64 37.6L73 39.6L72.6 41.6L62 46L51 49Z', CREAM) + F('M70 33.6L75.4 37.4L72.4 40.6L68.6 38Z', LINE) + L('M71.6 41.4L61.6 42.4L57 40.4', LINE, 1.2) + F('M64 42.8L65.8 47L68 42Z', M.white[1]) +
      F('M41.4 26L53 31L62.6 25.6L61.6 32L66 36.6L58.6 34L53 35.4L47 34L41 37L43.6 31.6Z', '#3a1a14'),
    face: { x: 53, y: 30.4, dx: 5.4, k: 0.9, glow: '#ffd977' },
    arm: () =>
      P('M58 53L66 52L88 57V63L66 64L57 61Z', M.leather) +
      gear(
        L('M80 13L68 60L80 99', LINE, 1.2) + ROD('M78 10L82 14Q87 27 90 40Q92 50 92 60Q92 69 90 78Q87 89 82 98L78 102', WOOD, 3.4, WOOD_HI) +
          ROD('M68 60H97', M.bone[1], 1.6) + P('M95 56L103 60L95 64L96.6 60Z', M.steel) + FIST(91, 60.4, M.leather),
      ) +
      P('M36 54Q42 50 46 57L48 66L64 57.6L67 63L48 76Q38 74 36 66Z', CAPE) + FIST(68, 60.6, FUR),
    pivot: [42, 58],
    chibi: { head: [47.5, 52, 1.08], arm: [43, 63, 0.94] },
    bust: [13, -6, 74],
  },
  espinas_druida: {
    gesture: { kind: 'pulse', amount: 1.2, ms: 900 },
    body: (s) =>
      s
        ? P('M38 52Q50 47 62 52L65 78L70 103L61 101L50 105L39 101L30 103L35 78Z', PINE) + L('M41 80L38 100M59 80L62 100', PINE[2], 1.4) +
          P('M36.4 74Q50 79 63.6 74V78Q50 83 36.4 78Z', M.leather) +
          P('M37 53Q28 58 26 74L31 84L39 81L36 72L43 62Z', PINE) + FIST(35, 84, M.skin)
        : boots() + P('M35.5 57Q50 51 64.5 57L64 74L68 88L59 86L50 90L41 86L32 88L36 74Z', PINE) + P('M35.6 72Q50 77 64.4 72V77Q50 82 35.6 77Z', M.leather) +
          P('M34 57Q24 62 22 76L27 84L35 81L32 74L39 66Z', PINE) + FIST(31, 83, M.skin),
    head: () =>
      ROD('M42 16Q33 13 29 -1M33 10Q27 10 23 3M37 14Q37 7 40 1M58 16Q67 13 71 -1M67 10Q73 10 77 3M63 14Q63 7 60 1', '#b89c6c', 2.8) +
      P('M50 8L60 14L65 28L69 48L60 54H40L31 48L35 28L40 14Z', PINE) + P('M50 16L59 23L61 34L60 47H40L39 34L41 23Z', '#111b19') +
      F('M42.5 27L51 29.5L59.5 27V38L56 44H46L42.5 38Z', M.skin[1]) + F('M52 30L55 37L51 37.6ZM59.5 27V38L56 44H53L56 36Z', M.skin[2]),
    face: { x: 51, y: 33, dx: 4.4, k: 0.8 },
    hat: () =>
      P('M41 37L46 40L51 38L56 40L61 37L63 47L60 60L56 66L55 74L51 82L48 73L43 67L40 58L38 47Z', BEARD) + L('M46 41L51 44L56 41', LINE, 1.2) + L('M45 50L47 62M56 50L54 63M51 52V70', BEARD[2], 1.4) +
      P('M42 27.4L49.8 31L49 28L44 24.8ZM60 27.4L52.4 31L53.2 28L58 24.8Z', BEARD),
    arm: () =>
      gear(
        ROD(fine('M81 103L84 84L80 66L84 50L79 34Q73 20 82 11Q92 5 97 14Q99 23 91 27', 'M81.6 98.6L84 84L80 66L84 50L79 34Q73 20 82 11Q92 5 97 14Q99 23 91 27'), WOOD, 3.6, WOOD_HI) +
          G(P('M86 11L91 17L88 26L83.6 24L82 17Z', AMBER), 86, 18, 'g1'),
      ) + P('M57 53Q65 50 68 56L79 62L80 80L70 85L59 68Z', PINE) + FIST(82, 69, M.skin),
    pivot: [61, 58],
    fall: 150,
    chibi: { head: [50, 52, 1.1], arm: [65.5, 62.5, 0.98] },
    bust: [11, -8, 78],
  },
  espinas_micomante: {
    size: 0.98,
    gesture: { kind: 'rot', amount: 12, ms: 700 },
    body: (s) =>
      s
        ? P('M39 50Q50 45 61 50L64 72L69 102L60 99L54 105L46 100L39 104L31 101L36 72Z', CAP) + L('M43 66L40 96M57 66L60 92', CAP[2], 1.4) + P('M37 70L63 72V75.6L37 73.6Z', PALE) +
          P('M38 54L30 60L27 78L33 83L39 80L38 68L43 62Z', CAP) + FIST(35, 83, PALE) + P('M31 53Q50 45 69 53L67 62L60 58L56 65L50 59L45 65L40 58L33 62Z', PALE)
        : boots(M.dark) + P('M35.5 57Q50 51 64.5 57L64 74L68 88L59 85L53 91L46 86L39 90L32 87L36 74Z', CAP) + P('M36 72L64 74V78L36 76Z', PALE) +
          P('M34 59L25 65L23 79L29 84L36 80L35 71L40 65Z', CAP) + FIST(31, 83, PALE) + P('M27 59Q50 49 73 59L70 68L62 63L57 70L50 64L44 70L38 63L30 68Z', PALE),
    head: () => P('M38 30H62L63 44L56 51H44L37 44Z', '#17111f'),
    face: { y: 41.5, dx: 5.4, k: 0.95, glow: '#b9ec7c' },
    hat: () =>
      P('M20 30Q50 20 80 30L68 37.6Q50 32 32 37.6Z', PALE) + L('M50 26V33M42 26L41 34M58 26L59 34M34 27L34.6 35.6M66 27L65.4 35.6', PALE[2], 1.3) +
      P('M44 -3L53 1L60 9L74 14Q88 22 94 38L87.6 34L84.6 42L77 32.6L69 37L67.6 31L61 29.6Q50 27 38 29.6L31 37L25 32L17 42L13.6 34L5 38Q9 23 24 15L37 9L43 4Z', CAP) +
      F('M45 1L51 4L49 11L45.6 8ZM39 12L36 21L31 25L33 16ZM56 11L64 17L68 26L61 20ZM76 19L84 28L80 28L75 23ZM21 21L18 29L13.6 31Z', PALE[2]) + L('M50 14V24M27 20L22 28M71 18L75 27', CAP[2], 1.6),
    arm: () =>
      gear(
        G(L('M82 58L82 74M82 62L76 78M82 62L88 78', LINE, 1.5) + P('M74.6 79L82 70L89.4 79Z', M.brass) + P('M73 78H91L89.6 88L82 93L74.4 88Z', M.brass) + L('M77.6 81.4V86M82 81.4V88M86.4 81.4V86', '#b9ec7c', 1.8), 82, 58, 'g1') +
          `<g class="p-puff" style="transform-origin:90px 58px">${P('M84 66L88 62L92 65L91 69L86 70ZM90 55L93 52L96 55L93 58Z', PALE)}</g>`,
      ) + P('M57 53L66 52L80 52L82 60L78 72L70 66L58 64Z', CAP) + FIST(82, 56, PALE),
    pivot: [61, 57],
    fall: 82,
    chibi: { head: [50, 53, 1.06], arm: [64, 62, 1] },
    bust: [6, -7, 88],
  },
  espinas_fiera: {
    size: 1.1,
    flat: true,
    gesture: { kind: 'rot', amount: 12, ms: 380 },
    back: (s) =>
      G(P('M22 56Q8 54 1 68L7 67L3 78L10 74L9 85L17 77L26 70Z', HIDE), 22, 62, 'g1') +
      gear(P(s ? 'M18 60L9 45L22 53L18 35L31 48L28 28L41 44L40 21L51 40L53 17L62 37L67 18L74 40L40 62Z' : 'M18 60L9 43L25 53L23 31L39 46L39 21L54 41L58 15L70 37L74 44L40 62Z', QUILL)) +
      P('M36 68L41 82L37 92L32 99L30 104H45L46 90L49 72ZM60 74L63 88L59 96L54 100L53 104H68L71 90V72Z', HIDE[2]),
    body: (s) =>
      P(s ? 'M12 64L15 54L13 49L25 53L26 43L36 50L39 38L48 47L53 33L60 42L68 34L76 44L82 56L78 68L70 80L62 78L58 81L52 74L44 73L34 76L18 78Z' : 'M12 64L14 54L26 53L30 42L43 49L50 35L60 43L68 34L76 44L82 56L78 68L70 80L60 79L52 73L42 72L32 77L18 78Z', FELL) +
      P('M12 59L23 54L34 59L37 69L31 77L25 83L23 90L27 97L33 100V104H13L12 98L13 90L9 85L13 76L9 68Z', HIDE) + P('M58 58L67 50L79 59L80 73L75 84L75 94L79 98L84 100V104H64L63 97L65 86L58 75L61 68Z', HIDE) +
      fine(L('M18 63L22 69L20 76M66 61L70 69L67 76M42 59L46 65M50 56L53 62', HIDE[2], 1.6)) + P('M18 104L20 98.6L24 104ZM24.6 104L26.6 98.6L30.6 104ZM31 104L32 99L37.6 104ZM69 104L71 98.6L75 104ZM75.6 104L77.6 98.6L81.6 104ZM82 104L83 99L88.6 104Z', M.bone),
    head: () =>
      P('M68 47L56 31L64 33L75 40Z', FELL) + P('M78 41L83 22L89 45Z', FELL) + F('M81.6 40L83.4 30L86.4 42Z', LINE) +
      P('M78 63L99 63L95 73L84 75L75 71Z', '#4a1c22') + P('M81 75L83 68L86 75ZM88 75L90.4 68L93 74Z', M.bone) + P('M75 71L82 74.4L95 71.6L94 77L84 81L72 78Z', HIDE) +
      P('M65 47L75 40L85 42.4L88.6 50.6L97 54L103.6 58.4L102.8 64L93 66.6L82 65.6L77 71L74 81L69 74L62 77L64 68L56 66L63 59L57 52Z', FELL) + P('M85 66L87.6 73.4L90 66.6ZM96 66L98 72L100.6 64.8Z', M.bone) +
      F('M98.6 54.6L104 58L103 61.6L98.4 59.6Z', LINE) + L('M88 57L93.4 60M70 59L68 65M76.6 44L78.6 49', HIDE[2], 1.5),
    face: { x: 80.4, y: 53.8, dx: 6, k: 1, glow: '#eef08a' },
    neck: [70, 58],
    chibi: { head: [66.5, 58, 1.04] },
    bust: [38, 5, 88],
  },
};

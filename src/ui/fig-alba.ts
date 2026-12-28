// Orden del Alba: acero, oro y carmesí. Una silueta, un color y un objeto por figura.
import { C, F, fine, FIST, type Fig, G, gear, L, LINE, M, type Mat, P, ROD } from './fig-kit';

const WOOD = '#5b4630';
const WOOD_HI = '#86694a';
const HAIR = '#33251e';
const LIP = '#a4584c';
const TAN: Mat = ['#b9804f', '#b9804f', '#875530'];

/** Rostro adulto en tres cuartos: mandíbula marcada, pómulo y nariz en sombra. Lo enmarcan yelmo, toca o gorra. */
const visage = (m: Mat = M.skin) => {
  const d = 'M41.5 21H60V33L56.5 41L51.5 45L46 41.5L42 34.5Z';
  return F(d, m[1]) + F('M52.4 30L55.2 36.6L51.4 37.2ZM60 25V33L56.5 41L51.5 45L51.8 42.6L55 39.5L56.6 33Z', m[2]) + L(d);
};
/** Calzas y botas altas con vuelta. */
const boots = () =>
  P(fine('M40 78L39.5 90H48.5L49 78ZM51 78L51.5 90H60.5L60 78Z', 'M37.5 77V91H47V77ZM53 77V91H62.5V77Z'), M.dark) +
  P(fine('M40 84H48.5L48 97L49 100V104H35.5L36.5 100.5L40.5 97ZM51.5 84H60L59.5 97L63.5 100.5L64.5 104H51V100L52 97Z', 'M36.5 87.5H47.5L46.6 97.5L48 100V104H32.5L33.5 100.4L37.6 97.5ZM52.5 87.5H63.5L62.4 97.5L66.5 100.4L67.5 104H52V100L53.4 97.5Z'), M.leather) +
  fine(P('M38 83.5H49L48.5 89H39ZM51 83.5H62L61 89H51.5Z', M.leather));
/** Piernas de armadura: quijote, rodillera, greba y escarpe. En la compacta, quijote y greba. */
const greaves = (foot = M.steel) =>
  P(fine('M39 78H49L48.5 90H39.5ZM51 78H61L60.5 90H51.5Z', 'M36 77H47.5V92H37ZM52.5 77H64L63 92H52.5Z'), M.steel) +
  fine(P('M39.5 91H48.5L47.5 100H40.5ZM51.5 91H60.5L59.5 100H52.5Z', M.steel) + P('M37.8 88L43.8 85L49 88L47.6 93L43.4 94.6L39 93ZM51 88L56.2 85L62.2 88L61 93L56.6 94.6L52.4 93Z', M.steel)) +
  P(fine('M37 98.5L43 96.8L49 98.5V104H34ZM51 98.5L57 96.8L63 98.5L66 104H51Z', 'M35 89L41.5 86L48 89L46.6 97.5L48 100V104H32L33 100.4L37 97.5ZM52 89L58.5 86L65 89L63 97.5L67 100.4L68 104H52V100L53.4 97.5Z'), foot);

export const ALBA: Record<string, Fig> = {
  alba_guardian: {
    size: 1.02,
    gesture: { kind: 'rot', amount: -4, ms: 520 },
    back: (s) =>
      s
        ? gear(ROD('M25 20V103', WOOD, 2.6, WOOD_HI) + P('M25 3L30 17L25 23L20 17Z', M.steel) + L('M25 7V20', M.steel[2], 1)) + P('M35 50Q25 76 28 101L46 100L45 56Z', M.crimson)
        : ROD('M23 28V103', WOOD, 3) + P('M23 5L29 21L23 28.5L17 21Z', M.steel) + P('M34 56Q27 78 27 94L45 92V58Z', M.crimson),
    body: (s) =>
      s
        ? greaves(M.iron) +
          P('M41 42H59L63 51Q50 57 37 51Z', M.steel) +
          P('M33 52Q41 49 50 53Q59 49 67 52L62 78Q50 83 38 78Z', M.gold) + L('M50 53V80', M.gold[2], 1.2) +
          P('M37 76L49.5 79L47 90L36 86ZM63 76L50.5 79L53 90L64 86Z', M.crimson) + P('M37 74Q50 79 63 74L63 79Q50 84 37 79Z', M.leather) + P('M46.5 75.5H53.5V82.5H46.5Z', M.gold) +
          P('M61 55Q61 43 71 43Q80 45 79 56Z', M.steel) +
          P('M27 57L24 73L32 76L35.5 60Z', M.steel) + P('M23 69L33 71L32 75H22.5Z', M.iron) + FIST(25.6, 77, M.iron) +
          P('M21 55Q21 43 33 43Q40.5 45 39.5 55Q30 60 21 55Z', M.steel) + L('M22.5 51Q31 55.5 39.5 51', LINE, 1.1)
        : greaves(M.iron) + P('M32.5 56Q50 50 67.5 56L64 77Q50 82 36 77Z', M.gold) + P('M36 76H64L65 83L57 86L50 82.5L43 86L35 83Z', M.crimson) + P('M35.5 73Q50 78.5 64.5 73V78Q50 83.5 35.5 78Z', M.leather) +
          P('M60 59Q59 46.5 69.5 46Q80.5 48.5 79.5 61Z', M.steel) +
          P('M21 63L19.5 74L29.5 76L33 65Z', M.steel) + FIST(23.5, 77, M.iron) + P('M19 63.5Q18 51 30 50Q39 53 38 62.5Q28.5 68 19 63.5Z', M.steel),
    head: () =>
      P('M49 7Q63 0 67 18L60 25Q57 13 49 15Z', M.crimson) + P('M38 30Q38 13 50 13Q62 13 62 30L61 42L50 47L39 42Z', M.steel) +
      P('M39.5 27H60.5L59.5 34.5L50 38L40.5 34.5Z', '#111722') + L('M50 38V46', LINE, 1.2) + fine(L('M43 39.5V42M46 41V43.5M54 41V43.5M57 39.5V42', LINE, 1)) + P('M47.8 12.5H52.2V28.5L50 32L47.8 28.5Z', M.gold),
    face: { y: 30.6, glow: '#ffd36b' },
    arm: () =>
      gear(
        P('M54 51Q72 44 90 51L88 78Q84 92 72 101Q60 92 56 78Z', M.gold) + P('M58.5 54.5Q72 49 85.5 54.5L84 77Q80.5 88 72 95Q63.5 88 60 77Z', M.white) +
          L('M72 55V61M72 79V87M60.5 70H64M80 70H83.5M64 61.5L66.8 64.3M80 61.5L77.2 64.3M64 78.5L66.8 75.7M80 78.5L77.2 75.7', '#c98f26', 2) + C(72, 70, 6.6, M.gold),
      ),
    pivot: [64, 62],
    chibi: { head: [49, 51.5, 1.12], arm: [65, 63, 0.86] },
    bust: [14, 0, 72],
  },
  alba_ballestera: {
    gesture: { kind: 'rot', amount: -7, ms: 700 },
    back: (s) =>
      s
        ? P('M37 50Q28 66 27 84L38 80L50 84L62 80L70 84Q70 66 62 50Z', M.crimson) +
          gear(ROD('M27 49L23 38M31 47L28.5 36', WOOD, 1.4) + P('M20 41L20.5 34L24.5 33L26 39ZM25.8 39L26.5 32L30.5 31.5L31.5 37.5Z', M.white) + P('M22 48L33 44L42 70L35 73Z', M.leather))
        : P('M35 56Q28 69 28 83L38 80H62L71 83Q71 69 65 56Z', M.crimson),
    body: (s) =>
      s
        ? boots() +
          P('M38 52Q50 47 62 52L60.5 78H39.5Z', M.leather) + L('M50 60V77M45 64L55 68M55 64L45 68', M.leather[1], 1.1) +
          P('M39.5 76H60.5L64 87L56 83L50 89L44 83L36 87Z', M.crimson) + P('M39 73.5H61V78H39Z', M.dark)
        : boots() + P('M35.5 57Q50 51 64.5 57L62.5 77H37.5Z', M.leather) + P('M37.5 74H62.5L66.5 84L57 81L50 86L43 81L33.5 84Z', M.crimson) + P('M37 72H63V77H37Z', M.dark),
    head: () =>
      P('M35 49Q38 43 50 43Q62 43 65 49L68 58L59 57L50 64L41 57L32 58Z', M.crimson) +
      P('M54 11Q42 11 27 2Q32 12 37 20Q33 32 38 45L50 51L62 45Q67 32 63 21Q60 13 54 11Z', M.crimson) +
      P('M52 18Q41 20 40.5 32Q41 42 50.5 47Q60 42 61 32Q61 21 52 18Z', '#1f1a24') +
      F('M43 27L52 29.5L59.5 27V34L56 41L51.5 44.5L46.5 41.5L43 35Z', M.skin[1]) + F('M52.5 30L55 36.6L51.6 37.2ZM59.5 27V34L56 41L51.5 44.5L55 36Z', M.skin[2]),
    face: { x: 51.5, y: 32.6, dx: 4.3, k: 0.8, mouth: 40.4 },
    arm: () =>
      P('M58 53Q66 52 68 58L77 65L72 72L60 65Z', M.crimson) + P('M32 57Q31 50 39 50Q46 51 45 59L42 69L40 75L31 72Z', M.crimson) +
      gear(
        ROD('M84 39Q89.5 52 89.5 66Q89.5 80 84 93', M.steel[2], 3.4, M.steel[0]) + L('M84 39L65 65L84 93', M.iron[2], 1.1) +
          P('M17.5 62.5H92V69H66L58 71.6L52 69L19 69.8Z', [WOOD_HI, WOOD_HI, WOOD]) + L('M26 63.5V68.6M30 63.5V68.4', M.gold[1], 1.6) + L('M62 64.4H91', M.steel[1], 1.6) + P('M86 60.5H91.5V72H86Z', M.iron) + P('M92 61.5L99.5 65.5L92 69.5Z', M.steel) +
          FIST(75, 70, M.dark),
      ) +
      P('M31.5 71L41 69.5L54 69.5V76.5L38 80Q32 79 31.5 71Z', M.leather) + fine(L('M38 70.5L39 79M44 70L45 78', LINE, 1)) + FIST(56, 72, M.dark),
    pivot: [38, 57],
    chibi: { head: [49.5, 52, 1.1], arm: [36, 61.5, 0.98] },
    bust: [14, -2, 70],
  },
  alba_clariga: {
    gesture: { kind: 'pulse', amount: 1.14, ms: 900 },
    body: (s) =>
      s
        ? P('M39 52Q50 47 61 52L62 68L67 103Q50 107 33 103L38 68Z', M.white) + L('M41 72L38 100M59 72L62 100', M.white[2], 1.3) +
          P('M44.5 54H55.5L57.5 104.5Q50 105.5 42.5 104.5Z', M.gold) + P('M50 84L52 89L56 91L52 93L50 99L48 93L44 91L48 89Z', M.white) +
          P('M37.8 73Q50 77 62.2 73V77.5Q50 81.5 37.8 77.5Z', M.leather) +
          P('M42 65L55 63.5L57 78L44 79.5Z', M.crimson) + L('M45.5 66L47 78.4', M.gold[1], 1.6) +
          P('M37 53Q29 60 28 74L35 85L46 80L44 73L39 71L44 60Z', M.white) + P('M46 80L35 85L33.5 81.5L43 77.5L42.4 72.4L44 73Z', M.gold) + FIST(48, 74.5, M.skin)
        : boots() + P('M35.5 57Q50 51 64.5 57L64 74L67.5 87Q50 91 32.5 87L36 74Z', M.white) + P('M43 57H57L59 88.8Q50 90 41 88.8Z', M.gold) + P('M35.6 72Q50 77 64.4 72V77Q50 82 35.6 77Z', M.leather) +
          P('M34 57Q25 63 24 75L33.5 83L44 77.5L38 70Z', M.white) + P('M44 77.5L33.5 83L31 79.8L41.6 74.4Z', M.gold) + FIST(44, 76.5, M.skin),
    head: () =>
      P('M40 20Q35 34 33.5 52L41.5 57L50 55L58.5 57L66.5 52Q65 34 60 20Z', M.white) + F('M42 22L40.4 40L43 53H58L60.4 40L60 22Z', '#5c3524') + P('M46 40H56V53H46Z', M.skin) + visage() + F('M49 41L53.2 40.7L51.3 42.1Z', LIP) +
      P('M42 48.5Q51 53 60 48.5L61 55.5Q51 60 41 55.5Z', M.gold) +
      P('M39.5 24L36.5 4Q50 -1.5 63.5 4L60.5 24Z', M.white) + P('M36.5 4Q50 -1.5 63.5 4L63 8Q50 2.6 37.1 8Z', M.gold) +
      P('M38 27L37.5 20.5Q50 15.5 62.5 20.5L62 27Q50 22 38 27Z', M.gold) + C(50, 14.6, 3.6, M.gold),
    face: { x: 51, y: 32, dx: 4.4, k: 0.78, mouth: 40.4 },
    arm: () =>
      gear(ROD(fine('M82 30V103', 'M82 30V98.5'), WOOD, 2.8, WOOD_HI) +
      G(P('M82 1L85 9L91.4 6.1L90 13L98 16L90 19L91.4 25.9L85 23L82 31L79 23L72.6 25.9L74 19L66 16L74 13L72.6 6.1L79 9Z', M.gold) + C(82, 16, 6.4, M.white) + C(82, 16, 3, M.gold), 82, 16, 'g1')) +
      P('M56 53Q64 50 67 56L79 62L80 79L70 84L58 68Z', M.white) + P('M76 60.4L79.4 62L81 79.5L70 84.5L68 81L77 77Z', M.gold) + FIST(82, 68, M.skin),
    pivot: [61, 58],
    chibi: { head: [50, 52, 1.1], arm: [63.5, 62.5, 1] },
    bust: [17, -3, 66],
  },
  alba_heraldo: {
    gesture: { kind: 'rot', amount: -6, ms: 620 },
    back: (s) => (s ? P('M38 51Q24 70 27 92L46 88V54Z', M.plum) : P('M35 57Q25 73 27 88L45 84V58Z', M.plum)),
    body: (s) =>
      s
        ? boots() +
          P('M37 52Q50 47 63 52L64 89L56 85L50 91L44 85L36 89Z', M.plum) + L('M38.5 84.4L44 81.4L50 87L56 81.4L61.5 84.4', M.brass[1], 1.6) + P('M53 57L45 67.5H50L47.5 75L56 65H51L55 57Z', M.brass) + P('M41 43L50 52L60 43L62 53L50 57L38 53Z', M.plum) +
          P('M37 76H63V80.5H37Z', M.leather) + P('M46.5 75H53.5V82H46.5Z', M.brass) +
          P('M38 52Q28 54 25 67L33 78L40 74L35 67L41 60Z', M.dark) + FIST(38.5, 76.5, M.leather) + P('M29 59Q28 50 38 49Q45 51 43 59Q36 63 29 59Z', M.plum)
        : boots() + P('M34 57Q50 51 66 57L66.5 84L58 80.5L50 86.5L42 80.5L33.5 84Z', M.plum) + P('M54 57L46 66H50.5L48 72.5L57 63H52.5L56 57Z', M.brass) + P('M34 73H66V78.5H34Z', M.leather) + P('M46.5 72H53.5V80H46.5Z', M.brass) +
          P('M32 58Q22.5 61 21 71L29.5 82L37 77L31.5 71L36.5 66Z', M.dark) + FIST(36.5, 76.5, M.leather) + P('M24.5 63.5Q23.5 54 33 53Q40.5 55.5 39 64.5Q31 69 24.5 63.5Z', M.plum),
    head: () =>
      visage(TAN) + F('M42.3 24H44.6L44.4 34L46.6 40L42.8 34.4ZM59.2 24V33L57 37L57.4 30Z', HAIR) + P('M46 38.6L51 37.2L57 38.4L56.5 43L52 50L46.5 43.5Z', HAIR) + F('M48.6 40.4H54.6L53.2 42.2H49.8Z', TAN[2]) +
      G(P('M58 17Q50 1 21 5Q28 8 29 11Q24 11 22 13Q38 12 47 22Z', M.white) + fine(L('M56 17Q46 7 30 8', M.white[2], 1.1)), 58, 18, 'g2') +
      P('M37 26Q31 16 43 12Q58 8 66 16Q69 22 63 26Q50 21 37 26Z', M.plum) + P('M38.5 27.5L37.5 23.5Q50 18.5 63 23.5L62 27.5Q50 23.5 38.5 27.5Z', M.brass) + C(58, 20, 2.8, M.brass),
    face: { x: 51, y: 32, dx: 4.4, k: 0.78 },
    arm: () =>
      P('M58 55Q65 50 69 57L78 63L76 73L71 73.5L61 66Z', M.dark) +
      gear(P('M62 41Q80 44 80 14L98 12Q97 56 62 45.5Z', M.bone) + P('M80.6 26L95.8 28L95 33L79.8 30.5Z', M.brass) + P('M62 39.6L69.5 41L72.5 49L62 46.6Z', M.brass) + P('M76 9L101 5L98.5 14L80 16Z', M.brass) +
      P('M70.5 66L78 48L86.5 51L81 69Q77 76 71.5 73.5Q68 71 70.5 66Z', M.dark) + FIST(83, 46.5, M.leather)),
    pivot: [63, 57],
    fall: 115,
    chibi: { head: [49.5, 52, 1.12], arm: [63, 62, 0.96] },
    bust: [16, 1, 70],
  },
  alba_paladina: {
    size: 1.07,
    gesture: { kind: 'rot', amount: 5, ms: 900 },
    back: (s) =>
      s
        ? P('M37 50Q22 76 19 102L36 99L50 102L64 99L78 102Q77 76 63 50Z', M.crimson) + L('M30 74L27 98M70 74L72 98', M.crimson[2], 1.4)
        : P('M34 57Q24 76 21 96L36 93H64L79 96Q76 76 66 57Z', M.crimson),
    body: (s) =>
      s
        ? greaves() +
          P('M42 42H58L62 51Q50 57 38 51Z', M.steel) + P('M35 52Q42 49 50 53Q58 49 65 52L60 76Q50 80 40 76Z', M.steel) + L('M50 54V78M38 60Q45 68 50 67Q55 68 62 60', M.steel[2], 1.2) +
          P('M45 78H55L56.5 95L50 99L43.5 95Z', M.crimson) + P('M39 75L46.5 78L44 89L34.5 86ZM61 75L53.5 78L56 89L65.5 86Z', M.steel) + P('M39 73Q50 77.5 61 73V78Q50 82.5 39 78Z', M.gold) + C(50, 61, 3.6, M.gold) +
          P('M28 57L26 72L34 74L37 60Z', M.steel) + P('M26 68L35 69.5L34.5 74H25.5Z', M.iron) + FIST(30.5, 77, M.iron) + P('M22 56Q21 43 33 42.5Q41 45 40 55Q31 61 22 56Z', M.steel) + L('M23 52Q31 57 40 51.5', M.gold[1], 1.8)
        : greaves() + P('M33 56Q50 50 67 56L62.5 76Q50 81 37.5 76Z', M.steel) + P('M44 76H56L57 89L50 93L43 89Z', M.crimson) + P('M37.5 74L45 77.5L43 87L33.5 85ZM62.5 74L55 77.5L57 87L66.5 85Z', M.steel) + P('M37 72Q50 77 63 72V77Q50 82 37 77Z', M.gold) +
          P('M23.5 65L22 75L32 77L34.5 67Z', M.iron) + FIST(27, 79, M.iron) + P('M21 64.5Q20 52 31 51Q39.5 54 38.5 63.5Q29.5 69 21 64.5Z', M.steel),
    head: () => {
      const wing = P('M41 31Q29 29 25 17L30.5 19Q26 14 27 8L33 13Q33 9 35 6Q41 12 43 21Z', M.white) + fine(L('M31 19Q35 22 40 23M34 12Q37 15 41 17', M.white[2], 1.1));
      return (
        wing + `<g transform="matrix(-.78 0 0 1 91 1)">${wing}</g>` + visage() + F('M49 41.6L53.2 41.3L51.3 42.7Z', LIP) +
        P('M38.5 30Q37 11 50 11Q63 11 61.5 30L62.5 40L57.5 46L58 28.5L51 25L43 28.5L43.5 46L37.5 40Z', M.steel) + P('M38.2 27L38 22.5Q50 15.5 62 22.5L61.8 27L51 22.6Z', M.gold) + P('M48.6 10.5H53L53 25L51 30L48.8 25Z', M.gold) +
        fine(P('M42.5 42Q35.5 50 35 58Q34.4 65 38 72Q41.4 65 41 59Q41.6 52.5 46 47Z', '#b98a48') + L('M38.6 50L42.8 50.8M36.4 55L41 56.6M35.6 60.4L40.4 62', '#7d5726', 1.2) + L('M35.8 65.6L40.4 66', M.crimson[1], 2.6))
      );
    },
    face: { x: 51, y: 33.6, dx: 4.1, k: 0.72, mouth: 41 },
    arm: () =>
      gear(ROD(fine('M85 14V103', 'M85 14V99'), WOOD, 2.8, WOOD_HI) + P('M85 3L88.3 9.5L85 15L81.7 9.5Z', M.gold) +
      G(P('M74 15H96V43L85 37L74 43Z', M.crimson) + C(85, 25, 4.8, M.gold) + ROD('M72.5 15H97.5', M.gold[1], 1.6), 85, 15, 'g1')) +
      P('M60 56L70 57L83 65L79 73L64 68Z', M.steel) + P('M76 60.5L81.5 63.5L78 74L72 71.5Z', M.iron) + FIST(85, 69, M.iron) + P('M59 56Q58 43 69 43Q79 45 77 56Q68 61 59 56Z', M.steel) + L('M60 52Q68 57 77 52', M.gold[1], 1.8),
    pivot: [68, 55],
    chibi: { head: [49.5, 52, 1.1], arm: [67, 59.5, 0.96] },
    bust: [10, -3, 80],
  },
};

// Forja de Bronce: latón, cobre, hierro y cuero. Cada figura tiene su metal: ninguna repite color dominante.
import { C, F, fine, FIST, type Fig, G, gear, L, LINE, M, type Mat, P, ROD, visage } from './fig-kit';

const DARK = '#12161f';
const COPPER: Mat = ['#cd6b3a', '#cd6b3a', '#883b1f'];
const COPPER_HI: Mat = ['#f4b48a', '#cd6b3a', '#883b1f'];
const RUST: Mat = ['#8c452b', '#8c452b', '#582818'];
const BLACK: Mat = ['#68717f', '#353b47', '#1f242d'];
const HIDE: Mat = ['#9a6a3d', '#9a6a3d', '#694424'];
const LINEN: Mat = ['#a9b5c3', '#a9b5c3', '#7d8999'];
const WOOL: Mat = ['#5f7086', '#5f7086', '#414e60'];
const APRON: Mat = ['#594a42', '#594a42', '#3a302c'];
const ASH: Mat = ['#d9d3c7', '#d9d3c7', '#a49b8b'];
const PATINA: Mat = ['#4f9c86', '#4f9c86', '#2f6759'];
const STEAM: Mat = ['#eef1f3', '#eef1f3', '#bcc6d0'];
const FAIR: Mat = ['#d79b72', '#d79b72', '#a2664a'];
const TAN: Mat = ['#b97c50', '#b97c50', '#855233'];

/** Remaches: puntos sueltos en `xy`. */
const RIV = (d: string, c: string, w = 2) => L(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, 'M$1 $2h0'), c, w);
const boots = (breeches: Mat, m: Mat) =>
  P(fine('M40 78L39.5 90H48.5L49 78ZM51 78L51.5 90H60.5L60 78Z', 'M37.5 77V91H47V77ZM53 77V91H62.5V77Z'), breeches) +
  P(fine('M40 85H48.5L48 97L49 100V104H35.5L36.5 100.5L40.5 97ZM51.5 85H60L59.5 97L63.5 100.5L64.5 104H51V100L52 97Z', 'M36.5 88H47.5L46.6 97.5L48 100V104H32.5L33.5 100.4L37.6 97.5ZM52.5 88H63.5L62.4 97.5L66.5 100.4L67.5 104H52V100L53.4 97.5Z'), m);
/** Nube de humo o vapor con la base en `x`, `y`. */
const smoke = (x: number, y: number, s = 1) =>
  P(`M${x - 4 * s} ${y}L${x - 8 * s} ${y - 4}L${x - 5 * s} ${y - 8}L${x - 7 * s} ${y - 12}L${x} ${y - 16}L${x + 5 * s} ${y - 12}L${x + 3.6 * s} ${y - 8}L${x + 6.4 * s} ${y - 4}L${x + 2 * s} ${y}Z`, STEAM);
/** Llave de cuerda: dos aletas caladas, centradas en `x`, `y`. */
const winder = (x: number, y: number) =>
  G(P(`M${x - 3} ${y}L${x - 7} ${y - 9}L${x - 4} ${y - 16}H${x + 4}L${x + 7} ${y - 9}L${x + 3} ${y}L${x + 7} ${y + 9}L${x + 4} ${y + 16}H${x - 4}L${x - 7} ${y + 9}ZM${x} ${y - 5.5}L${x + 3} ${y - 9.5}L${x + 1.6} ${y - 12.5}H${x - 1.6}L${x - 3} ${y - 9.5}ZM${x} ${y + 5.5}L${x - 3} ${y + 9.5}L${x - 1.6} ${y + 12.5}H${x + 1.6}L${x + 3} ${y + 9.5}Z`, M.iron), x, y, 'g1');

export const FORJA: Record<string, Fig> = {
  forja_automata: {
    size: 1.02,
    gesture: { kind: 'rot', amount: 90, ms: 700 },
    back: (s) => (s ? ROD('M14 62H38', M.steel[1], 3, M.steel[0]) + winder(11, 62) : ROD('M13 67H36', M.steel[1], 3.4) + winder(9.5, 67)),
    body: (s) =>
      s
        ? P('M39.5 78H48.5V92H39.5ZM51.5 78H60.5V92H51.5Z', M.iron) + P('M37.5 87H49L48.4 98L49.5 104H33.5L35 99L38 97ZM51 87H62.5L62 97L65 99L66.5 104H50.5L51.6 98Z', M.brass) +
          P('M42 43H58V54H42Z', M.iron) + P('M34 54L38 50H62L66 54V75L61 80H39L34 75Z', M.brass) + P('M34 71.5H66V75L61 80H39L34 75Z', M.iron) + C(50, 61.5, 7.4, M.iron) + F('M45.5 58.5H54.5V60.4H45.5ZM45.5 62.4H54.5V64.3H45.5Z', '#ffb347') +
          RIV('39 75.6 46.3 75.6 53.6 75.6 61 75.6', M.iron[0], 1.8) +
          P('M26 58H35V72H26Z', M.iron) + P('M23.5 69L36 69L35 81H25Z', M.brass) + FIST(29.5, 84, M.iron) + P('M22 50L30 44.5L39 47L40 57L31 62L22 59.5Z', M.brass)
        : P('M36 78H47.5V92H36ZM52.5 78H64V92H52.5Z', M.iron) + P('M34 87.5H48.5L47.6 98L49 104H30.5L32 99L34.6 97ZM51.5 87.5H66L65.4 97L68 99L69.5 104H51L52.4 98Z', M.brass) +
          P('M30 60L35 55H65L70 60V76L64 82H36L30 76Z', M.brass) + P('M30 72.5H70V76L64 82H36L30 76Z', M.iron) + C(48, 65, 6, M.iron) + F('M44 63.6H52V66.6H44Z', '#ffb347') +
          P('M20.5 68H33L32 80H22Z', M.brass) + FIST(26.4, 82, M.iron) + P('M17.5 57L27 50.5L37 54L38 65L28 70.5L17.5 67.5Z', M.brass),
    head: () =>
      P('M36.5 27Q36 11 50 11Q64 11 63.5 27V40L58 46H42L36.5 40Z', M.brass) + P('M34 15Q36 4 50 3.5Q63 4.5 64 16L60 22H54Q54.5 14 47.5 13Q41 12.5 37.5 17Z', M.iron) + P('M35.5 21.5H64.5V27H35.5Z', M.iron) + P('M38.5 27H61.5V35H38.5Z', DARK) +
      L('M45 38.6V43.4M50 38.6V43.4M55 38.6V43.4', LINE, 1.7) + RIV('39 24.2 46.3 24.2 53.7 24.2 61 24.2', M.iron[0], 1.7),
    face: { y: 31, glow: '#c9f4ff' },
    arm: () =>
      P('M64 56H75V72H64Z', M.iron) +
      gear(
        ROD('M77 68.6H88M77 75.4H88', M.steel[1], 2.6, M.steel[2]) + P('M87 58.5H95L99.5 63.5V80.5L95 85.5H87Z', M.iron) + P('M82 60.5H88.5V83.5H82Z', M.brass) + L('M91 67.5H98.5M91 72.5H98.5M91 77.5H98.5', LINE, 1.3),
      ) +
      P('M61 64.5H78.5V79.5H61Z', M.brass) + L('M73 67V77', M.brass[2], 1.5) + P('M60 47L69 44.5L78 50V59.5L69 62L60 57Z', M.brass),
    pivot: [68, 55],
    chibi: { head: [50, 53, 1.08], arm: [69, 61, 0.98] },
    bust: [14, 0, 72],
  },
  forja_mosquetera: {
    gesture: { kind: 'puff', amount: 12, ms: 1000 },
    back: (s) => (s ? P('M37 52Q28 74 27 97L38 94L50 98L62 94L73 97Q72 74 63 52Z', RUST) : P('M35 57Q27 74 26 92L38 89L50 93L62 89L74 92Q73 76 62 62Z', RUST)),
    body: (s) =>
      s
        ? P('M41 76H59V88H41Z', M.dark) + boots(M.dark, M.leather) + P('M46 41H56V54H46Z', FAIR) + P('M43 52H57L58 78H42Z', M.bone) + P('M43 63H57.5L58.5 81Q50 85 41.5 81Z', M.leather) +
          P('M38 51.5L47 48.5L46.5 76L44 95L31 92L39 74ZM62 51.5L53 48.5L54 76L57 95L69 92L61 74Z', RUST) + P('M39 73.5H61V78.5H39Z', M.leather) + P('M46.5 72.5H53.5V79.5H46.5Z', M.brass) + L('M32.5 88.4L43.8 91.2M67.5 88.4L56.6 91.2', COPPER[1], 1.6) +
          P('M42 46Q50 52 60 46L62 54L51 59L40 54Z', M.bone)
        : P('M39 77H61V87H39Z', M.dark) + boots(M.dark, M.leather) + P('M42 57H58V78H42Z', M.leather) + P('M41 50Q50 55 60 49L63 58L51 65L38 59Z', M.bone) + P('M35 57L42 56L46 76L43 90L29 87L36.5 74ZM62 61L57 60L54 76L57 90L71 87L63.5 74Z', RUST) + P('M36 72.5H64V78H36Z', M.leather) + P('M46 71.5H54V79H46Z', M.brass),
    head: () =>
      P('M43 26Q34 34 35.5 48L39 57L45 50V32Z', '#3a2018') + visage(FAIR) + F('M42 26H45.5L43.6 36L42 34ZM60 26V32L58.4 35L57.6 27Z', '#3a2018') + F('M49 41L53.2 40.7L51.3 42.1Z', '#8d4238') +
      G(P('M46 20Q40 1 22 1Q7 2 3 16Q10 10 16 12Q12 14 11 19Q26 12 46 23Z', PATINA) + fine(L('M43 17Q34 7 18 7', PATINA[2], 1.2)), 45, 20, 'g2') +
      P('M40.5 22L43 8Q51 4.5 59 8.5L61.5 22Z', M.leather) + P('M40.2 24L41 18Q51 14.5 61 18L61.8 24Z', COPPER) + P('M23 20Q33 25 50 23.5Q68 22.5 80 13Q81.5 21 73 26Q61 31.5 48 31Q30 30 23 20Z', M.leather),
    face: { x: 51, y: 34.4, dx: 4.4, k: 0.76, mouth: 40.6 },
    arm: () =>
      P('M57 52Q65 51 68 57L78 62L73 70L61 65Z', RUST) + P('M32 57Q31 50 39 50Q46 51 45 59L42.5 68L42 75L31.5 73Z', RUST) +
      gear(
        ROD('M50 68L98.5 58.6', M.iron[1], 3.6, M.iron[2]) + P('M10 72.5L13.5 86L33 78.5L47 73.5L76 67.4L75.4 63.6L46 67.4L32 70Z', HIDE) + P('M10 72.5L13.5 86L17 84.6L13.6 71.8Z', M.brass) + P('M46 66.4L46.6 61.6L50.4 60.4L51.4 64.8L57 63.8L57.8 68.4L47.4 70.8Z', M.iron) + P('M61.4 63.4L64.4 62.8L65.8 69.8L62.8 70.4ZM92.4 57.2L95.4 56.6L96.4 61.6L93.4 62.2Z', M.brass) +
          FIST(71, 68, M.leather) + G(smoke(95, 55), 95, 55, 'p-puff'),
      ) +
      P('M31.4 71L42.4 71.5L46 71.5V79L38 82Q31.5 80 31.4 71Z', RUST) + P('M40.5 71H46V80L41 81.4Z', M.bone) + FIST(49, 74, M.leather),
    pivot: [38, 57],
    chibi: { head: [49.5, 52, 1.1], arm: [36, 61.5, 0.98] },
    bust: [12, -4, 76],
  },
  forja_mecanica: {
    gesture: { kind: 'rot', amount: 14, ms: 620 },
    body: (s) =>
      s
        ? boots(WOOL, M.dark) +
          P('M45.5 41H56V52L50.5 57L44 52Z', TAN) + P('M36 52L44.5 49.5Q50 57 57 49.5L64 52L61 78H39Z', LINEN) + L('M43.4 60L40.8 51.4M57 60L60 51.4', APRON[2], 2.8) + P('M42.6 59H57.6L58.5 72L63 92Q50 97 37 92L41.5 72Z', APRON) + P('M40.8 72.5Q50 76 59.2 72.5L60 77.4Q50 81 40 77.4Z', M.dark) +
          fine(P('M43.5 81.5L51.5 82.5L51 90L42.5 89Z', APRON) + L('M55 80.5L56.5 90', APRON[2], 1.4)) +
          P('M39 51Q29 51 26.5 61L24 70L32 80L41 77.5L41.5 72.5L34.5 70.5L38.5 62Z', TAN) + P('M31 74L36 71L42 72.4L41.5 78L33 81Z', M.dark)
        : boots(WOOL, M.dark) + P('M45 49H56V56L50.5 62L44 56Z', TAN) + P('M34 57L43 54Q50 62 57 54.5L63.5 59L63 77H37Z', LINEN) + P('M42 64H58L60 74L66 88Q50 93 34 88L40 74Z', APRON) + P('M37 73Q50 77.5 63 73V78Q50 82.5 37 78Z', M.dark) +
          P('M37 56Q25 56 22 67L20 75L29 85L39 82L39 77L31 74.5L36 67Z', TAN) + P('M28 79L33 75.5L40 77L39.5 83L30 86.4Z', M.dark),
    head: () =>
      P('M41 17Q31 18 28 9Q35 11 39 8Q46 7 47 14Z', '#2b2027') + P('M41 26Q35 14 47 10Q62 7 63.5 24L62 33H40.5Z', '#2b2027') + visage(TAN) + F('M42 22H46L43.5 36L42 34ZM60 22V32L58 35L57.4 24Z', '#2b2027') + F('M49 41.2L53.4 40.8L51.3 42.4Z', '#8a463a') +
      P('M38 20L64 18.5V23.5L38 25.5Z', M.leather) + P('M42 17.5L51 16.6L52 25.6L45 27.4L41.4 25Z', M.steel) + P('M53 16.5L62 16L63 23.4L60 26L54 25.6Z', M.steel) + F('M44 19.4L49.4 18.8L50 23.8L45.6 25L43.6 23.6ZM55 18.6L60.4 18.2L61 22.6L59 24.2L55.6 23.8Z', '#17323a') + L('M45.4 21.6L47.4 19.6M56.4 21L58.2 19.2', '#8fd0cf', 1.2),
    face: { x: 51, y: 32.6, dx: 4.4, k: 0.78, mouth: 40 },
    arm: () =>
      P('M58 52Q68 50 72 60L80 65L77 76L66 73L58 64Z', TAN) +
      gear(
        `<g transform="translate(-1) rotate(4 84 72)">${P(fine('M80.5 34H88.5V94L91 98L88 104H81L78 98L80.5 94Z', 'M80.5 34H88.5V89L91 93L88 99H81L78 93L80.5 89Z'), M.steel) + L('M84.5 42V62', M.steel[1], 2.2) + P('M80 37L72.5 31Q68.5 24 70 14L75.5 3L79.5 6V17L84.5 21L89.5 17V6L93.5 3L99 14Q100.5 24 96.5 31L89 37Z', M.steel)}</g>`,
      ) +
      P('M73 61.5L81 64.5L79 76.5L71 74.5Z', M.dark) + FIST(84, 71, M.dark),
    pivot: [64, 57],
    fall: 145,
    chibi: { head: [49.5, 52, 1.1], arm: [64, 62, 0.96] },
    bust: [14, -1, 72],
  },
  forja_morterista: {
    gesture: { kind: 'pulse', amount: 1.7, ms: 520 },
    back: (s) =>
      gear(
        `<g transform="${s ? 'rotate(-20 40 80)' : 'translate(-1 3) rotate(-20 40 80)'}">${P('M30 20H52V76H30Z', BLACK) + P('M28.5 44H53.5V51H28.5Z', M.brass) + P('M27.5 13H54.5V23H27.5Z', BLACK) + P('M27.5 13Q41 7 54.5 13Q41 19 27.5 13Z', DARK)}</g>`,
      ),
    body: (s) =>
      s
        ? P('M35 88H48V97L49.5 104H31L32 99.5L35.5 97ZM52 88H65L64.5 97L68 99.5L69 104H50.5L52 97Z', M.leather) +
          P('M31 78H69L72 92Q50 98 28 92Z', M.dark) + P('M29 62Q50 54 71 62L70 80Q50 87 30 80Z', M.iron) + L('M50 60V83', M.iron[1], 1.4) + P('M29.5 77.5Q50 84.5 70.5 77.5V83Q50 90 29.5 83Z', M.leather) + P('M45.5 78.5H54.5V88H45.5Z', M.brass) +
          P('M20.5 70L19 82L30 84L32 72Z', M.dark) + FIST(24.5, 86, M.leather) + P('M18 70Q17 58 28.5 57Q38 59 37 69Q27 75 18 70Z', M.iron)
        : P('M34 87H48V97L49 104H29L30.5 99.5L34 97ZM52 87H66V97L69.5 99.5L71 104H51L52 97Z', M.leather) + P('M29 78H71L74 90Q50 96 26 90Z', M.dark) + P('M27 64Q50 56 73 64L71 80Q50 87 29 80Z', M.iron) + P('M28 77Q50 84.5 72 77V83Q50 90.5 28 83Z', M.leather) + P('M45 78H55V88.5H45Z', M.brass) +
          P('M17 73L16 84L28 86L30 75Z', M.dark) + FIST(21, 88, M.leather) + P('M14.5 73.5Q13.5 60 26 59Q36.5 61 35.5 72.5Q25 79 14.5 73.5Z', M.iron),
    head: () =>
      P('M38 34H63V52H38Z', FAIR) + F('M52 40.5L56.6 48.6L51 50ZM58 36H63V52H57Z', FAIR[2]) + P('M35 40Q33 21 50.5 20Q68 21 66 40L50.5 36Z', M.iron) + P('M48 19.6H53L53.6 36.6L50.5 40L47.6 36.6Z', M.brass) + P('M33.5 41Q50 31.5 67.5 41V45Q50 36.5 33.5 45Z', M.iron) + P('M34 43L39.5 41.6L40.5 54L36 53Z', M.iron) + P('M67 43L62 41.6L61 54L65 53Z', M.iron),
    hat: () => P('M37.5 52L45 50.5L51.5 49L58 50.5L63.5 52Q67 62 62 72L56.5 69.5L50.5 79L44.5 69.5L39 72Q34 62 37.5 52Z', ASH) + L('M43 56Q48 51.6 51.4 53.6Q55 51.6 59.6 56M45.5 60L47.5 67M55.6 60L53.8 67M50.6 59V71', ASH[2], 1.4),
    face: { x: 51.5, y: 45.4, dx: 5, k: 0.82 },
    arm: () =>
      P('M66 68L76 70L82 80L72 86L64 78Z', M.dark) + gear(C(85, 69, 11, BLACK) + P('M74.4 66.4Q85 61.4 95.6 66.4V71.6Q85 66.6 74.4 71.6Z', M.brass) + P('M81 55.5H89V60H81Z', M.brass) + L('M85 55Q85 49 90 48', M.bone[2], 2) + G(P('M90 38.6L92 45L98 42.6L94.6 48L98.4 51L92.6 51L90 55L88.4 51L83.6 51.6L87 48L85.4 43.4L88.8 45.4Z', '#ff9a2e') + F('M90.4 44L91.4 46.8L94 47.4L91.4 49L90 51L89 48.8L87.6 47.4L89.6 46.8Z', '#fff1b8'), 91, 48, 'g1')) +
      P('M70.5 78L77 73.6L80 79.4L93 77.6L95 81.4L88 87L76 88L70 85Z', M.leather) + fine(L('M83.6 82.6L92 80.8M83 85.6L89.6 84.2', LINE, 1)) + P('M62 70Q61 58 72 57Q82 59 81 69Q71 75 62 70Z', M.iron),
    neck: [50, 58],
    pivot: [70, 66],
    fall: 100,
    chibi: { head: [50, 60, 1.06], arm: [72, 68, 0.98] },
    bust: [13, 12, 74],
  },
  forja_coloso: {
    size: 1.1,
    flat: true,
    gesture: { kind: 'puff', amount: 14, ms: 1100 },
    back: (s) => {
      const y = s ? 0 : 5;
      const pipe = (x: number) => P(`M${x - 5.5} ${y + 12}H${x + 5.5}V${y + 42}H${x - 5.5}Z`, BLACK) + P(`M${x - 7.5} ${y + 7}H${x + 7.5}V${y + 13}H${x - 7.5}Z`, COPPER) + P(`M${x - 6.5} ${y + 22}H${x + 6.5}V${y + 26}H${x - 6.5}Z`, COPPER);
      return gear(pipe(29) + pipe(71)) + G(smoke(29, y + 5), 29, y + 5, 'p-puff') + G(smoke(71, y + 5, -1), 71, y + 5, 'p-puff');
    },
    body: (s) =>
      s
        ? P('M33 80H47V96L48.5 104H29L30.5 98L33 96ZM53 80H67V96L69.5 98L71 104H51.5L53 96Z', BLACK) +
          P('M23 50Q24 32 50 31Q76 32 77 50L75 78Q68 88 50 88Q32 88 25 78Z', COPPER_HI) + P('M24.6 74Q50 82 75.4 74L75 79Q68 88.5 50 88.5Q32 88.5 25 79Z', BLACK) +
          P('M35 57H65L62.5 76H37.5Z', BLACK) + F('M38.6 60H61.4L59.8 73.4H40.2Z', '#ff7a1f') + F('M41 73.4L44 65L47 70L50.5 62.5L54 70L57 65L59.6 73.4Z', '#ffd45c') + L('M44 59.5V74M50 59.5V74M56 59.5V74', LINE, 2) +
          RIV('30 53 29.5 62 30.6 70.5 70 53 70.5 62 69.4 70.5', COPPER[2], 2.4) +
          P('M10 60H23L22 82H8Z', BLACK) + P('M4.5 80H25L27 85V100L23 104H6L3.5 99Z', BLACK) + L('M10 90V103M16 90V103M22 90V103', LINE, 1.6) + P('M5 56Q5 38 21 37Q34 40 33 56Q20 65 5 56Z', COPPER_HI) + P('M4.6 51.5Q20 60 33.4 51.5V57Q20 65.5 4.6 57Z', BLACK) + RIV('9.6 56.6 19.4 58.6 29 56.4', M.iron[0], 2)
        : P('M32 84H47V97L48.5 104H28L29.5 98.5L32 97ZM53 84H68V97L70.5 98.5L72 104H51.5L53 97Z', BLACK) +
          P('M20 55Q21 36 50 35Q79 36 80 55L77 80Q69 90 50 90Q31 90 23 80Z', COPPER_HI) + P('M22.4 77Q50 85 77.6 77L77 81Q69 91 50 91Q31 91 23 81Z', BLACK) +
          P('M34 61H66L63.5 80H36.5Z', BLACK) + F('M38 64.5H62L60 77H40Z', '#ff8a24') + L('M46 64V77.4M54 64V77.4', LINE, 2.4) +
          P('M8 64H22L21 84H6Z', BLACK) + P('M3 82H25L27.5 87V100L23 104H5L2 99Z', BLACK) + L('M10 92V103M18 92V103', LINE, 2) + P('M3 60Q3 41 20 40Q34 43 33 60Q19 70 3 60Z', COPPER_HI) + P('M2.6 55.5Q19 65 33.4 55.5V61Q19 70.5 2.6 61Z', BLACK),
    head: () =>
      P('M35 47L38 31Q50 24 62 31L65 47L58 55H42Z', BLACK) + P('M47 26.4H53V38H47Z', COPPER) + P('M38 38.5H62L61 46H39Z', DARK) + L('M45 49V52.5M50 49V52.5M55 49V52.5', LINE, 1.6),
    face: { y: 42.2, dx: 5.6, k: 1.1, glow: '#ffb02e' },
    arm: () =>
      P('M77 58H90L92 82H78Z', BLACK) + P('M75 80H95.5L96.5 99L94 104H77L73 100V85Z', BLACK) + L('M78 90V103M84 90V103M90 90V103', LINE, 1.6) + P('M67 56Q66 40 79 37Q95 38 95 56Q80 65 67 56Z', COPPER_HI) + P('M66.6 51.5Q80 60 95.4 51.5V57Q80 65.5 66.6 57Z', BLACK) + fine(RIV('71 56.4 80.6 58.6 90.4 56.6', M.iron[0], 2)),
    pivot: [80, 50],
    fall: 14,
    neck: [50, 50],
    chibi: { head: [50, 55, 1.08], arm: [81, 53, 0.95] },
    bust: [12, 3, 76],
  },
};

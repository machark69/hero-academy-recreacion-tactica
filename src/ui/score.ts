// La partitura de Cristalia: qué notas suenan en cada compás según lo que pasa en la partida.
// Aquí no hay audio, solo datos, así que se puede comprobar nota a nota (`tests/score.test.ts`).
//
// Todo sale de un motivo, re-la-sol-do, y de las siete notas naturales. Los efectos usan las mismas,
// de modo que una jugada nunca desafina con la música.

import type { Mood } from './mood';

export type Voice = 'pad' | 'horn' | 'sea' | 'anvil' | 'pluck' | 'bell' | 'bass' | 'drum' | 'tick' | 'rub' | 'drop';

/** Una nota: cuándo entra y cuánto dura (en pulsos), qué altura (MIDI), con qué fuerza y qué instrumento. */
export interface Note {
  at: number;
  n: number;
  d: number;
  v: number;
  i: Voice;
}

/** Re-la-sol-do. */
export const MOTIF = [62, 69, 67, 72];
export const BAR = 4;

const Dm = [50, 57, 65];
const F = [53, 57, 60];
const G = [55, 59, 62];
const Am = [57, 60, 64];
const C = [52, 55, 60];
const Em = [52, 55, 59];

interface Piece {
  bpm: number;
  /** Dos vueltas de cuatro acordes; cada acorde dura dos compases. */
  a: number[][];
  b: number[][];
}

export const PIECES: Record<string, Piece> = {
  // Agua que corre: re menor abierto, camina.
  vado: { bpm: 66, a: [Dm, G, Am, C], b: [Dm, Am, F, G] },
  // Noche y mar: la menor, lento.
  faro: { bpm: 58, a: [Am, F, Dm, Em], b: [Am, G, F, Em] },
  // Ruina con sol: fa mayor, el más claro de los tres.
  jardin: { bpm: 70, a: [F, C, Dm, G], b: [F, Am, Dm, C] },
};
const MENU: Piece = { bpm: 72, a: [], b: [] };
const END = { win: 80, lose: 54 };

export const TEAM_VOICE: Record<string, Voice> = { alba: 'horn', marea: 'sea', forja: 'anvil', espinas: 'pluck' };

/** Ritmos de frase (dos compases): galope, oleaje, tres-tres-dos y contratiempo. */
const RHYTHMS: Record<string, [number, number][][]> = {
  alba: [
    [[0, 1.5], [1.5, 0.25], [1.75, 0.25], [2, 2], [4, 1], [5, 1], [6, 2]],
    [[0, 1], [1, 1], [2, 2], [4, 3]],
  ],
  marea: [
    [[0, 3], [3, 1], [4, 3]],
    [[0, 2], [2, 1], [3, 2], [5, 3]],
  ],
  forja: [
    [[0, 1.5], [1.5, 1.5], [3, 1], [4, 1.5], [5.5, 2]],
    [[0, 0.5], [0.5, 1], [1.5, 1.5], [3, 3]],
  ],
  espinas: [
    [[0.5, 0.5], [1.5, 1], [3, 0.5], [3.5, 1.5], [5.5, 0.5], [6, 2]],
    [[0, 1], [1.5, 0.5], [2, 1.5], [4.5, 0.5], [5, 2]],
  ],
};

/** Re-fa-sol-la-do entre la3 y fa5: la tesitura de la melodía. */
const SCALE = [57, 60, 62, 65, 67, 69, 72, 74, 77];

/** Azar repetible: el mismo compás de la misma partida suena siempre igual. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Una nota larga a un semitono de otra del acorde rechina. */
export const clashes = (n: number, chord: number[]): boolean => chord.some((c) => [1, 11].includes((((n - c) % 12) + 12) % 12));

function near(n: number, chord: number[]): number {
  return SCALE.filter((s) => !clashes(s, chord)).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
}

/** Frase de dos compases: el motivo o un paseo por la escala que descansa en el acorde. */
function phrase(rnd: () => number, team: string, chord: number[], motif: boolean): Note[] {
  const set = RHYTHMS[team] ?? RHYTHMS.alba;
  const rhythm = set[Math.floor(rnd() * set.length)];
  let k = 2 + Math.floor(rnd() * 4);
  return rhythm.map(([at, d], j) => {
    k = Math.max(0, Math.min(SCALE.length - 1, k + (rnd() < 0.72 ? 1 : 2) * (rnd() < (k > 5 ? 0.3 : 0.55) ? 1 : -1)));
    let n = motif && j < MOTIF.length ? MOTIF[j] : SCALE[k];
    if (d >= 1 || j === rhythm.length - 1) n = near(n, chord);
    k = SCALE.indexOf(n);
    return { at, n, d, v: 0.55 + rnd() * 0.2 + (at % 4 === 0 ? 0.12 : 0), i: TEAM_VOICE[team] ?? 'horn' };
  });
}

/** Dieciséis compases en dos vueltas; de cada tres bloques, uno es para respirar: solo acordes sueltos. */
const BLOCK = 16;
export const breathing = (n: number): boolean => Math.floor(n / BLOCK) % 3 === 2;

export function chordAt(map: string, n: number): number[] {
  const p = PIECES[map] ?? PIECES.vado;
  const k = n % BLOCK;
  return (k < 8 ? p.a : p.b)[(k % 8) >> 1];
}

function battle(n: number, m: Mood, seed: number, still: boolean): Note[] {
  const out: Note[] = [];
  const k = n % BLOCK;
  const rest = breathing(n);
  const chord = chordAt(m.map, n);
  const rnd = dice(seed * 7919 + n * 104729);

  if (rest ? k % 4 === 0 : k % 2 === 0) for (const c of chord) out.push({ at: 0, n: c, d: 7.6, v: 0.5, i: 'pad' });
  if (m.map === 'faro' && k === 0) out.push({ at: 0, n: 69, d: 6, v: 0.3, i: 'bell' });
  if (m.map === 'jardin') for (let j = 0; j < 2; j++) if (rnd() < 0.35) out.push({ at: Math.floor(rnd() * 16) / 4, n: near([72, 74, 77][Math.floor(rnd() * 3)], chord) + 12, d: 0.4, v: 0.2 + rnd() * 0.15, i: 'drop' });

  // La melodía deja dos compases de aire al final de cada vuelta, y se calla si nadie juega.
  if (!rest && !m.hush && !still && k % 8 < 6) {
    const start = n - (n % 2);
    const say = dice(seed * 31 + start * 6151);
    if (start % BLOCK === 0 || say() < 0.62) for (const x of phrase(say, m.team, chord, start % BLOCK === 0 || say() < 0.3)) if (x.at >= (n % 2) * BAR && x.at < (n % 2) * BAR + BAR) out.push({ ...x, at: x.at % BAR });
  }

  const drum = (at: number, v: number) => out.push({ at, n: 38, d: 0.5, v, i: 'drum' });
  if (m.threat) {
    // Latido, y un roce mi-fa cada cuatro compases. Es el único momento incómodo de la música.
    for (const b of [0, 2]) {
      drum(b, 0.6);
      drum(b + 0.45, 0.38);
    }
    if (n % 4 === 0) for (const x of [64, 65]) out.push({ at: 0, n: x, d: 6, v: 0.32, i: 'rub' });
  } else if (m.heat && !rest) {
    if (m.hush) drum(0, 0.32);
    else {
      for (const [at, v] of m.heat === 2 ? [[0, 0.5], [1.5, 0.34], [3, 0.4]] : [[0, 0.44], [2.5, 0.28]]) drum(at, v);
      if (k % 8 === 7) drum(3.5, 0.36);
    }
  }
  if (m.heat && !rest && k % 2 === 0) out.push({ at: 0, n: chord[0] - (chord[0] > 52 ? 12 : 0), d: 5, v: 0.5, i: 'bass' });
  if ((m.heat === 2 || m.edge) && !rest && !m.hush && !still) {
    const up = m.edge ? 12 : 0;
    // Tres-tres-dos sobre las notas del acorde.
    [0, 1, 2, 0, 1, 2, 0, 1].forEach((c, j) => out.push({ at: j / 2, n: chord[c] + 12 + up, d: 0.4, v: j === 0 || j === 3 || j === 6 ? 0.46 : 0.26, i: 'tick' }));
  }
  return out;
}

/** El tema: ocho compases. Suena dos veces, la segunda con metales, y deja sitio al silencio. */
const THEME: [number, number, number][] = [
  [0, 62, 1], [1, 69, 1], [2, 67, 2],
  [4, 72, 3], [7, 69, 1],
  [8, 65, 1], [9, 72, 1], [10, 69, 2],
  [12, 67, 3],
  [16, 62, 1], [17, 69, 1], [18, 67, 1], [19, 69, 1],
  [20, 72, 2], [22, 76, 2],
  [24, 74, 1.5], [25.5, 72, 0.5], [26, 69, 1], [27, 67, 1],
  [28, 62, 4],
];
const THEME_CHORDS = [Dm, C, F, G, Dm, Am, G, Dm];
export const MENU_BARS = 22;

function menu(n: number): Note[] {
  if (n >= MENU_BARS) return [];
  const second = n >= 10;
  const k = second ? n - 10 : n;
  const out: Note[] = (THEME_CHORDS[k] ?? (k % 2 ? [] : Dm)).map((c) => ({ at: 0, n: c, d: k > 7 ? 7.5 : 3.9, v: 0.42, i: 'pad' as const }));
  for (const [at, note, d] of THEME) if (at >> 2 === k) out.push({ at: at % 4, n: note, d, v: second ? 0.5 : 0.6, i: second ? 'horn' : 'bell' });
  if (second && k < 8) out.push({ at: 0, n: THEME_CHORDS[k][0] - (THEME_CHORDS[k][0] > 52 ? 12 : 0), d: 3.5, v: 0.4, i: 'bass' });
  return out;
}

function win(n: number, team: string): Note[] {
  const i = TEAM_VOICE[team] ?? 'horn';
  const on = (c: number[]): Note[] => c.map((x) => ({ at: 0, n: x, d: 4.2, v: 0.6, i: 'pad' }));
  const hit = (at: number, v: number): Note => ({ at, n: 38, d: 0.5, v, i: 'drum' });
  const say = (l: [number, number, number][]): Note[] => l.map(([at, x, d]) => ({ at, n: x, d, v: 0.8, i }));
  // El do que el motivo siempre deja en el aire llega por fin a casa, en do mayor.
  if (n === 0) return [...on(F), hit(0, 0.6), ...say([[0, 62, 1], [1, 69, 1], [2, 67, 2]])];
  if (n === 1) return [...on(G), hit(0, 0.5), hit(3, 0.4), hit(3.5, 0.5), ...say([[0, 69, 1], [1, 71, 1], [2, 74, 2]])];
  if (n === 2) return [...on([48, 55, 64]), hit(0, 0.7), ...say([[0, 72, 5]]), ...[76, 79, 84].map((x, j) => ({ at: 1 + j / 2, n: x, d: 3, v: 0.42, i: 'bell' as const }))];
  return [];
}

function lose(n: number, team: string): Note[] {
  const i = TEAM_VOICE[team] ?? 'horn';
  const on = (c: number[]): Note[] => c.map((x) => ({ at: 0, n: x, d: 4.2, v: 0.5, i: 'pad' }));
  if (n === 0) return [...on(Am), { at: 0, n: 72, d: 2, v: 0.5, i }, { at: 2, n: 67, d: 2, v: 0.45, i }];
  if (n === 1) return [...on(F), { at: 0, n: 69, d: 4, v: 0.42, i }];
  if (n === 2) return [...on([38, 50, 57]), { at: 0, n: 62, d: 5, v: 0.4, i }, { at: 0, n: 38, d: 0.5, v: 0.4, i: 'drum' }];
  return [];
}

export const tempo = (m: Mood): number => (m.scene === 'win' || m.scene === 'lose' ? END[m.scene] : m.scene === 'menu' ? MENU.bpm : (PIECES[m.map] ?? PIECES.vado).bpm);

/** Las notas del compás `n` de la escena. `still`: el jugador lleva un rato pensando. */
export function bar(n: number, m: Mood, seed = 1, still = false): Note[] {
  switch (m.scene) {
    case 'menu': return menu(n);
    case 'battle': return battle(n, m, seed, still);
    case 'win': return win(n, m.team);
    case 'lose': return lose(n, m.team);
    default: return [];
  }
}

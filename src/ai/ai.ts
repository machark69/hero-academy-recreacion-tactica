import { applyAction, endTurn, legalActions, makeRng, other } from '../engine';
import type { Action, GameState, PlayerId } from '../engine';
import { evalEnd, evalMid, WEIGHTS, type Weights } from './evaluate';

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: { id: Difficulty; name: string; desc: string }[] = [
  { id: 'easy', name: 'Aprendiz', desc: 'Comete errores y apenas mira tus amenazas.' },
  { id: 'medium', name: 'Veterano', desc: 'Elige la mejor acción paso a paso y vigila tus golpes.' },
  { id: 'hard', name: 'Maestro', desc: 'Planifica el turno entero y anticipa tu respuesta.' },
];

interface Node {
  state: GameState;
  plan: Action[];
  score: number;
}

const MIN_GAIN = 8;

/** Acciones candidatas (todas las legales salvo terminar). */
function candidates(s: GameState): Action[] {
  return legalActions(s).filter((a) => a.type !== 'end');
}

const step = (s: GameState, a: Action): GameState => applyAction(s, a, false).state;

function scoreOf(s: GameState, p: PlayerId, w: Weights): number {
  return evalMid(s, p, w);
}

/**
 * Voraz: recorre el turno eligiendo en cada paso la acción con mejor evaluación a mitad de turno
 * (sin repetir estados) y devuelve el prefijo cuya evaluación final es la mejor, incluido no hacer nada.
 */
export function greedyPlan(s0: GameState, w: Weights = WEIGHTS, noise?: { rng: () => number; blunder: number; stop: number }): Action[] {
  const p = s0.current;
  const plan: Action[] = [];
  let s = s0;
  let bestLen = 0;
  let bestEnd = evalEnd(s0, p, w);
  const seen = new Set<string>([signature(s0)]);
  let guard = 0;
  while (s.ap > 0 && s.winner === null && s.current === p && guard++ < 12) {
    let pick: { a: Action; st: GameState; sc: number } | undefined;
    const scored: { a: Action; st: GameState; sc: number }[] = [];
    for (const a of candidates(s)) {
      const st = step(s, a);
      if (st.winner === p) return [...plan, a];
      const sig = signature(st);
      if (seen.has(sig)) continue;
      const sc = scoreOf(st, p, w);
      scored.push({ a, st, sc });
      if (!pick || sc > pick.sc) pick = { a, st, sc };
    }
    if (!pick) break;
    if (noise) {
      if (noise.rng() < noise.stop && plan.length >= 2) break;
      if (noise.rng() < noise.blunder) {
        scored.sort((x, y) => y.sc - x.sc);
        pick = scored[Math.floor(noise.rng() * Math.min(6, scored.length))];
      }
    }
    plan.push(pick.a);
    s = pick.st;
    seen.add(signature(s));
    const end = evalEnd(s, p, w);
    if (end > bestEnd + MIN_GAIN * (plan.length - bestLen) || (noise && end >= bestEnd)) {
      bestEnd = end;
      bestLen = plan.length;
    }
  }
  return plan.slice(0, bestLen);
}

function signature(s: GameState): string {
  let k = `${s.ap}|${s.players[s.current].hand.length}|`;
  for (const u of s.units) k += `${u.id}:${u.x},${u.y},${u.hp},${u.ko ? 1 : 0},${u.items.length},${u.scroll},${u.shell ? 1 : 0};`;
  for (const c of s.crystals) k += `${c.hp};`;
  return k;
}

/** Respuesta estimada del rival (sin ver su mano) y valoración desde el punto de vista de `p`. */
function afterResponse(s: GameState, p: PlayerId, w: Weights): number {
  if (s.winner !== null) return evalEnd(s, p, w);
  let t = endTurn(s).state;
  if (t.winner !== null) return evalEnd(t, p, w);
  const q = other(p);
  t = { ...t, players: t.current === q ? (q === 0 ? [{ ...t.players[0], hand: [] }, t.players[1]] : [t.players[0], { ...t.players[1], hand: [] }]) : t.players };
  for (const a of greedyPlan(t, w)) t = step(t, a);
  if (t.winner !== null) return evalEnd(t, p, w);
  // Al empezar mi siguiente turno: lo que tengo, lo que puedo hacer y lo que me pueden hacer después.
  const mine = evalEnd({ ...t, current: p, ap: 0 }, p, { ...w, threat: w.threat * 0.5 });
  return mine;
}

/** Búsqueda en haz sobre secuencias de acciones del turno + respuesta simulada del rival. */
export function beamPlan(s0: GameState, w: Weights = WEIGHTS, width = 6, topFinals = 4): Action[] {
  const p = s0.current;
  let beam: Node[] = [{ state: s0, plan: [], score: scoreOf(s0, p, w) }];
  const finals: Node[] = [{ state: s0, plan: [], score: evalEnd(s0, p, w) }];
  for (let depth = 0; depth < 8; depth++) {
    const seen = new Set<string>();
    const children: Node[] = [];
    for (const node of beam) {
      const s = node.state;
      if (s.ap <= 0 || s.winner !== null || s.current !== p) continue;
      for (const a of candidates(s)) {
        const st = step(s, a);
        if (st.winner === p) return [...node.plan, a];
        const sig = signature(st);
        if (seen.has(sig)) continue;
        seen.add(sig);
        children.push({ state: st, plan: [...node.plan, a], score: scoreOf(st, p, w) });
      }
    }
    if (children.length === 0) break;
    children.sort((x, y) => y.score - x.score);
    beam = children.slice(0, width);
    for (const n of beam) finals.push({ state: n.state, plan: n.plan, score: evalEnd(n.state, p, w) });
  }
  finals.sort((x, y) => y.score - x.score);
  const top = finals.slice(0, topFinals);
  let best = top[0];
  let bestScore = -Infinity;
  for (const n of top) {
    const sc = afterResponse(n.state, p, w) + n.score * 0.25;
    if (sc > bestScore) {
      bestScore = sc;
      best = n;
    }
  }
  return best.plan;
}

/** Plan completo del turno para el jugador actual. Siempre termina con "end". */
export function planTurn(s: GameState, difficulty: Difficulty, seed = 1): Action[] {
  if (s.winner !== null) return [];
  let plan: Action[];
  if (difficulty === 'hard') plan = beamPlan(s);
  else if (difficulty === 'medium') plan = greedyPlan(s);
  else plan = greedyPlan(s, { ...WEIGHTS, threat: 0.25, pressure: 0.1, opportunity: 0.3 }, { rng: makeRng(seed ^ (s.turn * 7919)), blunder: 0.3, stop: 0.12 });
  return [...plan, { type: 'end' }];
}

import { describe, expect, it } from 'vitest';
import { applyAction, FACTIONS, MAPS, newGame } from '../src/engine';
import type { Action, GameState } from '../src/engine';
import { beamPlan, greedyPlan, planTurn, type Difficulty } from '../src/ai/ai';
import { evalEnd, evalMid, strike, urgency, WEIGHTS } from '../src/ai/evaluate';
import { blank, crystal, place } from './helpers';

function playPlan(s: GameState, plan: Action[]): GameState {
  let st = s;
  for (const a of plan) {
    st = applyAction(st, a).state; // con validación: lanza si la IA propone algo ilegal
    if (st.winner !== null) break;
  }
  return st;
}

describe('IA', () => {
  it.each<Difficulty>(['easy', 'medium', 'hard'])('planTurn (%s) devuelve acciones legales y termina el turno', (d) => {
    const s = newGame({ factions: ['alba', 'forja'], mapId: 'vado', seed: 11, first: 0, firstTurnAp: 5 });
    const plan = planTurn(s, d, 3);
    expect(plan.at(-1)).toEqual({ type: 'end' });
    expect(plan.length).toBeGreaterThan(1);
    const after = playPlan(s, plan);
    expect(after.current).toBe(1);
  });

  it('es determinista con la misma semilla', () => {
    const s = newGame({ factions: ['marea', 'espinas'], mapId: 'faro', seed: 5, first: 1 });
    expect(planTurn(s, 'easy', 9)).toEqual(planTurn(s, 'easy', 9));
    expect(planTurn(s, 'medium', 1)).toEqual(planTurn(s, 'medium', 2));
  });

  it('no planifica nada en una partida terminada', () => {
    const s = blank();
    s.winner = 0;
    expect(planTurn(s, 'medium')).toEqual([]);
  });

  it.each<Difficulty>(['medium', 'hard'])('remata el último cristal si puede (%s)', (d) => {
    const s = blank();
    place(s, 'alba_ballestera', 0, 5, 1);
    place(s, 'alba_guardian', 1, 8, 4);
    crystal(s, 7, 1).hp = 200;
    crystal(s, 7, 3).hp = 0;
    const plan = planTurn(s, d);
    const after = playPlan(s, plan);
    expect(after.winner).toBe(0);
  });

  it('noquea a una unidad débil a su alcance en vez de pasar', () => {
    const s = blank();
    const b = place(s, 'alba_ballestera', 0, 3, 2);
    const v = place(s, 'alba_clariga', 1, 5, 2, { hp: 150 });
    place(s, 'alba_guardian', 1, 8, 0);
    const plan = greedyPlan(s);
    expect(plan.some((a) => a.type === 'attack' && a.unit === b.id && a.x === v.x && a.y === v.y)).toBe(true);
  });

  it('beamPlan y greedyPlan nunca proponen acciones ilegales en varios estados', () => {
    for (let i = 0; i < 4; i++) {
      let s = newGame({ factions: [FACTIONS[i].id, FACTIONS[3 - i].id], mapId: MAPS[i % 3].id, seed: 100 + i, first: 0 });
      for (let t = 0; t < 6 && s.winner === null; t++) {
        const plan = t % 2 ? [...beamPlan(s, WEIGHTS, 3, 2), { type: 'end' } as Action] : planTurn(s, 'medium', t);
        s = playPlan(s, plan);
      }
      expect(s.turn).toBeGreaterThan(1);
    }
  });

  it('la evaluación es simétrica en posiciones espejo y la victoria domina', () => {
    // Mapa y unidades en espejo, sin manos: ambos bandos valoran igual su posición.
    const s = blank();
    place(s, 'alba_guardian', 0, 2, 2);
    place(s, 'alba_guardian', 1, 6, 2);
    expect(Math.abs(evalEnd(s, 0) - evalEnd(s, 1))).toBeLessThan(10);
    // Ventaja material: quien tiene una unidad más se valora mejor.
    place(s, 'alba_ballestera', 0, 1, 0);
    expect(evalEnd(s, 0)).toBeGreaterThan(evalEnd(s, 1));
    const w = { ...s, winner: 0 as const };
    expect(evalEnd(w, 0)).toBeGreaterThan(1e6);
    expect(evalEnd(w, 1)).toBeLessThan(-1e6);
    expect(evalMid(w, 0)).toBeGreaterThan(1e6);
  });

  it('strike estima mayor presión con más acciones y la urgencia crece con los turnos', () => {
    const s = blank();
    place(s, 'alba_ballestera', 0, 4, 1);
    place(s, 'alba_guardian', 1, 8, 4);
    expect(strike(s, 0, 5, WEIGHTS)).toBeGreaterThanOrEqual(strike(s, 0, 1, WEIGHTS));
    expect(urgency({ ...s, turn: 10 })).toBe(0);
    expect(urgency({ ...s, turn: 60 })).toBeGreaterThan(urgency({ ...s, turn: 30 }));
    expect(urgency({ ...s, turn: 500 })).toBe(3);
  });

  it('una partida completa IA contra IA termina sin acciones ilegales', () => {
    let s = newGame({ factions: ['forja', 'marea'], mapId: 'jardin', seed: 77, first: 0 });
    let turns = 0;
    while (s.winner === null && turns++ < 200) s = playPlan(s, planTurn(s, 'easy', turns));
    expect(s.winner).not.toBeNull();
  });
});

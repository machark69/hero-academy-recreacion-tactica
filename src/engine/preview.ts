import { applyAction, isLegal } from './rules';
import type { Action, GameEvent, GameState, TargetRef } from './types';

export interface PreviewHit {
  target: TargetRef;
  x: number;
  y: number;
  amount: number;
  heal: boolean;
  ko: boolean;
  hpAfter: number;
  maxHp: number;
}

export interface Preview {
  hits: PreviewHit[];
  events: GameEvent[];
  win: boolean;
}

/** Vista previa exacta: el motor es determinista, así que basta con aplicar la acción sobre una copia. */
export function previewAction(s: GameState, a: Action): Preview | null {
  if (a.type === 'end' || !isLegal(s, a)) return null;
  const { events } = applyAction(s, a);
  const hits: PreviewHit[] = [];
  for (const e of events) {
    if (e.t === 'damage' || e.t === 'heal') {
      // Una unidad cae (KO) o un cristal se rompe justo cuando un golpe lo deja a 0: es lo único que los provoca.
      hits.push({ target: e.target, x: e.x, y: e.y, amount: e.amount, heal: e.t === 'heal', ko: e.t === 'damage' && e.hp <= 0, hpAfter: e.hp, maxHp: e.maxHp });
    } else if (e.t === 'revive') {
      hits.push({ target: { kind: 'unit', id: e.unit }, x: e.x, y: e.y, amount: e.hp, heal: true, ko: false, hpAfter: e.hp, maxHp: e.maxHp });
    }
  }
  return { hits, events, win: events.some((e) => e.t === 'win') };
}

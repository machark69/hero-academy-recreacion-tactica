import { describe, expect, it } from 'vitest';
import {
  applyAction, deployOptions, endTurn, healOptions, isLegal, itemOptions, legalActions, moveOptions, previewAction,
} from '../src/engine';
import { itemDef, unitDef } from '../src/engine';
import { act, blank, crystal, place, U } from './helpers';

const GU = unitDef('alba_guardian');

const has = (list: { x: number; y: number }[], x: number, y: number) => list.some((p) => p.x === x && p.y === y);

describe('movimiento', () => {
  it('se mueve hasta su velocidad en distancia Manhattan', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const opts = moveOptions(s, g);
    expect(has(opts, 4, 0)).toBe(true);
    expect(has(opts, 5, 0)).toBe(false);
    expect(has(opts, 2, 2)).toBe(true);
    expect(has(opts, 3, 1)).toBe(true);
    const r = act(s, { type: 'move', unit: g.id, x: 4, y: 0 });
    expect(U(r.state, g.id)).toMatchObject({ x: 4, y: 0 });
    const mv = r.events.find((e) => e.t === 'move');
    expect(mv && mv.t === 'move' && mv.path).toEqual([{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }]);
  });

  it('salta por encima de cualquier unidad, pero no termina sobre una en pie', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    place(s, 'alba_ballestera', 0, 3, 0);
    place(s, 'alba_ballestera', 1, 2, 1);
    const opts = moveOptions(s, g);
    expect(has(opts, 4, 0)).toBe(true);
    expect(has(opts, 2, 2)).toBe(true);
    expect(has(opts, 3, 0)).toBe(false);
    expect(has(opts, 2, 1)).toBe(false);
    // Sin un camino libre de igual longitud, la animación es un salto directo.
    const r = act(s, { type: 'move', unit: g.id, x: 2, y: 2 });
    const mv = r.events.find((e) => e.t === 'move');
    expect(mv && mv.t === 'move' && mv.path).toEqual([{ x: 2, y: 0 }, { x: 2, y: 2 }]);
    // Si hay un rodeo igual de corto, camina por él.
    const r2 = act(s, { type: 'move', unit: g.id, x: 3, y: 1 });
    const mv2 = r2.events.find((e) => e.t === 'move');
    expect(mv2 && mv2.t === 'move' && mv2.path).toEqual([{ x: 2, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 1 }]);
  });

  it('no puede terminar en un cristal ni en una casilla de despliegue rival', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 1);
    expect(has(moveOptions(s, g), 1, 1)).toBe(false);
    expect(has(moveOptions(s, g), 0, 1)).toBe(true);
    const g2 = place(s, 'alba_guardian', 0, 6, 0);
    expect(has(moveOptions(s, g2), 8, 0)).toBe(false);
    expect(has(moveOptions(s, g2), 7, 0)).toBe(true);
    // Ni siquiera para pisotear un cadáver.
    place(s, 'alba_ballestera', 1, 8, 4, { ko: true, hp: 0 });
    const g3 = place(s, 'alba_guardian', 0, 7, 4);
    expect(has(moveOptions(s, g3), 8, 4)).toBe(false);
    // Las propias sí.
    const g4 = place(s, 'alba_guardian', 0, 1, 4);
    expect(has(moveOptions(s, g4), 0, 4)).toBe(true);
  });

  it('pisotear un cadáver enemigo lo elimina para siempre', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const corpse = place(s, 'alba_ballestera', 1, 3, 0, { ko: true, hp: 0 });
    const opts = moveOptions(s, g);
    expect(opts.find((o) => o.x === 3 && o.y === 0)?.stomp).toBe(true);
    const r = act(s, { type: 'move', unit: g.id, x: 3, y: 0 });
    expect(r.state.units.some((u) => u.id === corpse.id)).toBe(false);
    expect(r.events.some((e) => e.t === 'stomp')).toBe(true);
  });

  it('se puede pisotear un cadáver propio, salvo con un sanador (que lo reanima)', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const own = place(s, 'alba_ballestera', 0, 3, 0, { ko: true, hp: 0 });
    expect(moveOptions(s, g).find((o) => o.x === 3 && o.y === 0)?.stomp).toBe(true);
    const r = act(s, { type: 'move', unit: g.id, x: 3, y: 0 });
    expect(r.state.units.some((u) => u.id === own.id)).toBe(false);
    const s2 = blank();
    const c = place(s2, 'alba_clariga', 0, 2, 0);
    place(s2, 'alba_ballestera', 0, 3, 0, { ko: true, hp: 0 });
    expect(has(moveOptions(s2, c), 3, 0)).toBe(false);
    expect(has(healOptions(s2, c), 3, 0)).toBe(true);
  });

  it('el Leviatán cura 300 y gana +100 de vida máxima al pisotear un cadáver enemigo', () => {
    const s = blank('marea', 'alba');
    const l = place(s, 'marea_leviatan', 0, 2, 0, { hp: 500 });
    place(s, 'alba_ballestera', 1, 3, 0, { ko: true, hp: 0 });
    place(s, 'marea_coloso', 0, 2, 1, { ko: true, hp: 0 });
    const r = act(s, { type: 'move', unit: l.id, x: 3, y: 0 });
    expect(U(r.state, l.id)).toMatchObject({ hp: 800, maxHp: 1050, x: 3, y: 0 });
    // Un cadáver propio no lo alimenta.
    const r2 = act(s, { type: 'move', unit: l.id, x: 2, y: 1 });
    expect(U(r2.state, l.id)).toMatchObject({ hp: 500, maxHp: 950 });
  });

  it('el engranaje veloz da +1 de movimiento', () => {
    const s = blank('forja', 'alba');
    const g = place(s, 'forja_automata', 0, 2, 0, { items: ['forja_engranaje'] });
    expect(has(moveOptions(s, g), 5, 0)).toBe(true);
  });

  it('las unidades KO y las del rival no se mueven', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0, { ko: true, hp: 0 });
    const e = place(s, 'alba_guardian', 1, 6, 0);
    expect(moveOptions(s, g)).toEqual([]);
    expect(moveOptions(s, e)).toEqual([]);
  });
});

describe('despliegue y mano', () => {
  it('despliega solo en casillas de despliegue propias sin unidad en pie', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian', 'alba_coraza'];
    expect(deployOptions(s, 0)).toEqual([{ x: 0, y: 0 }, { x: 0, y: 4 }]);
    place(s, 'alba_ballestera', 1, 0, 4);
    const opts = deployOptions(s, 0);
    expect(opts).toEqual([{ x: 0, y: 0 }]);
    expect(isLegal(s, { type: 'deploy', hand: 0, x: 0, y: 4 })).toBe(false);
    expect(isLegal(s, { type: 'deploy', hand: 0, x: 0, y: 2 })).toBe(false);
    expect(isLegal(s, { type: 'deploy', hand: 1, x: 0, y: 0 })).toBe(false);
    expect(isLegal(s, { type: 'deploy', hand: 0, x: 8, y: 0 })).toBe(false);
    const r = act(s, { type: 'deploy', hand: 0, x: 0, y: 0 });
    const u = r.state.units.find((v) => v.def === 'alba_guardian')!;
    expect(u).toMatchObject({ owner: 0, x: 0, y: 0, hp: GU.hp });
    expect(r.state.players[0].hand).toEqual(['alba_coraza']);
    expect(r.state.ap).toBe(4);
  });

  it('desplegar sobre un cadáver en la casilla de despliegue lo pisotea', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian'];
    const own = place(s, 'alba_ballestera', 0, 0, 0, { ko: true, hp: 0 });
    const foe = place(s, 'alba_ballestera', 1, 0, 4, { ko: true, hp: 0 });
    expect(deployOptions(s, 0)).toEqual([{ x: 0, y: 0 }, { x: 0, y: 4 }]);
    const r = act(s, { type: 'deploy', hand: 0, x: 0, y: 0 });
    expect(r.state.units.some((u) => u.id === own.id)).toBe(false);
    expect(r.events.find((e) => e.t === 'remove')).toMatchObject({ unit: own.id, reason: 'stomp' });
    s.players[0].hand = ['alba_guardian'];
    const r2 = act(s, { type: 'deploy', hand: 0, x: 0, y: 4 });
    expect(r2.state.units.some((u) => u.id === foe.id)).toBe(false);
  });

  it('devolver una ficha a la bolsa cuesta 1 acción', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian', 'alba_coraza'];
    const bag = s.players[0].bag.length;
    const r = act(s, { type: 'discard', hand: 1 });
    expect(r.state.players[0].hand).toEqual(['alba_guardian']);
    expect(r.state.players[0].bag.length).toBe(bag + 1);
    expect(r.state.ap).toBe(4);
    expect(isLegal(s, { type: 'discard', hand: 5 })).toBe(false);
  });

  it('la mano se rellena hasta 6 al terminar el turno', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian'];
    const r = endTurn(s);
    expect(r.state.players[0].hand).toHaveLength(6);
    expect(r.events.some((e) => e.t === 'draw')).toBe(true);
  });

  it('si la bolsa está vacía la mano no se rellena', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian'];
    s.players[0].bag = [];
    const r = endTurn(s);
    expect(r.state.players[0].hand).toEqual(['alba_guardian']);
  });
});

describe('curación y reanimación', () => {
  it('la Clériga cura 3× su poder sin pasarse del máximo', () => {
    const s = blank();
    const c = place(s, 'alba_clariga', 0, 2, 0);
    const g = place(s, 'alba_guardian', 0, 3, 0, { hp: 300 });
    const g2 = place(s, 'alba_guardian', 0, 2, 1, { hp: GU.hp - 100 });
    const r = act(s, { type: 'heal', unit: c.id, x: 3, y: 0 });
    expect(U(r.state, g.id).hp).toBe(300 + 3 * unitDef('alba_clariga').power);
    expect(U(act(r.state, { type: 'heal', unit: c.id, x: 2, y: 1 }).state, g2.id).hp).toBe(GU.hp);
  });

  it('revive con 2× su poder', () => {
    const s = blank();
    const c = place(s, 'alba_clariga', 0, 2, 0);
    const g = place(s, 'alba_guardian', 0, 4, 0, { hp: 0, ko: true });
    const r = act(s, { type: 'heal', unit: c.id, x: 4, y: 0 });
    expect(U(r.state, g.id)).toMatchObject({ ko: false, hp: 400 });
    expect(r.events.some((e) => e.t === 'revive')).toBe(true);
  });

  it('no puede curarse a sí misma, ni a aliados sanos, ni a enemigos', () => {
    const s = blank();
    const c = place(s, 'alba_clariga', 0, 2, 0, { hp: 100 });
    place(s, 'alba_guardian', 0, 3, 0);
    place(s, 'alba_guardian', 1, 2, 1, { hp: 100 });
    expect(healOptions(s, c)).toEqual([]);
  });

  it('las unidades sin curación no tienen objetivos de curación', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    place(s, 'alba_guardian', 0, 3, 0, { hp: 100 });
    expect(healOptions(s, g)).toEqual([]);
  });

  it('la Druida cura también a los aliados adyacentes al objetivo', () => {
    const s = blank('espinas', 'alba');
    const d = place(s, 'espinas_druida', 0, 2, 0);
    const t = place(s, 'espinas_bestia', 0, 4, 0, { hp: 100 });
    const n = place(s, 'espinas_bestia', 0, 4, 1, { hp: 100 });
    const far = place(s, 'espinas_bestia', 0, 6, 0, { hp: 100 });
    const r = act(s, { type: 'heal', unit: d.id, x: 4, y: 0 });
    expect(U(r.state, t.id).hp).toBe(100 + 500);
    expect(U(r.state, n.id).hp).toBe(100 + 200);
    expect(U(r.state, far.id).hp).toBe(100);
  });

  it('la Mecánica repara cristales propios dañados', () => {
    const s = blank('forja', 'alba');
    const m = place(s, 'forja_mecanica', 0, 2, 1);
    s.crystals.find((c) => c.x === 1 && c.y === 1)!.hp = 4000;
    expect(has(healOptions(s, m), 1, 1)).toBe(true);
    const r = act(s, { type: 'heal', unit: m.id, x: 1, y: 1 });
    expect(crystal(r.state, 1, 1).hp).toBe(4200);
    expect(has(healOptions(r.state, m), 1, 1)).toBe(false);
    expect(endTurn(endTurn(r.state).state).state.repairUsed).toBe(false);
    s.crystals.find((c) => c.x === 1 && c.y === 1)!.hp = 0;
    expect(has(healOptions(s, m), 1, 1)).toBe(false);
  });
});

describe('ítems', () => {
  it('la armadura suma resistencia y +10 % de vida, y no se puede equipar dos veces', () => {
    const s = blank();
    s.players[0].hand = ['alba_coraza', 'alba_coraza'];
    const g = place(s, 'alba_guardian', 0, 5, 0);
    const a = place(s, 'alba_ballestera', 1, 8, 0);
    const r = act(s, { type: 'item', hand: 0, x: 5, y: 0 });
    expect(U(r.state, g.id).items).toEqual(['alba_coraza']);
    expect(itemOptions(r.state, 0, 'alba_coraza').some((p) => p.x === 5 && p.y === 0)).toBe(false);
    const bonus = Math.round(GU.hp * 0.1);
    expect(U(r.state, g.id)).toMatchObject({ maxHp: GU.hp + bonus, hp: GU.hp + bonus });
    const st = { ...r.state, current: 1 as const, ap: 5 };
    expect(U(act(st, { type: 'attack', unit: a.id, x: 5, y: 0 }).state, g.id).hp).toBe(GU.hp + bonus - Math.round(unitDef('alba_ballestera').power * (1 - GU.physRes - 0.2)));
  });

  it('el casco sube la vida máxima un 10 %', () => {
    const s = blank();
    s.players[0].hand = ['alba_yelmo'];
    const g = place(s, 'alba_guardian', 0, 2, 0, { hp: 500 });
    const r = act(s, { type: 'item', hand: 0, x: 2, y: 0 });
    expect(U(r.state, g.id)).toMatchObject({ maxHp: GU.hp + Math.round(GU.hp * 0.1), hp: 500 + Math.round(GU.hp * 0.1) });
  });

  it('la poción cura 1000 o revive con 100, a cualquier distancia', () => {
    const s = blank();
    s.players[0].hand = ['alba_elixir', 'alba_elixir'];
    const a = place(s, 'alba_guardian', 0, 2, 0, { hp: 100 });
    const b = place(s, 'alba_guardian', 0, 4, 0, { hp: 0, ko: true });
    const full = place(s, 'alba_guardian', 0, 6, 0);
    expect(itemOptions(s, 0, 'alba_elixir').some((p) => p.x === full.x && p.y === full.y)).toBe(false);
    const r1 = act(s, { type: 'item', hand: 0, x: 2, y: 0 });
    expect(U(r1.state, a.id).hp).toBe(Math.min(GU.hp, 1100));
    const r2 = act(r1.state, { type: 'item', hand: 0, x: 4, y: 0 });
    expect(U(r2.state, b.id)).toMatchObject({ ko: false, hp: 100 });
  });

  it('pergamino y concha se aplican una sola vez', () => {
    const s = blank('marea', 'alba');
    s.players[0].hand = ['marea_concha'];
    const g = place(s, 'marea_coloso', 0, 2, 0);
    const r = act(s, { type: 'item', hand: 0, x: 2, y: 0 });
    expect(U(r.state, g.id).shell).toBe(true);
    expect(itemOptions(r.state, 0, 'marea_concha')).toEqual([]);
    const s2 = blank();
    s2.players[0].hand = ['alba_pergamino'];
    const g2 = place(s2, 'alba_guardian', 0, 2, 0);
    const r2 = act(s2, { type: 'item', hand: 0, x: 2, y: 0 });
    expect(U(r2.state, g2.id).scroll).toBe(3);
    expect(itemOptions(r2.state, 0, 'alba_pergamino')).toEqual([]);
  });

  it('la Llamarada daña 3×3 a enemigos y cristales y destruye cadáveres enemigos', () => {
    const s = blank();
    s.players[0].hand = ['alba_llamarada'];
    const e1 = place(s, 'alba_guardian', 1, 6, 1);
    const e2 = place(s, 'alba_guardian', 1, 8, 2, { items: ['alba_yelmo'], maxHp: 1100, hp: 1100 });
    const corpse = place(s, 'alba_guardian', 1, 6, 2, { ko: true, hp: 0 });
    const ally = place(s, 'alba_guardian', 0, 6, 3);
    const r = act(s, { type: 'item', hand: 0, x: 7, y: 2 });
    expect(U(r.state, e1.id).hp).toBe(GU.hp - 350);
    expect(U(r.state, e2.id).hp).toBe(1100 - 280);
    expect(r.state.units.some((u) => u.id === corpse.id)).toBe(false);
    expect(U(r.state, ally.id).hp).toBe(GU.hp);
    expect(crystal(r.state, 7, 1).hp).toBe(4150);
    expect(crystal(r.state, 7, 3).hp).toBe(4150);
  });

  it('la Bomba de brea hace daño extra a cristales', () => {
    const s = blank('forja', 'alba');
    s.players[0].hand = ['forja_bomba'];
    const r = act(s, { type: 'item', hand: 0, x: 7, y: 2 });
    expect(crystal(r.state, 7, 1).hp).toBe(4500 - Math.round(300 * itemDef('forja_bomba').aoe!.crystalMult!));
  });

  it('el Remolino cura a los aliados del área', () => {
    const s = blank('marea', 'alba');
    s.players[0].hand = ['marea_remolino'];
    const ally = place(s, 'marea_coloso', 0, 4, 1, { hp: 500 });
    const e = place(s, 'alba_ballestera', 1, 5, 1);
    const r = act(s, { type: 'item', hand: 0, x: 4, y: 1 });
    expect(U(r.state, ally.id).hp).toBe(750);
    expect(U(r.state, e.id).hp).toBe(550);
  });

  it('la Nube de esporas envenena a los supervivientes', () => {
    const s = blank('espinas', 'alba');
    s.players[0].hand = ['espinas_esporas'];
    const e = place(s, 'alba_ballestera', 1, 5, 0);
    const weak = place(s, 'alba_ballestera', 1, 4, 0, { hp: 100 });
    const r = act(s, { type: 'item', hand: 0, x: 5, y: 0 });
    expect(U(r.state, e.id)).toMatchObject({ hp: 600, poison: 2 });
    expect(U(r.state, weak.id)).toMatchObject({ ko: true, poison: 0 });
  });

  it('los hechizos de área solo se pueden lanzar donde afectan a algo', () => {
    const s = blank('marea', 'alba');
    for (const c of s.crystals) c.hp = 0;
    expect(itemOptions(s, 0, 'marea_remolino')).toEqual([]);
    place(s, 'marea_coloso', 0, 0, 0, { hp: 10 });
    expect(itemOptions(s, 0, 'marea_remolino')).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]);
  });

  it('Semilla vital regenera al inicio del turno', () => {
    const s = blank('espinas', 'alba');
    s.current = 1;
    const b = place(s, 'espinas_bestia', 0, 2, 0, { hp: 500, items: ['espinas_semilla'] });
    expect(U(endTurn(s).state, b.id).hp).toBe(600);
  });
});

describe('fin de turno', () => {
  it('cambia de jugador, sube el turno y da 5 acciones', () => {
    const s = blank();
    s.ap = 0;
    const r = endTurn(s);
    expect(r.state).toMatchObject({ current: 1, turn: 4, ap: 5 });
    expect(r.events.some((e) => e.t === 'turn')).toBe(true);
  });

  it('el cadáver dura hasta el final del siguiente turno de su dueño', () => {
    const s = blank();
    s.current = 1;
    s.turn = 2;
    const g = place(s, 'alba_guardian', 0, 2, 0, { ko: true, hp: 0, koTurn: 2 });
    const r1 = endTurn(s);
    expect(r1.state.units.some((u) => u.id === g.id)).toBe(true);
    const r2 = endTurn(r1.state);
    expect(r2.state.units.some((u) => u.id === g.id)).toBe(false);
    expect(r2.events.some((e) => e.t === 'remove' && e.reason === 'expired')).toBe(true);
  });

  it('regeneración del Coloso y aura de la Paladina', () => {
    const s = blank('alba', 'marea');
    const c = place(s, 'marea_coloso', 1, 6, 0, { hp: 900 });
    const r = endTurn(s);
    expect(U(r.state, c.id).hp).toBe(1000);
    const s2 = blank();
    s2.current = 1;
    place(s2, 'alba_paladina', 0, 2, 0);
    const n = place(s2, 'alba_guardian', 0, 3, 0, { hp: 500 });
    const far = place(s2, 'alba_guardian', 0, 5, 0, { hp: 500 });
    const ko = place(s2, 'alba_guardian', 0, 2, 1, { hp: 0, ko: true, koTurn: 3 });
    const r2 = endTurn(s2);
    expect(U(r2.state, n.id).hp).toBe(500 + unitDef('alba_paladina').passive.aura!);
    expect(U(r2.state, far.id).hp).toBe(500);
    expect(U(r2.state, ko.id).hp).toBe(0);
  });

  it('la debilidad caduca al final del turno de su dueño', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0, { weak: true });
    expect(U(endTurn(s).state, g.id).weak).toBe(false);
  });

  it('erosión: desde el turno límite los cristales del jugador que empieza pierden vida creciente', async () => {
    const { erosionAt, EROSION_TURN, EROSION_STEP } = await import('../src/engine');
    expect(erosionAt(EROSION_TURN - 1)).toBe(0);
    expect(erosionAt(EROSION_TURN)).toBe(EROSION_STEP);
    expect(erosionAt(EROSION_TURN + 1)).toBe(EROSION_STEP);
    expect(erosionAt(EROSION_TURN + 2)).toBe(EROSION_STEP * 2);
    const s = blank();
    s.turn = EROSION_TURN - 1;
    place(s, 'alba_guardian', 0, 2, 0);
    place(s, 'alba_guardian', 1, 6, 0);
    const r = endTurn(s);
    expect(r.events.some((e) => e.t === 'erosion' && e.player === 1 && e.amount === EROSION_STEP)).toBe(true);
    expect(r.state.crystals.filter((c) => c.owner === 1).map((c) => c.hp)).toEqual([4500 - EROSION_STEP, 4500 - EROSION_STEP]);
    expect(r.state.crystals.filter((c) => c.owner === 0).every((c) => c.hp === 4500)).toBe(true);
  });

  it('la erosión puede romper el último cristal y dar la victoria al rival', async () => {
    const { EROSION_TURN } = await import('../src/engine');
    const s = blank();
    s.turn = EROSION_TURN + 10;
    place(s, 'alba_guardian', 0, 2, 0);
    place(s, 'alba_guardian', 1, 6, 0);
    crystal(s, 7, 1).hp = 0;
    crystal(s, 7, 3).hp = 50;
    const r = endTurn(s);
    expect(r.state.winner).toBe(0);
    expect(r.state.winReason).toBe('crystals');
    expect(r.events.some((e) => e.t === 'crystalBreak')).toBe(true);
    expect(r.state.ap).toBe(0);
  });

  it('el primer turno usa las acciones configuradas', async () => {
    const { newGame } = await import('../src/engine');
    const s = newGame({ factions: ['alba', 'marea'], mapId: 'vado', seed: 5, first: 1 });
    expect(s).toMatchObject({ current: 1, ap: 3, turn: 1 });
    expect(endTurn(s).state.ap).toBe(5);
    const s5 = newGame({ factions: ['alba', 'marea'], mapId: 'vado', seed: 5, first: 0, firstTurnAp: 9 });
    expect(s5.ap).toBe(5);
  });
});

describe('victoria', () => {
  it('destruir el último cristal da la victoria', () => {
    const s = blank();
    crystal(s, 7, 1).hp = 0;
    crystal(s, 7, 3).hp = 100;
    const a = place(s, 'alba_ballestera', 0, 7, 0);
    place(s, 'alba_guardian', 1, 8, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 7, y: 3 });
    expect(r.state).toMatchObject({ winner: 0, winReason: 'crystals', ap: 0 });
    expect(r.events.some((e) => e.t === 'crystalBreak')).toBe(true);
    expect(r.events.some((e) => e.t === 'win')).toBe(true);
    expect(legalActions(r.state)).toEqual([]);
    expect(isLegal(r.state, { type: 'end' })).toBe(false);
    expect(endTurn(r.state).events).toEqual([]);
  });

  it('noquear a la última unidad (sin unidades en mano ni bolsa) da la victoria aunque quede su cadáver', () => {
    const s = blank();
    s.players[1].bag = ['alba_coraza', 'alba_elixir'];
    const a = place(s, 'alba_guardian', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 3, 0, { hp: 100 });
    place(s, 'alba_ballestera', 1, 6, 4, { ko: true, hp: 0 });
    const r = act(s, { type: 'attack', unit: a.id, x: 3, y: 0 });
    expect(U(r.state, t.id).ko).toBe(true);
    expect(r.state).toMatchObject({ winner: 0, winReason: 'units' });
  });

  it('una unidad en la bolsa mantiene vivo al jugador', () => {
    const s = blank();
    s.players[1].bag = ['alba_guardian'];
    const a = place(s, 'alba_guardian', 0, 2, 0);
    place(s, 'alba_ballestera', 1, 3, 0, { ko: true, hp: 0 });
    expect(act(s, { type: 'move', unit: a.id, x: 3, y: 0 }).state.winner).toBe(null);
  });

  it('quien solo tiene cadáveres y nada en mano ni bolsa ha perdido', () => {
    const s = blank();
    s.players[0].bag = [];
    s.turn = 5;
    place(s, 'alba_guardian', 0, 2, 0, { ko: true, hp: 0, koTurn: 4 });
    place(s, 'alba_guardian', 1, 6, 0);
    const r = endTurn(s);
    expect(r.state).toMatchObject({ winner: 1, winReason: 'units' });
  });

  it('si ambos pierden a la vez gana quien actúa', () => {
    const s = blank();
    s.players[0].bag = [];
    s.players[1].bag = [];
    s.players[0].hand = ['alba_llamarada'];
    crystal(s, 1, 1).hp = 0;
    crystal(s, 1, 3).hp = 0;
    const r = act(s, { type: 'item', hand: 0, x: 7, y: 2 });
    expect(r.state.winner).toBe(0);
  });
});

describe('acciones legales y vista previa', () => {
  it('lista acciones de todo tipo y solo "terminar" sin acciones restantes', () => {
    const s = blank();
    s.players[0].hand = ['alba_guardian', 'alba_guardian', 'alba_hoja'];
    place(s, 'alba_clariga', 0, 2, 0);
    place(s, 'alba_guardian', 0, 3, 0, { hp: 10 });
    place(s, 'alba_guardian', 1, 4, 0);
    const acts = legalActions(s);
    const types = new Set(acts.map((a) => a.type));
    expect([...types].sort()).toEqual(['attack', 'deploy', 'discard', 'end', 'heal', 'item', 'move']);
    expect(acts.filter((a) => a.type === 'deploy').every((a) => a.type === 'deploy' && a.hand === 0)).toBe(true);
    s.ap = 0;
    expect(legalActions(s)).toEqual([{ type: 'end' }]);
    expect(isLegal(s, { type: 'discard', hand: 0 })).toBe(false);
  });

  it('rechaza acciones ilegales', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const e = place(s, 'alba_guardian', 1, 6, 0);
    expect(() => applyAction(s, { type: 'move', unit: g.id, x: 8, y: 4 })).toThrow();
    expect(isLegal(s, { type: 'move', unit: e.id, x: 6, y: 1 })).toBe(false);
    expect(isLegal(s, { type: 'attack', unit: 999, x: 6, y: 0 })).toBe(false);
    expect(isLegal(s, { type: 'heal', unit: g.id, x: 3, y: 0 })).toBe(false);
    expect(isLegal(s, { type: 'item', hand: 0, x: 2, y: 0 })).toBe(false);
    s.players[0].hand = ['alba_guardian', 'alba_guardian'];
    expect(isLegal(s, { type: 'discard', hand: 0 })).toBe(true);
    expect(isLegal(s, { type: 'discard', hand: 0.5 })).toBe(false);
    expect(isLegal(s, { type: 'discard', hand: Number.NaN })).toBe(false);
    expect(isLegal(s, { type: 'deploy', hand: 0, x: 0.5, y: 0 })).toBe(false);
    expect(isLegal(s, { type: 'move', unit: g.id, x: 3, y: Number.NaN })).toBe(false);
    expect(isLegal(s, { type: 'fly' } as unknown as Parameters<typeof isLegal>[1])).toBe(false);
    expect(isLegal(s, null as unknown as Parameters<typeof isLegal>[1])).toBe(false);
  });

  it('end como acción termina el turno', () => {
    const s = blank();
    expect(applyAction(s, { type: 'end' }).state.current).toBe(1);
  });

  it('la vista previa coincide con el resultado real y marca los KO', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 3, 2);
    place(s, 'alba_ballestera', 1, 5, 2, { hp: 150 });
    place(s, 'alba_ballestera', 1, 6, 2);
    const p = previewAction(s, { type: 'attack', unit: a.id, x: 5, y: 2 })!;
    const pw = unitDef('alba_heraldo').power;
    // Objetivo, salto recto a (6,2) y segundo salto en diagonal al cristal de (7,1) o (7,3).
    expect(p.hits.map((h) => [h.amount, h.ko])).toEqual([[pw, true], [Math.round(pw * 0.8), false], [Math.round(pw * 0.6), false]]);
    expect(p.hits[2].target.kind).toBe('crystal');
    expect(p.win).toBe(false);
    expect(previewAction(s, { type: 'end' })).toBe(null);
    expect(previewAction(s, { type: 'attack', unit: a.id, x: 0, y: 0 })).toBe(null);
  });

  it('la vista previa muestra curaciones, reanimaciones y cristales rotos', () => {
    const s = blank();
    const c = place(s, 'alba_clariga', 0, 2, 0);
    place(s, 'alba_guardian', 0, 3, 0, { hp: 0, ko: true });
    const p = previewAction(s, { type: 'heal', unit: c.id, x: 3, y: 0 })!;
    expect(p.hits[0]).toMatchObject({ heal: true, amount: 400 });
    crystal(s, 7, 1).hp = 50;
    const a = place(s, 'alba_ballestera', 0, 7, 0);
    const p2 = previewAction(s, { type: 'attack', unit: a.id, x: 7, y: 1 })!;
    expect(p2.hits[0]).toMatchObject({ ko: true, hpAfter: 0 });
  });
});

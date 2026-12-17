import { describe, expect, it } from 'vitest';
import { attackOptions, endTurn, itemDef, unitAt, unitDef } from '../src/engine';
import { act, blank, crystal, place, U } from './helpers';

const D = unitDef;
const rnd = Math.round;
const GU = D('alba_guardian');
const BA = D('alba_ballestera');
const HE = D('alba_heraldo');
const hit = (power: number, res: number) => rnd(power * (1 - res));

// Mapa "vado":
// y0: D...F...d   F=(4,0) fuerza
// y1: .C.B.B.c.   B=(3,1),(5,1) bastión · cristales J1 (1,1) J2 (7,1)
// y2: D.S.E.S.d   S=(2,2),(6,2) asedio · E=(4,2) égida
// y3: .C.B.B.c.
// y4: D...F...d

describe('daño básico y resistencias', () => {
  it('aplica la resistencia física del objetivo', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id).hp).toBe(GU.hp - hit(BA.power, GU.physRes));
    expect(r.state.ap).toBe(4);
    expect(r.state.stats.damage[0]).toBe(hit(BA.power, GU.physRes));
  });

  it('la ballestera hace la mitad a quemarropa', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    const t = place(s, 'alba_guardian', 1, 3, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 3, y: 0 }).state, t.id).hp).toBe(GU.hp - hit(BA.power * 0.5, GU.physRes));
  });

  it('la casilla de Fuerza suma +100 de poder', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 4, 0);
    const t = place(s, 'alba_guardian', 1, 6, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 6, y: 0 }).state, t.id).hp).toBe(GU.hp - hit(BA.power + 100, GU.physRes));
  });

  it('la casilla de Bastión suma +20 % de resistencia física', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 3, 4);
    const t = place(s, 'alba_guardian', 1, 3, 1);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 3, y: 1 }).state, t.id).hp).toBe(GU.hp - hit(BA.power, GU.physRes + 0.2));
  });

  it('la casilla de Égida suma +20 % de resistencia mágica', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 3, 2);
    const t = place(s, 'alba_guardian', 1, 4, 2);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 4, y: 2 }).state, t.id).hp).toBe(GU.hp - hit(HE.power, GU.magRes + 0.2));
  });

  it('la casilla de Asedio suma +300 contra cristales', () => {
    const s = blank();
    s.current = 1;
    const a = place(s, 'alba_ballestera', 1, 2, 2);
    const r = act(s, { type: 'attack', unit: a.id, x: 1, y: 1 });
    expect(crystal(r.state, 1, 1).hp).toBe(4500 - BA.power - 300);
    expect(r.state.stats.crystalDmg[1]).toBe(BA.power + 300);
  });

  it('el Autómata hace daño extra a cristales', () => {
    const s = blank('alba', 'forja');
    s.current = 1;
    const a = place(s, 'forja_automata', 1, 2, 1);
    const au = D('forja_automata');
    expect(au.attack.crystalMult).toBeGreaterThan(1);
    expect(crystal(act(s, { type: 'attack', unit: a.id, x: 1, y: 1 }).state, 1, 1).hp).toBe(4500 - rnd(au.power * au.attack.crystalMult!));
  });

  it('el arma suma +50 % de poder', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0, { items: ['alba_hoja'] });
    const t = place(s, 'alba_guardian', 1, 5, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 5, y: 0 }).state, t.id).hp).toBe(GU.hp - hit(BA.power * (1 + itemDef('alba_hoja').powerPct!), GU.physRes));
  });

  it('el pergamino triplica el siguiente ataque y se consume', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0, { scroll: 3 });
    const t = place(s, 'alba_guardian', 1, 5, 0, { hp: 1000, maxHp: 2000 });
    const r1 = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r1.state, t.id).hp).toBe(1000 - hit(BA.power * 3, GU.physRes));
    expect(U(r1.state, a.id).scroll).toBe(0);
    const r2 = act(r1.state, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r2.state, t.id).hp).toBe(1000 - hit(BA.power * 3, GU.physRes) - hit(BA.power, GU.physRes));
  });

  it('una unidad debilitada hace la mitad y se recupera tras atacar', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0, { weak: true });
    const t = place(s, 'alba_guardian', 1, 5, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id).hp).toBe(GU.hp - hit(BA.power * 0.5, GU.physRes));
    expect(U(r.state, a.id).weak).toBe(false);
  });

  it('la concha reduce a la mitad el siguiente golpe', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0, { shell: true });
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id).hp).toBe(GU.hp - rnd(hit(BA.power, GU.physRes) / 2));
    expect(U(r.state, t.id).shell).toBe(false);
  });
});

describe('habilidades de ataque', () => {
  it('Embestida empuja al objetivo 1 casilla', () => {
    const s = blank();
    const a = place(s, 'alba_guardian', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 3, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 3, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ x: 4, y: 0, hp: BA.hp - hit(GU.power, BA.physRes) });
    expect(r.events.some((e) => e.t === 'push')).toBe(true);
  });

  it('no empuja si la casilla está ocupada o fuera del tablero', () => {
    const s = blank();
    const a = place(s, 'alba_guardian', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 3, 0);
    place(s, 'alba_ballestera', 1, 4, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 3, y: 0 }).state, t.id)).toMatchObject({ x: 3, y: 0 });
    const s2 = blank();
    const a2 = place(s2, 'alba_guardian', 0, 1, 0);
    const t2 = place(s2, 'alba_ballestera', 1, 0, 0);
    expect(U(act(s2, { type: 'attack', unit: a2.id, x: 0, y: 0 }).state, t2.id)).toMatchObject({ x: 0, y: 0 });
  });

  it('Arpón atrae al objetivo, pero no a quemarropa', () => {
    const s = blank('marea', 'alba');
    const a = place(s, 'marea_arponera', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 5, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ x: 4, y: 0, hp: BA.hp - D('marea_arponera').power });
    const s2 = blank('marea', 'alba');
    const a2 = place(s2, 'marea_arponera', 0, 2, 0);
    const t2 = place(s2, 'alba_ballestera', 1, 3, 0);
    expect(U(act(s2, { type: 'attack', unit: a2.id, x: 3, y: 0 }).state, t2.id)).toMatchObject({ x: 3, y: 0 });
  });

  it('el rayo en cadena salta al enemigo adyacente con menos vida (100/80/60 %)', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 3, 2);
    const t1 = place(s, 'alba_ballestera', 1, 5, 2);
    const t2 = place(s, 'alba_ballestera', 1, 6, 2, { hp: 500 });
    const decoy = place(s, 'alba_ballestera', 1, 5, 3, { hp: 600 });
    const t3 = place(s, 'alba_ballestera', 1, 6, 1);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 2 });
    expect(U(r.state, t1.id).hp).toBe(800 - rnd(HE.power));
    expect(U(r.state, t2.id).hp).toBe(500 - rnd(HE.power * 0.8));
    expect(U(r.state, t3.id).hp).toBe(800 - rnd(HE.power * 0.6));
    expect(U(r.state, decoy.id).hp).toBe(600);
    expect(r.events.filter((e) => e.t === 'chain')).toHaveLength(2);
  });

  it('la cadena se detiene si no hay más enemigos adyacentes', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 3, 2);
    place(s, 'alba_ballestera', 1, 5, 2);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 2 });
    expect(r.events.filter((e) => e.t === 'chain')).toHaveLength(0);
  });

  it('la Morterista tiene alcance mínimo 2 y salpica al 50 %', () => {
    const s = blank('forja', 'alba');
    const a = place(s, 'forja_morterista', 0, 2, 0);
    const near = place(s, 'alba_ballestera', 1, 3, 0);
    const t = place(s, 'alba_ballestera', 1, 5, 0);
    const n1 = place(s, 'alba_ballestera', 1, 6, 0);
    const n2 = place(s, 'alba_ballestera', 1, 6, 1);
    const ally = place(s, 'forja_automata', 0, 4, 1);
    const opts = attackOptions(s, a);
    expect(opts.some((p) => p.x === near.x && p.y === near.y)).toBe(false);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    const mo = D('forja_morterista');
    expect(U(r.state, t.id).hp).toBe(800 - mo.power);
    expect(U(r.state, n1.id).hp).toBe(800 - rnd(mo.power * mo.attack.splash!));
    expect(U(r.state, n2.id).hp).toBe(800 - rnd(mo.power * mo.attack.splash!));
    expect(U(r.state, near.id).hp).toBe(800);
    expect(U(r.state, ally.id).hp).toBe(D('forja_automata').hp);
  });

  it('la salpicadura también alcanza cristales enemigos', () => {
    const s = blank('forja', 'alba');
    const a = place(s, 'forja_morterista', 0, 5, 1);
    place(s, 'alba_ballestera', 1, 7, 2);
    const r = act(s, { type: 'attack', unit: a.id, x: 7, y: 2 });
    const mo = D('forja_morterista');
    expect(crystal(r.state, 7, 1).hp).toBe(4500 - rnd(mo.power * mo.attack.splash!));
    expect(crystal(r.state, 7, 3).hp).toBe(4500 - rnd(mo.power * mo.attack.splash!));
  });

  it('el disparo perforante daña al enemigo de detrás', () => {
    const s = blank('forja', 'alba');
    const a = place(s, 'forja_mosquetera', 0, 1, 0);
    const t = place(s, 'alba_ballestera', 1, 3, 0);
    const b = place(s, 'alba_ballestera', 1, 4, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 3, y: 0 });
    const mq = D('forja_mosquetera');
    expect(U(r.state, t.id).hp).toBe(800 - mq.power);
    expect(U(r.state, b.id).hp).toBe(800 - rnd(mq.power * mq.attack.pierce!));
  });

  it('Drenaje cura la mitad del daño infligido', () => {
    const s = blank('marea', 'alba');
    const a = place(s, 'marea_hechicera', 0, 2, 0, { hp: 500 });
    place(s, 'alba_ballestera', 1, 4, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 4, y: 0 });
    const hc = D('marea_hechicera');
    expect(U(r.state, a.id).hp).toBe(500 + rnd(hc.power * hc.attack.lifesteal!));
  });

  it('el canto de la Sirena debilita y el veneno se aplica', () => {
    const s = blank('marea', 'espinas');
    const si = place(s, 'marea_sirena', 0, 2, 0);
    const t = place(s, 'espinas_cazadora', 1, 4, 0);
    const r = act(s, { type: 'attack', unit: si.id, x: 4, y: 0 });
    expect(U(r.state, t.id).weak).toBe(true);
    const s2 = blank('espinas', 'alba');
    const m = place(s2, 'espinas_micomante', 0, 2, 0);
    const t2 = place(s2, 'alba_guardian', 1, 4, 0);
    const r2 = act(s2, { type: 'attack', unit: m.id, x: 4, y: 0 });
    const mc = D('espinas_micomante');
    expect(U(r2.state, t2.id)).toMatchObject({ hp: GU.hp - mc.power, poison: mc.attack.poison!.turns, poisonDmg: mc.attack.poison!.dmg });
  });

  it('el veneno daña al inicio del turno de su dueño y nunca noquea', () => {
    const s = blank();
    const t = place(s, 'alba_guardian', 1, 4, 0, { poison: 2, poisonDmg: 100, hp: 150 });
    const r1 = endTurn(s);
    expect(U(r1.state, t.id)).toMatchObject({ hp: 50, poison: 1 });
    const r2 = endTurn(endTurn(r1.state).state);
    expect(U(r2.state, t.id)).toMatchObject({ hp: 1, poison: 0, poisonDmg: 0, ko: false });
  });

  it('la Cazadora remata a unidades con la mitad de vida o menos', () => {
    const s = blank('espinas', 'alba');
    const a = place(s, 'espinas_cazadora', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 5, 0, { hp: 400 });
    const t2 = place(s, 'alba_ballestera', 1, 5, 4, { hp: 500 });
    const a2 = place(s, 'espinas_cazadora', 0, 2, 4);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    const cz = D('espinas_cazadora');
    expect(U(r.state, t.id).hp).toBe(Math.max(0, 400 - rnd(cz.power * cz.attack.executeMult!)));
    expect(U(act(r.state, { type: 'attack', unit: a2.id, x: 5, y: 4 }).state, t2.id).hp).toBe(500 - cz.power);
  });

  it('Onda sísmica golpea a todos los adyacentes y los empuja', () => {
    const s = blank('forja', 'alba');
    const a = place(s, 'forja_coloso', 0, 2, 0);
    const l = place(s, 'alba_ballestera', 1, 1, 0);
    const rr = place(s, 'alba_ballestera', 1, 3, 0);
    const d = place(s, 'alba_ballestera', 1, 2, 1);
    const r = act(s, { type: 'attack', unit: a.id, x: 3, y: 0 });
    const hpAfter = 800 - D('forja_coloso').power;
    expect(U(r.state, l.id)).toMatchObject({ x: 0, y: 0, hp: hpAfter });
    expect(U(r.state, rr.id)).toMatchObject({ x: 4, y: 0, hp: hpAfter });
    expect(U(r.state, d.id)).toMatchObject({ x: 2, y: 2, hp: hpAfter });
  });

  it('Onda sísmica también golpea cristales adyacentes', () => {
    const s = blank('alba', 'forja');
    s.current = 1;
    const a = place(s, 'forja_coloso', 1, 2, 1);
    const r = act(s, { type: 'attack', unit: a.id, x: 1, y: 1 });
    expect(crystal(r.state, 1, 1).hp).toBe(4500 - D('forja_coloso').power);
  });

  it('Espinas: el atacante cuerpo a cuerpo recibe 100; a distancia no', () => {
    const s = blank('alba', 'espinas');
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const b = place(s, 'espinas_bestia', 1, 3, 0);
    const r = act(s, { type: 'attack', unit: g.id, x: 3, y: 0 });
    const be = D('espinas_bestia');
    expect(U(r.state, g.id).hp).toBe(GU.hp - be.passive.thorns!);
    expect(U(r.state, b.id).hp).toBe(be.hp - hit(GU.power, be.physRes));
    const s2 = blank('alba', 'espinas');
    const ar = place(s2, 'alba_ballestera', 0, 1, 0);
    const b2 = place(s2, 'espinas_bestia', 1, 3, 0);
    const r2 = act(s2, { type: 'attack', unit: ar.id, x: 3, y: 0 });
    expect(U(r2.state, ar.id).hp).toBe(800);
    expect(U(r2.state, b2.id).hp).toBe(D('espinas_bestia').hp - hit(BA.power, D('espinas_bestia').physRes));
  });

  it('Espinas puede noquear al atacante, que aguanta hasta el fin de su siguiente turno', () => {
    const s = blank('alba', 'espinas');
    const g = place(s, 'alba_guardian', 0, 2, 0, { hp: 60 });
    place(s, 'espinas_bestia', 1, 3, 0);
    const r = act(s, { type: 'attack', unit: g.id, x: 3, y: 0 });
    expect(U(r.state, g.id).ko).toBe(true);
    const afterMine = endTurn(r.state).state;
    expect(afterMine.units.some((u) => u.id === g.id)).toBe(true);
    const afterTheirs = endTurn(afterMine).state;
    const afterNext = endTurn(afterTheirs).state;
    expect(afterNext.units.some((u) => u.id === g.id)).toBe(false);
  });

  it('Cacería: la Fiera recupera 1 acción al noquear, una sola vez por turno', () => {
    const s = blank('espinas', 'alba');
    const f = place(s, 'espinas_fiera', 0, 2, 0);
    place(s, 'alba_ballestera', 1, 3, 0, { hp: 100 });
    place(s, 'alba_ballestera', 1, 2, 1, { hp: 100 });
    const r1 = act(s, { type: 'attack', unit: f.id, x: 3, y: 0 });
    expect(r1.state.ap).toBe(5);
    expect(r1.events.some((e) => e.t === 'refund')).toBe(true);
    const r2 = act(r1.state, { type: 'attack', unit: f.id, x: 2, y: 1 });
    expect(r2.state.ap).toBe(4);
  });

  it('el KO limpia los efectos temporales', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0, { hp: 100, shell: false, scroll: 3, weak: true, poison: 2, poisonDmg: 100 });
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ ko: true, hp: 0, scroll: 0, weak: false, poison: 0, koTurn: 3 });
    expect(r.state.stats.kos[0]).toBe(1);
    expect(unitAt(r.state, 5, 0)?.ko).toBe(true);
  });

  it('no se puede atacar a unidades KO ni a aliados', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    place(s, 'alba_guardian', 1, 4, 0, { ko: true, hp: 0 });
    place(s, 'alba_guardian', 0, 3, 0);
    expect(attackOptions(s, a)).toEqual([]);
  });
});

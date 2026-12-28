import { describe, expect, it } from 'vitest';
import { attackOptions, endTurn, itemDef, lineOfSight, roundAmount, supercover, unitAt, unitDef } from '../src/engine';
import { act, blank, crystal, place, U } from './helpers';

const D = unitDef;
const rnd = Math.round;
const GU = D('alba_guardian');
const BA = D('alba_ballestera');
const HE = D('alba_heraldo');
const hit = (power: number, res: number) => rnd(power * (1 - res));

// Mapa "vado":
// y0: D...S...d   S=(4,0) asedio · despliegue J1 (0,0) J2 (8,0)
// y1: .C.B.B.c.   B=(3,1),(5,1) bastión · cristales J1 (1,1) J2 (7,1)
// y2: ..F.E.F..   F=(2,2),(6,2) fuerza · E=(4,2) égida
// y3: .C.B.B.c.
// y4: D...S...d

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

  it('la casilla de Fuerza suma +100 de poder antes de los porcentajes', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 2);
    const t = place(s, 'alba_guardian', 1, 2, 4);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 2, y: 4 }).state, t.id).hp).toBe(GU.hp - hit(BA.power + 100, GU.physRes));
    a.items = ['alba_hoja'];
    expect(U(act(s, { type: 'attack', unit: a.id, x: 2, y: 4 }).state, t.id).hp).toBe(GU.hp - hit((BA.power + 100) * 1.5, GU.physRes));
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

  it('cada aliado en pie sobre una casilla de Asedio suma +300 a todos los ataques contra cristales', () => {
    const s = blank();
    s.current = 1;
    const a = place(s, 'alba_guardian', 1, 2, 1);
    expect(crystal(act(s, { type: 'attack', unit: a.id, x: 1, y: 1 }).state, 1, 1).hp).toBe(4500 - GU.power);
    const on1 = place(s, 'alba_ballestera', 1, 4, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 1, y: 1 });
    expect(crystal(r.state, 1, 1).hp).toBe(4500 - GU.power - 300);
    expect(r.state.stats.crystalDmg[1]).toBe(GU.power + 300);
    // Se acumula y solo cuentan las unidades en pie.
    place(s, 'alba_ballestera', 1, 4, 4);
    expect(crystal(act(s, { type: 'attack', unit: a.id, x: 1, y: 1 }).state, 1, 1).hp).toBe(4500 - GU.power - 600);
    on1.ko = true;
    on1.hp = 0;
    expect(crystal(act(s, { type: 'attack', unit: a.id, x: 1, y: 1 }).state, 1, 1).hp).toBe(4500 - GU.power - 300);
    // No afecta a los ataques contra unidades.
    const t = place(s, 'alba_guardian', 0, 2, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 2, y: 0 }).state, t.id).hp).toBe(GU.hp - hit(GU.power, GU.physRes));
  });

  it('el asedio también suma a los hechizos de área y, reducido, a saltos y salpicaduras', () => {
    const s = blank('alba', 'forja');
    s.current = 1;
    place(s, 'forja_automata', 1, 4, 0);
    s.players[1].hand = ['forja_bomba'];
    const r = act(s, { type: 'item', hand: 0, x: 1, y: 2 });
    expect(crystal(r.state, 1, 1).hp).toBe(4500 - rnd(300 * 1.5) - 300);
    const mo = place(s, 'forja_morterista', 1, 4, 2);
    place(s, 'alba_guardian', 0, 1, 2);
    const r2 = act(s, { type: 'attack', unit: mo.id, x: 1, y: 2 });
    expect(crystal(r2.state, 1, 1).hp).toBe(4500 - rnd((D('forja_morterista').power + 300) * 0.4));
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

  it('el rayo en cadena prefiere seguir recto y después girar en ortogonal (100/80/60 %)', () => {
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

  it('la cadena salta en diagonal y a cristales, nunca hacia atrás; a igualdad, al de menos vida', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 4, 2);
    const t = place(s, 'alba_ballestera', 1, 6, 2);
    const back = place(s, 'alba_ballestera', 1, 5, 2, { hp: 10 });
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 2 });
    expect(U(r.state, back.id).ko).toBe(true);
    expect(U(r.state, t.id).hp).toBe(800 - rnd(HE.power * 0.8));
    // Desde (6,2) no puede volver a (5,2); salta en diagonal al cristal de menos vida.
    const c1 = crystal(r.state, 7, 1);
    const c3 = crystal(r.state, 7, 3);
    expect(c1.hp + c3.hp).toBe(9000 - rnd(HE.power * 0.6));
    const s2 = blank();
    crystal(s2, 7, 3).hp = 3000;
    const a2 = place(s2, 'alba_heraldo', 0, 4, 2);
    place(s2, 'alba_ballestera', 1, 6, 2);
    const r2 = act(s2, { type: 'attack', unit: a2.id, x: 6, y: 2 });
    expect(crystal(r2.state, 7, 3).hp).toBe(3000 - rnd(HE.power * 0.8));
    // Desde (7,3) no hay nada adyacente (el cristal de (7,1) está a 2): la cadena acaba.
    expect(crystal(r2.state, 7, 1).hp).toBe(4500);
    expect(r2.events.filter((e) => e.t === 'chain')).toHaveLength(1);
  });

  it('la Morterista tiene alcance mínimo 2 y salpica al 40 %', () => {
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
    // (0,0) es despliegue de J1: una unidad rival en pie no puede acabar ahí.
    expect(U(r.state, l.id)).toMatchObject({ x: 1, y: 0, hp: hpAfter });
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

  it('Espinas: el atacante cuerpo a cuerpo recibe 150; a distancia no', () => {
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

  it('el KO limpia los estados pero conserva el equipo y el pergamino', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 2, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0, { hp: 100, shell: false, scroll: 3, weak: true, poison: 2, poisonDmg: 100, items: ['alba_hoja'] });
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ ko: true, hp: 0, scroll: 3, weak: false, poison: 0, koTurn: 3, items: ['alba_hoja'] });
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

  it('Espinas solo responde al golpe cuerpo a cuerpo principal, no a salpicaduras', () => {
    const s = blank('forja', 'espinas');
    const mo = place(s, 'forja_morterista', 0, 3, 2);
    place(s, 'espinas_cazadora', 1, 5, 2);
    const be = place(s, 'espinas_bestia', 1, 4, 3);
    const r = act(s, { type: 'attack', unit: mo.id, x: 5, y: 2 });
    expect(U(r.state, be.id).hp).toBeLessThan(D('espinas_bestia').hp);
    expect(U(r.state, mo.id).hp).toBe(D('forja_morterista').hp);
  });

  it('un veneno más débil no rebaja a uno más fuerte', () => {
    const s = blank('espinas', 'alba');
    s.players[0].hand = ['espinas_esporas'];
    const t = place(s, 'alba_guardian', 1, 5, 0, { poison: 2, poisonDmg: 150 });
    const r = act(s, { type: 'item', hand: 0, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ poison: 2, poisonDmg: 150 });
    const t2 = place(s, 'alba_guardian', 1, 5, 4, { poison: 1, poisonDmg: 100 });
    const m = place(s, 'espinas_micomante', 0, 3, 4);
    const r2 = act(s, { type: 'attack', unit: m.id, x: 5, y: 4 });
    expect(U(r2.state, t2.id)).toMatchObject({ poison: 2, poisonDmg: 150 });
  });

  it('el redondeo no sufre errores de coma flotante', () => {
    expect(175 * (1 - (0.1 + 0.2))).toBeLessThan(122.5);
    expect(roundAmount(175 * (1 - (0.1 + 0.2)))).toBe(123);
    expect(roundAmount(122.4)).toBe(122);
    expect(roundAmount(0)).toBe(0);
  });

  it('el pergamino también triplica la siguiente curación', () => {
    const s = blank();
    const c = place(s, 'alba_clariga', 0, 2, 0, { scroll: 3 });
    const t = place(s, 'alba_guardian', 0, 3, 0, { hp: 100, maxHp: 5000 });
    const r = act(s, { type: 'heal', unit: c.id, x: 3, y: 0 });
    expect(U(r.state, t.id).hp).toBe(100 + D('alba_clariga').power * 3 * 3);
    expect(U(r.state, c.id).scroll).toBe(0);
  });
});

describe('línea de visión', () => {
  it('las unidades enemigas en pie y los cristales enemigos tapan; aliados y cadáveres no', () => {
    const s = blank();
    const a = place(s, 'alba_ballestera', 0, 1, 0);
    const blocker = place(s, 'alba_guardian', 1, 2, 0);
    place(s, 'alba_guardian', 1, 4, 0);
    const has = (x: number, y: number) => attackOptions(s, a).some((p) => p.x === x && p.y === y);
    expect(has(2, 0)).toBe(true);
    expect(has(4, 0)).toBe(false);
    blocker.ko = true;
    blocker.hp = 0;
    expect(has(4, 0)).toBe(true);
    blocker.owner = 0;
    blocker.ko = false;
    blocker.hp = 100;
    expect(has(4, 0)).toBe(true);
    // Un cristal enemigo tapa: de (5,1) a (8,1) el cristal de (7,1) está en medio.
    const b = place(s, 'alba_ballestera', 0, 5, 1);
    place(s, 'alba_guardian', 1, 8, 1);
    expect(attackOptions(s, b).some((p) => p.x === 8 && p.y === 1)).toBe(false);
    expect(attackOptions(s, b).some((p) => p.x === 7 && p.y === 1)).toBe(true);
  });

  it('a distancia 1 y en la diagonal inmediata no se puede tapar', () => {
    const s = blank();
    const a = place(s, 'alba_heraldo', 0, 3, 3);
    place(s, 'alba_guardian', 1, 4, 3);
    place(s, 'alba_guardian', 1, 3, 4);
    place(s, 'alba_guardian', 1, 4, 4);
    expect(lineOfSight(s, 0, { x: 3, y: 3 }, { x: 4, y: 4 })).toBe(true);
    expect(attackOptions(s, a)).toHaveLength(3);
  });

  it('la recta cubre las casillas que roza (supercobertura)', () => {
    expect(supercover(0, 0, 3, 0)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }]);
    expect(supercover(0, 0, 2, 1)).toEqual([{ x: 1, y: 0 }, { x: 1, y: 1 }]);
    expect(supercover(0, 0, 2, 2)).toEqual([{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }]);
    expect(supercover(2, 2, 0, 0)).toHaveLength(5);
    // La recta pasa justo por la esquina común de cuatro casillas: cuentan las cuatro.
    expect(supercover(0, 0, 1, 3)).toEqual([{ x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 1 }, { x: 1, y: 2 }]);
    expect(supercover(0, 0, 1, 4)).toEqual([{ x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 1, y: 3 }]);
  });

  it('el tiro en parábola de la Morterista no necesita línea de visión', () => {
    const s = blank('forja', 'alba');
    const mo = place(s, 'forja_morterista', 0, 1, 0);
    place(s, 'alba_guardian', 1, 2, 0);
    place(s, 'alba_guardian', 1, 4, 0);
    expect(attackOptions(s, mo)).toEqual([{ x: 4, y: 0 }]);
    const s2 = blank();
    const ba = place(s2, 'alba_ballestera', 0, 1, 0);
    place(s2, 'alba_guardian', 1, 2, 0);
    place(s2, 'alba_guardian', 1, 4, 0);
    expect(attackOptions(s2, ba)).toEqual([{ x: 2, y: 0 }]);
  });
});

describe('cadáveres y casillas de despliegue', () => {
  it('un cadáver en una casilla de despliegue rival se destruye atacándolo desde al lado', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 7, 0);
    const ba = place(s, 'alba_ballestera', 0, 8, 2);
    const corpse = place(s, 'alba_ballestera', 1, 8, 0, { ko: true, hp: 0 });
    expect(attackOptions(s, g)).toContainEqual({ x: 8, y: 0 });
    expect(attackOptions(s, ba)).not.toContainEqual({ x: 8, y: 0 });
    const r = act(s, { type: 'attack', unit: g.id, x: 8, y: 0 });
    expect(r.state.units.some((u) => u.id === corpse.id)).toBe(false);
    expect(r.events.find((e) => e.t === 'remove')).toMatchObject({ unit: corpse.id, reason: 'smash' });
    expect(r.state.ap).toBe(4);
    // Fuera de una casilla de despliegue, un cadáver no es objetivo de ataque.
    const s2 = blank();
    const g2 = place(s2, 'alba_guardian', 0, 6, 0);
    place(s2, 'alba_ballestera', 1, 7, 0, { ko: true, hp: 0 });
    expect(attackOptions(s2, g2)).toEqual([]);
  });

  it('el empujón mueve también a quien cae, y solo los cadáveres acaban en un despliegue rival', () => {
    const s = blank();
    const g = place(s, 'alba_guardian', 0, 2, 0);
    const t = place(s, 'alba_ballestera', 1, 1, 0, { hp: 50 });
    const r = act(s, { type: 'attack', unit: g.id, x: 1, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ ko: true, x: 0, y: 0 });
    const s2 = blank();
    const g2 = place(s2, 'alba_guardian', 0, 4, 2);
    const t2 = place(s2, 'alba_ballestera', 1, 5, 2, { hp: 50 });
    expect(U(act(s2, { type: 'attack', unit: g2.id, x: 5, y: 2 }).state, t2.id)).toMatchObject({ ko: true, x: 6, y: 2 });
  });
});

describe('Teatro de Máscaras', () => {
  const IL = D('teatro_ilusionista');
  const AR = D('teatro_arlequin');

  it('el Ilusionista cambia su sitio con el del objetivo', () => {
    const s = blank('teatro', 'alba');
    const a = place(s, 'teatro_ilusionista', 0, 3, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0);
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ x: 3, y: 0, hp: GU.hp - hit(IL.power, GU.magRes) });
    expect(U(r.state, a.id)).toMatchObject({ x: 5, y: 0 });
    expect(r.events.filter((e) => e.t === 'push').map((e) => e.t === 'push' && e.unit).sort()).toEqual([a.id, t.id].sort());
  });

  it('no hay cambio si el objetivo cae o si uno acabaría en el despliegue del otro', () => {
    const s = blank('teatro', 'alba');
    const a = place(s, 'teatro_ilusionista', 0, 3, 0);
    const t = place(s, 'alba_guardian', 1, 5, 0, { hp: 1 });
    const r = act(s, { type: 'attack', unit: a.id, x: 5, y: 0 });
    expect(U(r.state, t.id)).toMatchObject({ x: 5, ko: true });
    expect(U(r.state, a.id).x).toBe(3);
    // El rival, en su propio despliegue (8,0); y yo en el mío (0,0).
    const s2 = blank('teatro', 'alba');
    const b = place(s2, 'teatro_ilusionista', 0, 6, 0);
    place(s2, 'alba_guardian', 1, 8, 0);
    expect(U(act(s2, { type: 'attack', unit: b.id, x: 8, y: 0 }).state, b.id).x).toBe(6);
    const s3 = blank('teatro', 'alba');
    const c = place(s3, 'teatro_ilusionista', 0, 0, 0);
    place(s3, 'alba_guardian', 1, 2, 0);
    expect(U(act(s3, { type: 'attack', unit: c.id, x: 2, y: 0 }).state, c.id).x).toBe(0);
  });

  it('las espinas no alcanzan a quien golpea de lejos aunque acabe al lado', () => {
    const s = blank('teatro', 'espinas');
    const a = place(s, 'teatro_ilusionista', 0, 3, 0);
    place(s, 'espinas_bestia', 1, 5, 0);
    expect(U(act(s, { type: 'attack', unit: a.id, x: 5, y: 0 }).state, a.id).hp).toBe(IL.hp);
  });

  it.each([[0, 0], [1, 1], [2, 2], [3, 3], [5, 3]])('el Arlequín con %i caídos de cualquier bando cuenta %i', (fallen, counted) => {
    const s = blank('teatro', 'alba');
    const a = place(s, 'teatro_arlequin', 0, 3, 0);
    const t = place(s, 'forja_coloso', 1, 4, 0);
    for (let i = 0; i < fallen; i++) place(s, i % 2 ? 'alba_guardian' : 'teatro_forzudo', (i % 2) as 0 | 1, 2 + i, 4, { hp: 0, ko: true, koTurn: 3 });
    const r = act(s, { type: 'attack', unit: a.id, x: 4, y: 0 });
    const dmg = roundAmount(AR.power * (1 + AR.passive.corpsePower! * counted) * (1 - D('forja_coloso').physRes));
    expect(U(r.state, t.id).hp).toBe(D('forja_coloso').hp - dmg);
  });

  it('el Forzudo y el humo de escena debilitan', () => {
    const s = blank('teatro', 'alba');
    s.players[0].hand = ['teatro_humo'];
    const f = place(s, 'teatro_forzudo', 0, 3, 0);
    const t = place(s, 'alba_guardian', 1, 4, 0);
    const far = place(s, 'alba_guardian', 1, 4, 4);
    const r = act(s, { type: 'attack', unit: f.id, x: 4, y: 0 });
    expect(U(r.state, t.id).weak).toBe(true);
    const r2 = act(r.state, { type: 'item', hand: 0, x: 4, y: 4 });
    expect(U(r2.state, far.id)).toMatchObject({ weak: true, hp: GU.hp - hit(itemDef('teatro_humo').aoe!.dmg, GU.magRes) });
  });
});

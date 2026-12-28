import type { FactionDef, ItemDef, UnitDef } from '../types';

// Facciones originales de Cristalia. Cifras ajustadas con simulaciones (ver docs/BALANCE.md).

const u = (d: Omit<UnitDef, 'passive' | 'attack'> & Partial<Pick<UnitDef, 'passive' | 'attack'>>): UnitDef => ({
  passive: {},
  attack: {},
  ...d,
});

export const UNITS: UnitDef[] = [
  // ───────────── Orden del Alba ─────────────
  u({
    id: 'alba_guardian', name: 'Guardián', faction: 'alba', role: 'tank', count: 3,
    hp: 1050, power: 200, physRes: 0.2, magRes: 0, move: 2, range: 1, dmg: 'phys', style: 'slash',
    attack: { knockback: true },
    ability: 'Embestida: empuja al objetivo 1 casilla si está libre (también si cae).',
    blurb: 'Muro dorado de la primera línea.',
  }),
  u({
    id: 'alba_ballestera', name: 'Ballestera', faction: 'alba', role: 'ranged', count: 3,
    hp: 800, power: 300, physRes: 0, magRes: 0, move: 2, range: 3, dmg: 'phys', style: 'arrow',
    attack: { adjacentMult: 0.5 },
    ability: 'A quemarropa (distancia 1) hace la mitad de daño.',
    blurb: 'Virotes pesados desde la retaguardia.',
  }),
  u({
    id: 'alba_clariga', name: 'Clériga', faction: 'alba', role: 'healer', count: 3,
    hp: 800, power: 200, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'bolt',
    heal: { mult: 3, reviveMult: 2 },
    ability: 'Cura 3× su poder. Revive con 2× su poder.',
    blurb: 'Su luz levanta a los caídos.',
  }),
  u({
    id: 'alba_heraldo', name: 'Heraldo', faction: 'alba', role: 'mage', count: 3,
    hp: 800, power: 200, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'chain',
    attack: { chain: [0.8, 0.6] },
    ability: 'Rayo en cadena: salta a 2 enemigos o cristales adyacentes, también en diagonal (80 % y 60 %).',
    blurb: 'El trueno obedece a su trompeta.',
  }),
  u({
    id: 'alba_paladina', name: 'Paladina', faction: 'alba', role: 'elite', count: 1,
    hp: 1100, power: 250, physRes: 0.1, magRes: 0.1, move: 2, range: 1, dmg: 'phys', style: 'slash',
    passive: { aura: 200 },
    ability: 'Aura: al empezar tu turno cura 200 a los aliados adyacentes.',
    blurb: 'Donde planta el estandarte, nadie cae.',
  }),

  // ───────────── Marea Abisal ─────────────
  u({
    id: 'marea_coloso', name: 'Coloso de coral', faction: 'marea', role: 'tank', count: 3,
    hp: 1100, power: 180, physRes: 0.1, magRes: 0.1, move: 2, range: 1, dmg: 'phys', style: 'slash',
    passive: { regen: 100 },
    ability: 'Regenera 100 PV al empezar tu turno.',
    blurb: 'Arrecife andante, casi imposible de hundir.',
  }),
  u({
    id: 'marea_arponera', name: 'Arponera', faction: 'marea', role: 'ranged', count: 3,
    hp: 800, power: 275, physRes: 0, magRes: 0, move: 2, range: 3, dmg: 'phys', style: 'harpoon',
    attack: { pull: true },
    ability: 'Arpón: atrae al objetivo 1 casilla hacia ella.',
    blurb: 'Lo que su arpón toca, viene hacia ella.',
  }),
  u({
    id: 'marea_sirena', name: 'Sirena', faction: 'marea', role: 'healer', count: 3,
    hp: 750, power: 200, physRes: 0, magRes: 0.1, move: 2, range: 2, dmg: 'mag', style: 'wave',
    heal: { mult: 3, reviveMult: 2 },
    attack: { weaken: true },
    ability: 'Cura 3×, revive 2×. Su canto debilita: el primer ataque del objetivo en su próximo turno hace la mitad.',
    blurb: 'Canta para unos y encanta a otros.',
  }),
  u({
    id: 'marea_hechicera', name: 'Hechicera abisal', faction: 'marea', role: 'mage', count: 3,
    hp: 800, power: 240, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'bolt',
    attack: { lifesteal: 0.5 },
    ability: 'Drenaje: recupera la mitad del daño que inflige.',
    blurb: 'Bebe la fuerza de sus enemigos.',
  }),
  u({
    id: 'marea_leviatan', name: 'Leviatán', faction: 'marea', role: 'elite', count: 1,
    hp: 950, power: 300, physRes: 0, magRes: 0, move: 3, range: 1, dmg: 'phys', style: 'bite',
    passive: { stomp: { heal: 300, maxHp: 100 } },
    ability: 'Devorar: al pisotear un cadáver enemigo cura 300 y gana +100 PV máximos.',
    blurb: 'Las profundidades tienen hambre.',
  }),

  // ───────────── Forja de Bronce ─────────────
  u({
    id: 'forja_automata', name: 'Autómata', faction: 'forja', role: 'tank', count: 3,
    hp: 1000, power: 200, physRes: 0.2, magRes: 0, move: 2, range: 1, dmg: 'phys', style: 'slash',
    attack: { crystalMult: 1.25 },
    ability: 'Rompecristales: +25 % de daño contra cristales.',
    blurb: 'Pistones, remaches y paciencia infinita.',
  }),
  u({
    id: 'forja_mosquetera', name: 'Mosquetera', faction: 'forja', role: 'ranged', count: 3,
    hp: 750, power: 265, physRes: 0, magRes: 0, move: 2, range: 3, dmg: 'phys', style: 'bullet',
    attack: { pierce: 0.5 },
    ability: 'Perforante: el enemigo justo detrás del objetivo recibe el 50 %.',
    blurb: 'Una bala, dos problemas resueltos.',
  }),
  u({
    id: 'forja_mecanica', name: 'Mecánica', faction: 'forja', role: 'healer', count: 3,
    hp: 800, power: 200, physRes: 0.1, magRes: 0, move: 2, range: 2, dmg: 'phys', style: 'bolt',
    heal: { mult: 2.5, reviveMult: 2, crystalMult: 1 },
    ability: 'Repara 2,5×, revive 2×. Repara un cristal propio (1× su poder) una vez por turno.',
    blurb: 'Con una llave inglesa arregla casi todo.',
  }),
  u({
    id: 'forja_morterista', name: 'Morterista', faction: 'forja', role: 'mage', count: 3,
    hp: 800, power: 200, physRes: 0, magRes: 0, move: 2, range: 3, minRange: 2, dmg: 'mag', style: 'mortar',
    attack: { splash: 0.4, indirect: true },
    ability: 'Alcance 2–3 en parábola: no necesita línea de visión. Metralla: 40 % a lo que rodea al objetivo.',
    blurb: 'Fuego de brea en parábola.',
  }),
  u({
    id: 'forja_coloso', name: 'Coloso de vapor', faction: 'forja', role: 'elite', count: 1,
    hp: 1200, power: 250, physRes: 0.2, magRes: 0, move: 2, range: 1, dmg: 'phys', style: 'quake',
    attack: { quake: true },
    ability: 'Onda sísmica: golpea a todos los enemigos adyacentes y los empuja.',
    blurb: 'Una caldera con puños.',
  }),

  // ───────────── Círculo de Espinas ─────────────
  u({
    id: 'espinas_bestia', name: 'Bestia de zarzas', faction: 'espinas', role: 'tank', count: 3,
    hp: 1050, power: 200, physRes: 0.1, magRes: 0.1, move: 2, range: 1, dmg: 'phys', style: 'slash',
    passive: { thorns: 150 },
    ability: 'Espinas: quien la golpee cuerpo a cuerpo recibe 150 de daño.',
    blurb: 'Abrazarla es mala idea.',
  }),
  u({
    id: 'espinas_cazadora', name: 'Cazadora', faction: 'espinas', role: 'ranged', count: 3,
    hp: 800, power: 240, physRes: 0, magRes: 0, move: 3, range: 3, dmg: 'phys', style: 'arrow',
    attack: { executeMult: 1.5 },
    ability: 'Rematadora: +50 % de daño contra unidades con la mitad de vida o menos. Mueve 3.',
    blurb: 'Huele la sangre a tres casillas.',
  }),
  u({
    id: 'espinas_druida', name: 'Druida', faction: 'espinas', role: 'healer', count: 3,
    hp: 800, power: 200, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'bolt',
    heal: { mult: 2.5, reviveMult: 2, splashMult: 1 },
    ability: 'Cura 2,5× al objetivo y 1× a los aliados que lo rodean. Revive 2×.',
    blurb: 'La savia corre hacia los heridos.',
  }),
  u({
    id: 'espinas_micomante', name: 'Micomante', faction: 'espinas', role: 'mage', count: 3,
    hp: 800, power: 220, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'spore',
    attack: { poison: { dmg: 150, turns: 2 } },
    ability: 'Esporas: envenena (150 por turno durante 2 turnos; no noquea ni se acumula).',
    blurb: 'Sus hongos no perdonan.',
  }),
  u({
    id: 'espinas_fiera', name: 'Fiera alfa', faction: 'espinas', role: 'elite', count: 1,
    hp: 900, power: 250, physRes: 0, magRes: 0, move: 4, range: 1, dmg: 'phys', style: 'bite',
    passive: { refundOnKo: true },
    ability: 'Cacería: si noquea a un enemigo recuperas 1 acción (una vez por turno). Mueve 4.',
    blurb: 'Rápida, cruel y nunca sacia.',
  }),

  // ───────────── Teatro de Máscaras ─────────────
  u({
    id: 'teatro_forzudo', name: 'Forzudo', faction: 'teatro', role: 'tank', count: 3,
    hp: 1050, power: 200, physRes: 0.1, magRes: 0.1, move: 2, range: 1, dmg: 'phys', style: 'slash',
    attack: { weaken: true },
    ability: 'Mazazo: debilita al objetivo (su próximo golpe hace la mitad).',
    blurb: 'Sostiene el telón y rompe a quien lo toca.',
  }),
  u({
    id: 'teatro_cuchillera', name: 'Cuchillera', faction: 'teatro', role: 'ranged', count: 3,
    hp: 800, power: 260, physRes: 0, magRes: 0, move: 2, range: 3, dmg: 'phys', style: 'knife',
    attack: { indirect: true },
    ability: 'Lanza por encima de todos: no necesita línea de visión.',
    blurb: 'Nunca falla cuando la función va en serio.',
  }),
  u({
    id: 'teatro_titiritera', name: 'Titiritera', faction: 'teatro', role: 'healer', count: 3,
    hp: 800, power: 200, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'bolt',
    heal: { mult: 2.5, reviveMult: 3 },
    ability: 'Cura 2,5× su poder. Hilos: revive con 3× su poder.',
    blurb: 'Quien cae vuelve a escena en sus hilos.',
  }),
  u({
    id: 'teatro_ilusionista', name: 'Ilusionista', faction: 'teatro', role: 'mage', count: 3,
    hp: 800, power: 240, physRes: 0, magRes: 0, move: 2, range: 2, dmg: 'mag', style: 'bolt',
    attack: { swap: true },
    ability: 'Trueque: si el objetivo sigue en pie, cambia de sitio con él. Nadie acaba en el despliegue rival.',
    blurb: 'Donde estaba, ahora estás tú.',
  }),
  u({
    id: 'teatro_arlequin', name: 'Arlequín', faction: 'teatro', role: 'elite', count: 1,
    hp: 1000, power: 230, physRes: 0, magRes: 0, move: 3, range: 1, dmg: 'phys', style: 'slash',
    passive: { corpsePower: 0.2 },
    ability: 'Último acto: +20 % de poder por cada caído en el tablero, de cualquier bando (máximo 3).',
    blurb: 'Cuantos menos quedan en pie, mejor actúa.',
  }),
];

const equip = (
  id: string, name: string, faction: string, slot: ItemDef['slot'], fx: Partial<ItemDef>, desc: string, count = 3,
): ItemDef => ({ id, name, faction, kind: 'equip', slot, count, desc, ...fx });

export const ITEMS: ItemDef[] = [
  // Orden del Alba
  equip('alba_coraza', 'Coraza', 'alba', 'armor', { physRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia física y +10 % de vida máxima.'),
  equip('alba_hoja', 'Hoja bendita', 'alba', 'weapon', { powerPct: 0.5 }, '+50 % de poder.'),
  equip('alba_yelmo', 'Yelmo solar', 'alba', 'ward', { magRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia mágica y +10 % de vida máxima.'),
  { id: 'alba_elixir', name: 'Elixir', faction: 'alba', kind: 'potion', count: 2, heal: 1000, revive: 100, desc: 'Cura 1000 PV, o revive a una unidad caída con 100 PV, esté donde esté.' },
  { id: 'alba_llamarada', name: 'Llamarada', faction: 'alba', kind: 'aoe', count: 2, aoe: { dmg: 350, dmgType: 'mag' }, desc: '350 de daño mágico en 3×3 a enemigos. Destruye cadáveres enemigos.' },
  { id: 'alba_pergamino', name: 'Pergamino', faction: 'alba', kind: 'scroll', count: 2, scrollMult: 3, desc: 'El siguiente ataque o curación de la unidad es el triple de potente.' },

  // Marea Abisal
  equip('marea_escamas', 'Escamas', 'marea', 'armor', { physRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia física y +10 % de vida máxima.'),
  equip('marea_tridente', 'Tridente', 'marea', 'weapon', { powerPct: 0.5 }, '+50 % de poder.'),
  equip('marea_perla', 'Perla negra', 'marea', 'ward', { magRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia mágica y +10 % de vida máxima.'),
  { id: 'marea_agua', name: 'Agua viva', faction: 'marea', kind: 'potion', count: 2, heal: 1000, revive: 100, desc: 'Cura 1000 PV, o revive a una unidad caída con 100 PV, esté donde esté.' },
  { id: 'marea_remolino', name: 'Remolino', faction: 'marea', kind: 'aoe', count: 2, aoe: { dmg: 250, dmgType: 'mag', allyHeal: 250 }, desc: '250 de daño mágico en 3×3 a enemigos y cura 250 a aliados. Destruye cadáveres enemigos.' },
  { id: 'marea_concha', name: 'Concha', faction: 'marea', kind: 'shell', count: 2, desc: 'El próximo golpe que reciba la unidad se reduce a la mitad.' },

  // Forja de Bronce
  equip('forja_placas', 'Placas', 'forja', 'armor', { physRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia física y +10 % de vida máxima.'),
  equip('forja_martillo', 'Martillo', 'forja', 'weapon', { powerPct: 0.5 }, '+50 % de poder.'),
  equip('forja_casco', 'Casco de cobre', 'forja', 'ward', { magRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia mágica y +10 % de vida máxima.'),
  { id: 'forja_aceite', name: 'Aceite', faction: 'forja', kind: 'potion', count: 2, heal: 1000, revive: 100, desc: 'Cura 1000 PV, o revive a una unidad caída con 100 PV, esté donde esté.' },
  { id: 'forja_bomba', name: 'Bomba de brea', faction: 'forja', kind: 'aoe', count: 2, aoe: { dmg: 300, dmgType: 'phys', crystalMult: 1.5 }, desc: '300 de daño físico en 3×3 a enemigos (+50 % a cristales). Destruye cadáveres enemigos.' },
  equip('forja_engranaje', 'Engranaje veloz', 'forja', 'boots', { move: 1 }, '+1 de movimiento.', 2),

  // Círculo de Espinas
  equip('espinas_corteza', 'Corteza', 'espinas', 'armor', { physRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia física y +10 % de vida máxima.'),
  equip('espinas_colmillo', 'Colmillo', 'espinas', 'weapon', { powerPct: 0.5 }, '+50 % de poder.'),
  equip('espinas_amuleto', 'Amuleto de musgo', 'espinas', 'ward', { magRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia mágica y +10 % de vida máxima.'),
  { id: 'espinas_savia', name: 'Savia', faction: 'espinas', kind: 'potion', count: 2, heal: 1000, revive: 100, desc: 'Cura 1000 PV, o revive a una unidad caída con 100 PV, esté donde esté.' },
  { id: 'espinas_esporas', name: 'Nube de esporas', faction: 'espinas', kind: 'aoe', count: 2, aoe: { dmg: 200, dmgType: 'mag', poison: { dmg: 100, turns: 2 } }, desc: '200 de daño mágico en 3×3 a enemigos y los envenena. Destruye cadáveres enemigos.' },
  equip('espinas_semilla', 'Semilla vital', 'espinas', 'charm', { regen: 100 }, 'La unidad regenera 100 PV al empezar tu turno.', 2),

  // Teatro de Máscaras
  equip('teatro_jubon', 'Jubón acolchado', 'teatro', 'armor', { physRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia física y +10 % de vida máxima.'),
  equip('teatro_estilete', 'Estilete', 'teatro', 'weapon', { powerPct: 0.5 }, '+50 % de poder.'),
  equip('teatro_antifaz', 'Antifaz', 'teatro', 'ward', { magRes: 0.2, hpPct: 0.1 }, '+20 % de resistencia mágica y +10 % de vida máxima.'),
  { id: 'teatro_tonico', name: 'Tónico', faction: 'teatro', kind: 'potion', count: 2, heal: 1000, revive: 100, desc: 'Cura 1000 PV, o revive a una unidad caída con 100 PV, esté donde esté.' },
  { id: 'teatro_humo', name: 'Humo de escena', faction: 'teatro', kind: 'aoe', count: 2, aoe: { dmg: 200, dmgType: 'mag', weaken: true }, desc: '200 de daño mágico en 3×3 a enemigos y los debilita (su próximo golpe hace la mitad). Destruye cadáveres enemigos.' },
  equip('teatro_careta', 'Careta de oro', 'teatro', 'charm', { powerPct: 0.25, hpPct: 0.1 }, '+25 % de poder y +10 % de vida máxima.', 2),
];

export const FACTIONS: FactionDef[] = [
  {
    id: 'alba', name: 'Orden del Alba', color: '#f2c14e', color2: '#fff4d6',
    motto: 'Firmes como el amanecer.', style: 'Sólida y curativa',
    units: ['alba_guardian', 'alba_ballestera', 'alba_clariga', 'alba_heraldo', 'alba_paladina'],
    items: ['alba_coraza', 'alba_hoja', 'alba_yelmo', 'alba_elixir', 'alba_llamarada', 'alba_pergamino'],
  },
  {
    id: 'marea', name: 'Marea Abisal', color: '#2ec4b6', color2: '#d6fff9',
    motto: 'Todo vuelve al fondo.', style: 'Control y drenaje',
    units: ['marea_coloso', 'marea_arponera', 'marea_sirena', 'marea_hechicera', 'marea_leviatan'],
    items: ['marea_escamas', 'marea_tridente', 'marea_perla', 'marea_agua', 'marea_remolino', 'marea_concha'],
  },
  {
    id: 'forja', name: 'Forja de Bronce', color: '#e07a3f', color2: '#ffe3d1',
    motto: 'Lo que se rompe, se reconstruye.', style: 'Asedio y área',
    units: ['forja_automata', 'forja_mosquetera', 'forja_mecanica', 'forja_morterista', 'forja_coloso'],
    items: ['forja_placas', 'forja_martillo', 'forja_casco', 'forja_aceite', 'forja_bomba', 'forja_engranaje'],
  },
  {
    id: 'espinas', name: 'Círculo de Espinas', color: '#8fd14f', color2: '#ecffd9',
    motto: 'El bosque no olvida.', style: 'Movilidad y desgaste',
    units: ['espinas_bestia', 'espinas_cazadora', 'espinas_druida', 'espinas_micomante', 'espinas_fiera'],
    items: ['espinas_corteza', 'espinas_colmillo', 'espinas_amuleto', 'espinas_savia', 'espinas_esporas', 'espinas_semilla'],
  },
  {
    id: 'teatro', name: 'Teatro de Máscaras', color: '#c2478c', color2: '#f7e9f1',
    motto: 'La función termina contigo.', style: 'Engaño y posición',
    units: ['teatro_forzudo', 'teatro_cuchillera', 'teatro_titiritera', 'teatro_ilusionista', 'teatro_arlequin'],
    items: ['teatro_jubon', 'teatro_estilete', 'teatro_antifaz', 'teatro_tonico', 'teatro_humo', 'teatro_careta'],
  },
];

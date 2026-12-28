// Tipos del motor de reglas. Todo el estado es JSON plano (serializable).

export type PlayerId = 0 | 1;
export type DmgType = 'phys' | 'mag';
export type Role = 'tank' | 'ranged' | 'healer' | 'mage' | 'elite';
export type TileKind = 'plain' | 'deploy' | 'power' | 'armor' | 'ward' | 'assault';
export type Slot = 'armor' | 'weapon' | 'ward' | 'boots' | 'charm';
export type ItemKind = 'equip' | 'potion' | 'aoe' | 'scroll' | 'shell';
/** Estilo visual del ataque (solo lo usa la interfaz). */
export type AttackStyle = 'slash' | 'arrow' | 'bolt' | 'chain' | 'mortar' | 'harpoon' | 'bullet' | 'knife' | 'quake' | 'bite' | 'spore' | 'wave';

export interface Pos {
  x: number;
  y: number;
}

export interface AttackProfile {
  /** Empuja al objetivo 1 casilla en la dirección del golpe. */
  knockback?: boolean;
  /** Si el objetivo está a más de 1 casilla, lo atrae 1 casilla hacia el atacante. */
  pull?: boolean;
  /** Si el objetivo sigue en pie, el atacante y él se cambian el sitio. */
  swap?: boolean;
  /** Saltos extra a enemigos o cristales adyacentes (también en diagonal), con su multiplicador (p. ej. [0.8, 0.6]). */
  chain?: number[];
  /** Porcentaje del daño a enemigos en las 8 casillas vecinas del objetivo. */
  splash?: number;
  /** Porcentaje del daño al enemigo justo detrás del objetivo. */
  pierce?: number;
  /** Porcentaje del daño total que cura al atacante. */
  lifesteal?: number;
  /** El primer ataque del objetivo en su próximo turno hace la mitad de daño. */
  weaken?: boolean;
  /** Veneno: daño al inicio de los turnos de su dueño (no puede noquear). */
  poison?: { dmg: number; turns: number };
  /** Multiplicador a distancia 1. */
  adjacentMult?: number;
  /** Multiplicador contra cristales. */
  crystalMult?: number;
  /** Multiplicador contra unidades con la mitad de vida o menos. */
  executeMult?: number;
  /** Golpea a todos los enemigos adyacentes al atacante y los empuja. */
  quake?: boolean;
  /** Tiro parabólico: no necesita línea de visión. */
  indirect?: boolean;
}

export interface HealProfile {
  mult: number;
  reviveMult: number;
  /** Cura también a aliados adyacentes al objetivo (multiplicador del poder). */
  splashMult?: number;
  /** Puede reparar cristales propios (multiplicador del poder). */
  crystalMult?: number;
}

export interface Passive {
  /** PV recuperados al inicio de cada turno propio. */
  regen?: number;
  /** PV que cura a aliados adyacentes al inicio de cada turno propio. */
  aura?: number;
  /** Daño fijo al atacante cuerpo a cuerpo. */
  thorns?: number;
  /** Al pisotear un cadáver enemigo: cura y aumenta la vida máxima. */
  stomp?: { heal: number; maxHp: number };
  /** Al noquear a un enemigo recupera 1 acción (una vez por turno). */
  refundOnKo?: boolean;
  /** Poder extra (0,2 = +20 %) por cada cuerpo caído en el tablero, de cualquier bando y hasta tres. */
  corpsePower?: number;
}

export interface UnitDef {
  id: string;
  name: string;
  faction: string;
  role: Role;
  hp: number;
  power: number;
  physRes: number;
  magRes: number;
  move: number;
  range: number;
  minRange?: number;
  dmg: DmgType;
  attack: AttackProfile;
  heal?: HealProfile;
  passive: Passive;
  count: number;
  style: AttackStyle;
  ability: string;
  blurb: string;
}

export interface AoeProfile {
  dmg: number;
  dmgType: DmgType;
  crystalMult?: number;
  allyHeal?: number;
  poison?: { dmg: number; turns: number };
  weaken?: boolean;
}

export interface ItemDef {
  id: string;
  name: string;
  faction: string;
  kind: ItemKind;
  count: number;
  slot?: Slot;
  physRes?: number;
  magRes?: number;
  powerPct?: number;
  hpPct?: number;
  move?: number;
  regen?: number;
  heal?: number;
  revive?: number;
  aoe?: AoeProfile;
  scrollMult?: number;
  desc: string;
}

export interface FactionDef {
  id: string;
  name: string;
  color: string;
  color2: string;
  motto: string;
  style: string;
  units: string[];
  items: string[];
}

export interface MapDef {
  id: string;
  name: string;
  desc: string;
  /** 5 filas de 9 caracteres. D/d despliegue J1/J2, C/c cristal J1/J2, F fuerza, B bastión, E égida, S asedio. */
  rows: string[];
}

export interface UnitState {
  id: number;
  def: string;
  owner: PlayerId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  ko: boolean;
  /** Turno global en que cayó KO. */
  koTurn: number;
  /** Ítems equipados (ids de definición). */
  items: string[];
  /** Multiplicador pendiente del pergamino (0 = ninguno). */
  scroll: number;
  /** Concha: el próximo daño recibido se reduce a la mitad. */
  shell: boolean;
  /** Debilitada: su primer ataque del próximo turno propio hace la mitad (caduca al terminar ese turno). */
  weak: boolean;
  /** Turnos de veneno restantes y daño por turno. */
  poison: number;
  poisonDmg: number;
}

export interface CrystalState {
  id: number;
  owner: PlayerId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface PlayerState {
  faction: string;
  hand: string[];
  bag: string[];
}

export interface GameStats {
  kos: [number, number];
  crystalDmg: [number, number];
  damage: [number, number];
  healing: [number, number];
  actions: [number, number];
}

export interface GameState {
  version: 1;
  mapId: string;
  turn: number;
  current: PlayerId;
  ap: number;
  firstTurnAp: number;
  players: [PlayerState, PlayerState];
  units: UnitState[];
  crystals: CrystalState[];
  rng: number;
  nextId: number;
  winner: PlayerId | null;
  winReason: 'crystals' | 'units' | 'surrender' | null;
  refundUsed: boolean;
  /** Reparación de cristal ya usada este turno (máximo una por turno). */
  repairUsed: boolean;
  stats: GameStats;
}

export type Action =
  | { type: 'deploy'; hand: number; x: number; y: number }
  | { type: 'move'; unit: number; x: number; y: number }
  | { type: 'attack'; unit: number; x: number; y: number }
  | { type: 'heal'; unit: number; x: number; y: number }
  | { type: 'item'; hand: number; x: number; y: number }
  | { type: 'discard'; hand: number }
  | { type: 'end' };

/** Por qué desaparece un cadáver: caducado, pisoteado, borrado por un área o destruido en una casilla de despliegue. */
export type RemoveReason = 'expired' | 'stomp' | 'aoe' | 'smash';

export type TargetRef = { kind: 'unit'; id: number } | { kind: 'crystal'; id: number };

export type GameEvent =
  | { t: 'deploy'; unit: number; def: string; owner: PlayerId; x: number; y: number }
  | { t: 'move'; unit: number; path: Pos[] }
  | { t: 'stomp'; unit: number; victim: number; x: number; y: number }
  | { t: 'attack'; unit: number; from: Pos; to: Pos; style: AttackStyle }
  | { t: 'damage'; target: TargetRef; x: number; y: number; amount: number; hp: number; maxHp: number; kind: DmgType | 'true' | 'poison' }
  | { t: 'heal'; target: TargetRef; x: number; y: number; amount: number; hp: number; maxHp: number }
  | { t: 'revive'; unit: number; x: number; y: number; hp: number; maxHp: number }
  | { t: 'ko'; unit: number; x: number; y: number }
  | { t: 'push'; unit: number; from: Pos; to: Pos }
  | { t: 'chain'; from: Pos; to: Pos }
  | { t: 'crystalBreak'; crystal: number; owner: PlayerId; x: number; y: number }
  | { t: 'equip'; unit: number; item: string; x: number; y: number }
  | { t: 'aoe'; item: string; owner: PlayerId; x: number; y: number }
  | { t: 'remove'; unit: number; x: number; y: number; reason: RemoveReason }
  | { t: 'status'; unit: number; status: 'weak' | 'poison' | 'shell' | 'scroll'; x: number; y: number }
  | { t: 'discard'; player: PlayerId; tile: string }
  | { t: 'draw'; player: PlayerId; count: number }
  | { t: 'refund'; unit: number; x: number; y: number }
  | { t: 'turn'; player: PlayerId; turn: number }
  | { t: 'erosion'; player: PlayerId; amount: number }
  | { t: 'win'; player: PlayerId; reason: 'crystals' | 'units' | 'surrender' };

export interface ActionResult {
  state: GameState;
  events: GameEvent[];
}

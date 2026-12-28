import { factionDef, isUnitTile, itemDef, mapDef, sanitizeFirstTurnAp, unitDef, W, H } from '../engine';
import type { GameState } from '../engine';
import type { Difficulty } from '../ai/levels';

export interface Settings {
  sound: boolean;
  /** Volumen de los efectos. */
  volume: number;
  music: boolean;
  musicVolume: number;
  fast: boolean;
  firstTurnAp: number;
  showThreat: boolean;
  /** En pasar-y-jugar, gira el tablero para que cada jugador vea su lado abajo/izquierda. */
  flip: boolean;
  /** Ya se mostró la introducción de la primera partida (versiones anteriores). */
  tutorialSeen: boolean;
  /** Ya se jugó la primera batalla guiada. */
  guideDone: boolean;
  /** Tras unos segundos sin tocar nada, una mano sugiere una jugada. */
  hints: boolean;
  /** Partidas contra el rival empezadas: las tres primeras son en Aprendiz. */
  games: number;
}

export type Mode = 'ai' | 'local';

export interface SavedGame {
  version: typeof SAVE_VERSION;
  mode: Mode;
  /** Qué jugadores controla la IA. */
  ai: [boolean, boolean];
  difficulty: Difficulty;
  state: GameState;
  /** Estados anteriores dentro del turno (para deshacer). */
  undo: GameState[];
  /** En pasar-y-jugar, si ya se mostró la cortina del turno actual. */
  revealed: boolean;
  savedAt: number;
}

const SETTINGS_KEY = 'cristalia.settings.v1';
const SAVE_KEY = 'cristalia.save.v1';

export const DEFAULT_SETTINGS: Settings = { sound: true, volume: 0.7, music: true, musicVolume: 0.6, fast: false, firstTurnAp: 3, showThreat: true, flip: true, tutorialSeen: false, guideDone: false, hints: true, games: 0 };

// Si el navegador bloquea o llena localStorage, los datos se guardan en memoria durante la sesión:
// así, por ejemplo, abrir las reglas desde la pausa y volver no pierde la partida.
const memory = new Map<string, string | null>();

export function getItem(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
}

export function loadSettings(): Settings {
  const raw = getItem(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const d = DEFAULT_SETTINGS;
    const bool = (k: keyof Settings): boolean => (typeof o[k] === 'boolean' ? (o[k] as boolean) : (d[k] as boolean));
    const vol = (k: 'volume' | 'musicVolume'): number => (typeof o[k] === 'number' && Number.isFinite(o[k]) ? Math.max(0, Math.min(1, o[k])) : d[k]);
    return {
      sound: bool('sound'),
      volume: vol('volume'),
      // Quien ya había apagado el sonido, o lo tenía a cero, no debe encontrarse con música al actualizar.
      music: typeof o.music === 'boolean' ? o.music : bool('sound') && o.volume !== 0,
      musicVolume: vol('musicVolume'),
      fast: bool('fast'),
      firstTurnAp: sanitizeFirstTurnAp(o.firstTurnAp),
      showThreat: bool('showThreat'),
      flip: bool('flip'),
      tutorialSeen: bool('tutorialSeen'),
      // Quien ya jugaba antes de que existiera la batalla guiada no tiene que pasar por ella.
      guideDone: typeof o.guideDone === 'boolean' ? o.guideDone : bool('tutorialSeen'),
      hints: bool('hints'),
      games: typeof o.games === 'number' && Number.isInteger(o.games) && o.games >= 0 ? o.games : 0,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  setItem(SETTINGS_KEY, JSON.stringify(s));
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const isInt = (n: unknown): n is number => Number.isInteger(n);
const isBool = (b: unknown): b is boolean => typeof b === 'boolean';
const known = (fn: () => unknown): boolean => {
  try {
    fn();
    return true;
  } catch {
    return false;
  }
};

/** Comprueba a fondo un estado guardado: una partida corrupta o de otra versión no debe romper el juego. */
export function validState(s: unknown): s is GameState {
  if (!s || typeof s !== 'object') return false;
  const g = s as GameState;
  if (g.version !== 1 || typeof g.mapId !== 'string' || !known(() => mapDef(g.mapId))) return false;
  if (!isInt(g.turn) || g.turn < 1 || (g.current !== 0 && g.current !== 1) || !isInt(g.ap) || g.ap < 0 || g.ap > 6) return false;
  if (!isInt(g.rng) || !isInt(g.nextId) || !isInt(g.firstTurnAp)) return false;
  if (g.winner !== null && g.winner !== 0 && g.winner !== 1) return false;
  if (!isBool(g.refundUsed) || !isBool(g.repairUsed)) return false;
  if (!Array.isArray(g.players) || g.players.length !== 2) return false;
  const tileOk = (t: unknown) => typeof t === 'string' && (isUnitTile(t) || known(() => itemDef(t)));
  for (const p of g.players) {
    if (!p || typeof p.faction !== 'string' || !known(() => factionDef(p.faction))) return false;
    if (!Array.isArray(p.hand) || p.hand.length > 6 || !p.hand.every(tileOk)) return false;
    if (!Array.isArray(p.bag) || !p.bag.every(tileOk)) return false;
  }
  if (!Array.isArray(g.units) || !Array.isArray(g.crystals) || g.crystals.length !== 4) return false;
  const seen = new Set<string>();
  const pos = (x: unknown, y: unknown) => isInt(x) && isInt(y) && x >= 0 && y >= 0 && x < W && y < H;
  for (const u of g.units) {
    if (!u || !isInt(u.id) || typeof u.def !== 'string' || !known(() => unitDef(u.def))) return false;
    if ((u.owner !== 0 && u.owner !== 1) || !pos(u.x, u.y) || !isBool(u.ko)) return false;
    if (typeof u.hp !== 'number' || typeof u.maxHp !== 'number' || u.hp < 0 || u.hp > u.maxHp) return false;
    if (!Array.isArray(u.items) || !u.items.every((i) => known(() => itemDef(i)))) return false;
    if (typeof u.scroll !== 'number' || !isBool(u.shell) || !isBool(u.weak) || !isInt(u.poison) || typeof u.poisonDmg !== 'number' || !isInt(u.koTurn)) return false;
    const k = `${u.x},${u.y}`;
    if (seen.has(k)) return false;
    seen.add(k);
  }
  for (const c of g.crystals) {
    if (!c || !isInt(c.id) || (c.owner !== 0 && c.owner !== 1) || !pos(c.x, c.y) || typeof c.hp !== 'number' || typeof c.maxHp !== 'number' || c.hp < 0 || c.hp > c.maxHp) return false;
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) return false;
    seen.add(k);
  }
  const st = g.stats;
  if (!st || !['kos', 'crystalDmg', 'damage', 'healing', 'actions'].every((k) => Array.isArray((st as unknown as Record<string, unknown>)[k]))) return false;
  return true;
}

export function validSave(g: unknown): g is SavedGame {
  if (!g || typeof g !== 'object') return false;
  const v = g as SavedGame;
  if (v.version !== SAVE_VERSION || (v.mode !== 'ai' && v.mode !== 'local') || !DIFFICULTIES.includes(v.difficulty)) return false;
  if (!Array.isArray(v.ai) || v.ai.length !== 2 || !v.ai.every(isBool) || (v.ai[0] && v.ai[1])) return false;
  if (!isBool(v.revealed) || !Array.isArray(v.undo)) return false;
  return validState(v.state) && v.undo.every(validState);
}

/**
 * Migraciones del guardado entre versiones del juego: MIGRATIONS[n] convierte un guardado de la versión n a la n+1.
 * Cuando una actualización cambie el formato (o renombre unidades, objetos o mapas), se sube SAVE_VERSION y se añade
 * aquí el paso correspondiente, para que las partidas en curso sobrevivan a la actualización.
 */
export const SAVE_VERSION = 1;
const MIGRATIONS: Record<number, (g: Record<string, unknown>) => Record<string, unknown>> = {};

export function migrateSave(raw: unknown): unknown {
  let g = raw as Record<string, unknown> | null;
  while (g && typeof g === 'object' && typeof g.version === 'number' && g.version < SAVE_VERSION && MIGRATIONS[g.version]) {
    g = MIGRATIONS[g.version](g);
  }
  return g;
}

/** Copia de una partida que no se pudo abrir: no se borra sin más, por si una versión posterior puede rescatarla. */
const RESCUE_KEY = 'cristalia.save.rescue';
let unreadable = false;

/** Indica (una sola vez) si al cargar se apartó una partida que no se podía abrir. */
export function takeUnreadableNotice(): boolean {
  const u = unreadable;
  unreadable = false;
  return u;
}

/** Quita la partida guardada dejando la copia. Primero libera su sitio: con el almacén lleno no caben las dos. */
export function setAsideGame(): void {
  const raw = getItem(SAVE_KEY);
  if (!raw) return;
  setItem(SAVE_KEY, null);
  setItem(RESCUE_KEY, raw);
  unreadable = true;
}

export function loadGame(): SavedGame | null {
  const raw = getItem(SAVE_KEY);
  if (!raw) return null;
  let g: unknown;
  try {
    g = migrateSave(JSON.parse(raw));
  } catch {
    g = null;
  }
  if (!validSave(g)) {
    setAsideGame();
    return null;
  }
  if (g.state.winner !== null) {
    setItem(SAVE_KEY, null);
    return null;
  }
  return g;
}

let persistAsked = false;

export function saveGame(g: SavedGame): void {
  setItem(SAVE_KEY, JSON.stringify(g));
  // Pide al navegador que no borre los datos por falta de espacio o inactividad (una vez por sesión).
  if (!persistAsked) {
    persistAsked = true;
    try {
      void navigator.storage?.persist?.().catch(() => undefined);
    } catch {
      /* sin API de almacenamiento persistente */
    }
  }
}

export function clearGame(): void {
  setItem(SAVE_KEY, null);
}

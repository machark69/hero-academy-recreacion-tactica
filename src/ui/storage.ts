import type { GameState, PlayerId } from '../engine';
import type { Difficulty } from '../ai/ai';

export interface Settings {
  sound: boolean;
  volume: number;
  fast: boolean;
  firstTurnAp: number;
  showThreat: boolean;
  /** En pasar-y-jugar, gira el tablero para que cada jugador vea su lado abajo/izquierda. */
  flip: boolean;
  /** Ya se mostró la introducción de la primera partida. */
  tutorialSeen: boolean;
}

export type Mode = 'ai' | 'local';

export interface SavedGame {
  version: 1;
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

export const DEFAULT_SETTINGS: Settings = { sound: true, volume: 0.7, fast: false, firstTurnAp: 3, showThreat: true, flip: true, tutorialSeen: false };

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* almacenamiento lleno o bloqueado: se ignora */
  }
}

export function loadSettings(): Settings {
  const raw = safeGet(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  safeSet(SETTINGS_KEY, JSON.stringify(s));
}

export function loadGame(): SavedGame | null {
  const raw = safeGet(SAVE_KEY);
  if (!raw) return null;
  try {
    const g = JSON.parse(raw) as SavedGame;
    if (g.version !== 1 || !g.state || g.state.winner !== null) return null;
    return g;
  } catch {
    return null;
  }
}

export function saveGame(g: SavedGame): void {
  safeSet(SAVE_KEY, JSON.stringify(g));
}

export function clearGame(): void {
  safeSet(SAVE_KEY, null);
}

export function humanPlayers(g: Pick<SavedGame, 'ai'>): PlayerId[] {
  return ([0, 1] as PlayerId[]).filter((p) => !g.ai[p]);
}

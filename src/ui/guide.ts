// La primera batalla guiada: mismo motor, mismas reglas, con un estado inicial y una semilla fijos
// para que todas las primeras partidas empiecen igual. La guía (una mano que señala qué tocar) vive
// en la vista de la partida; aquí solo se prepara el tablero.
import { newGame } from '../engine';
import type { GameState } from '../engine';
import { GUIDE_RIVAL } from './cast';

export const GUIDE_SEED = 7;
export const GUIDE_MAP = 'vado';

/** Estado inicial de la primera batalla: tú empiezas, con el equipo elegido, contra su rival fijo. */
export function guideGame(faction: string): GameState {
  return newGame({ factions: [faction, GUIDE_RIVAL[faction] ?? 'espinas'], mapId: GUIDE_MAP, seed: GUIDE_SEED, first: 0, firstTurnAp: 3 });
}

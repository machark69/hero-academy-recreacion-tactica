import type { FactionDef, ItemDef, MapDef, PlayerId, TileKind, UnitDef } from '../types';
import { FACTIONS, ITEMS, UNITS } from './factions';
import { MAPS } from './maps';

export { FACTIONS, ITEMS, UNITS, MAPS };

export const W = 9;
export const H = 5;
export const HAND_SIZE = 6;
export const AP_PER_TURN = 5;
export const CRYSTAL_HP = 4500;
export const TILE_POWER = 100;
export const TILE_ARMOR = 0.2;
export const TILE_WARD = 0.2;
export const TILE_ASSAULT = 300;
export const MIN_OPENING_UNITS = 3;
export const MAX_RES = 0.9;
/** Turno global desde el que los cristales sufren erosión al inicio del turno de su dueño (regla anti-bloqueo). */
export const EROSION_TURN = 80;
/** Daño de erosión por ronda transcurrida desde EROSION_TURN (100, 100, 200, 200, 300…). */
export const EROSION_STEP = 100;

const unitById = new Map<string, UnitDef>(UNITS.map((d) => [d.id, d]));
const itemById = new Map<string, ItemDef>(ITEMS.map((d) => [d.id, d]));
const factionById = new Map<string, FactionDef>(FACTIONS.map((d) => [d.id, d]));
const mapById = new Map<string, MapDef>(MAPS.map((d) => [d.id, d]));

export function unitDef(id: string): UnitDef {
  const d = unitById.get(id);
  if (!d) throw new Error(`Unidad desconocida: ${id}`);
  return d;
}

export function itemDef(id: string): ItemDef {
  const d = itemById.get(id);
  if (!d) throw new Error(`Ítem desconocido: ${id}`);
  return d;
}

export function isUnitTile(id: string): boolean {
  return unitById.has(id);
}

export function factionDef(id: string): FactionDef {
  const d = factionById.get(id);
  if (!d) throw new Error(`Facción desconocida: ${id}`);
  return d;
}

export function mapDef(id: string): MapDef {
  const d = mapById.get(id);
  if (!d) throw new Error(`Mapa desconocido: ${id}`);
  return d;
}

export interface CellInfo {
  kind: TileKind;
  /** Dueño de la casilla de despliegue. */
  owner: PlayerId | null;
}

export interface ParsedMap {
  cells: CellInfo[];
  crystals: { owner: PlayerId; x: number; y: number }[];
  deploy: [number[], number[]];
}

const parsed = new Map<string, ParsedMap>();

export function parseMap(id: string): ParsedMap {
  const cached = parsed.get(id);
  if (cached) return cached;
  const p = parseMapDef(mapDef(id));
  parsed.set(id, p);
  return p;
}

/** Interpreta las filas de un mapa (D/d despliegue, C/c cristal, F fuerza, B bastión, E égida, S asedio, . llano). */
export function parseMapDef(m: MapDef): ParsedMap {
  const id = m.id;
  if (m.rows.length !== H || m.rows.some((r) => r.length !== W)) throw new Error(`Mapa mal formado: ${id}`);
  const cells: CellInfo[] = [];
  const crystals: ParsedMap['crystals'] = [];
  const deploy: [number[], number[]] = [[], []];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ch = m.rows[y][x];
      let cell: CellInfo = { kind: 'plain', owner: null };
      switch (ch) {
        case 'D': cell = { kind: 'deploy', owner: 0 }; deploy[0].push(y * W + x); break;
        case 'd': cell = { kind: 'deploy', owner: 1 }; deploy[1].push(y * W + x); break;
        case 'C': crystals.push({ owner: 0, x, y }); break;
        case 'c': crystals.push({ owner: 1, x, y }); break;
        case 'F': cell = { kind: 'power', owner: null }; break;
        case 'B': cell = { kind: 'armor', owner: null }; break;
        case 'E': cell = { kind: 'ward', owner: null }; break;
        case 'S': cell = { kind: 'assault', owner: null }; break;
        case '.': break;
        default: throw new Error(`Carácter de mapa desconocido: ${ch}`);
      }
      cells.push(cell);
    }
  }
  return { cells, crystals, deploy };
}

export function cellAt(mapId: string, x: number, y: number): CellInfo {
  return parseMap(mapId).cells[y * W + x];
}

/** Lista de fichas de la bolsa inicial de una facción. */
export function factionBag(factionId: string): string[] {
  const f = factionDef(factionId);
  const bag: string[] = [];
  for (const id of f.units) for (let i = 0; i < unitDef(id).count; i++) bag.push(id);
  for (const id of f.items) for (let i = 0; i < itemDef(id).count; i++) bag.push(id);
  return bag;
}

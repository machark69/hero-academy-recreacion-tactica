import type { Action, GameState } from '../engine';
import type { Difficulty } from './ai';

type Pending = { resolve: (a: Action[]) => void; reject: (e: Error) => void; timer: number };

/** Tiempo máximo que se espera al worker antes de darlo por colgado y calcular en el hilo principal. */
const WORKER_TIMEOUT_MS = 12000;

class Cancelled extends Error {}

/**
 * Ejecuta la IA en un Web Worker para no bloquear la interfaz. Si el worker no existe, falla o se cuelga,
 * calcula en el hilo principal (el módulo de la IA se carga solo entonces). Al cerrar la partida,
 * `dispose` cancela todo lo pendiente sin calcular nada más.
 */
export class AiClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  private disposed = false;

  constructor() {
    try {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<{ id: number; actions?: Action[]; error?: string }>) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        this.pending.delete(e.data.id);
        clearTimeout(p.timer);
        if (e.data.actions) p.resolve(e.data.actions);
        else p.reject(new Error(e.data.error ?? 'IA sin respuesta'));
      };
      this.worker.onerror = () => this.dropWorker(new Error('worker caído'));
    } catch {
      this.worker = null;
    }
  }

  private dropWorker(reason: Error): void {
    this.worker?.terminate();
    this.worker = null;
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(reason);
    }
    this.pending.clear();
  }

  private async local(state: GameState, difficulty: Difficulty, seed: number): Promise<Action[]> {
    const { planTurn } = await import('./ai');
    if (this.disposed) return [];
    return planTurn(state, difficulty, seed);
  }

  /** Plan de la IA para el turno. Devuelve [] si el cliente se ha cerrado entretanto. */
  async plan(state: GameState, difficulty: Difficulty, seed: number): Promise<Action[]> {
    if (this.disposed) return [];
    if (!this.worker) return this.local(state, difficulty, seed);
    const id = ++this.seq;
    try {
      return await new Promise<Action[]>((resolve, reject) => {
        const timer = window.setTimeout(() => this.dropWorker(new Error('worker sin respuesta')), WORKER_TIMEOUT_MS);
        this.pending.set(id, { resolve, reject, timer });
        this.worker!.postMessage({ id, state, difficulty, seed });
      });
    } catch (e) {
      if (e instanceof Cancelled || this.disposed) return [];
      return this.local(state, difficulty, seed);
    }
  }

  dispose(): void {
    this.disposed = true;
    this.dropWorker(new Cancelled('partida cerrada'));
  }
}

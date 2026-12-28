// Vista y controlador de la partida: tablero, mano, HUD, selección, vista previa, deshacer, IA y turnos.
import {
  applyAction, attackOptions, attackRange, area3, cellAt, crystalAt, deployOptions, dist, EROSION_TURN, erosionAt, factionDef,
  H, healOptions, isLegal, isUnitTile, itemDef, itemOptions, moveOptions, other, previewAction, unitAt, unitById,
  unitDef, unitsRemaining, W,
} from '../engine';
import type { Action, GameEvent, GameState, PlayerId, Preview, UnitState } from '../engine';
import { AiClient } from '../ai/client';
import { DIFFICULTIES } from '../ai/levels';
import { audio } from './audio';
import { moodOf } from './mood';
import { IC, STATUS_ICONS, TILE_INFO, crystalPhase, crystalSVG, figureHTML, itemSVG, pedestalSVG, portraitSVG, TEAM_NAMES, tileIcon, tileSVG } from './art';
import { CAST, itemShort, leaderOf } from './cast';
import { clear, h, sleep, tk, tooSoon } from './dom';
import { Fx, type Pose, type Stage } from './fx';
import { HANDS_OFF_TURNS, hintSeed, quietTurns, rivalSeed } from './guide';
import { enliven, reducedMotion } from './life';
import { puppetSVG, wound } from './puppets';
import { clearGame, saveGame, type SavedGame, type Settings } from './storage';
import { abilityBlock, crystalHeader, itemBlock, itemHeader, tileBlock, unitHeader, unitStatsGrid, unitTags } from './text';
import { ROLE_NAMES } from './art';
import { sceneHTML } from './world';

export interface AppApi {
  settings: Settings;
  saveSettings(): void;
  goMenu(): void;
  openRules(): void;
  rematch(prev: SavedGame): void;
}

type TKind = 'move' | 'deploy' | 'attack' | 'heal' | 'item';
interface Target {
  kind: TKind;
  action: Action;
  stomp?: boolean;
}

type Sel = { kind: 'none' } | { kind: 'unit'; id: number } | { kind: 'hand'; index: number } | { kind: 'cell'; x: number; y: number };

interface Pending {
  key: string;
  target: Target;
  preview: Preview;
}

const key = (x: number, y: number) => `${x},${y}`;

/** Con las pistas activas, cuánto se espera sin tocar nada antes de sugerir una jugada. */
const HINT_AFTER_MS = 6000;

/** Icono de cada tipo de casilla resaltada. */
const HL_ICON: Record<string, string> = { move: IC.step, attack: IC.sword, heal: IC.heart, deploy: IC.drop, item: IC.spark, nolos: IC.noeye };

/** La cámara: cuánto se inclina el suelo y a cuántas losas de distancia mira. Los mismos números, en `.ground` (game.css). */
const TILT = (26 * Math.PI) / 180;
const DEPTH = 22;
/** Aire sobre la fila del fondo, en losas: ahí asoman sus cabezas. */
const HEAD = 0.85;
/** Cuánto más ancha que honda puede ser una losa para que el tablero llene el ancho, y cuánto mide una figura en losas de hondo. */
const WIDE = 1.7;
const TALL = 1.12;

export class GameView implements Stage {
  readonly root: HTMLElement;
  s: GameState;
  private undoStack: GameState[];
  private revealed: boolean;
  private sel: Sel = { kind: 'none' };
  private targets = new Map<string, Target>();
  /** Enemigos al alcance de la unidad elegida pero tapados (sin línea de visión). */
  private noSight: { x: number; y: number }[] = [];
  private pending: Pending | null = null;
  private hover: Pending | null = null;
  private busy = false;
  private disposed = false;
  private endConfirm = false;
  private endTimer = 0;
  private lastPointer = 'mouse';
  private infoExpanded = false;
  private aiThinking = false;
  private ai = new AiClient();
  /** Cambia al cerrar la partida o rendirse: las tareas asíncronas de una época anterior se abandonan. */
  private epoch = 0;
  private resultShown = false;
  /** Cuándo se pidió confirmar algo (terminar, rendirse, atacar…). */
  private armedAt = 0;
  private thinkEl: HTMLElement | null = null;
  private overlayReturn: HTMLElement | null = null;
  /** Último control con foco (para devolverlo tras redibujar). */
  private focusKey: string | null = null;
  /** Casilla con foco de teclado en el tablero (tabulación itinerante). */
  private focusCell = { x: 0, y: 2 };
  private fx: Fx;
  private ro: ResizeObserver;
  /** Plan sugerido para lo que queda de turno (guía y pistas); se descarta cuando el tablero cambia. */
  private hintPlan: Action[] | null = null;
  private hintFor: GameState | null = null;
  private hintTimer = 0;
  private hintBusy = false;
  private guideQueued = false;
  /** La mano está a la vista. En la batalla guiada lo está siempre; con pistas, tras un rato sin tocar. */
  private hintOn = false;
  /** Racha de turnos de cada jugador sin que salte la mano, y si ha saltado en este. No se guarda. */
  quiet: [number, number] = [0, 0];
  hinted = false;
  private pointerEl: HTMLElement | null = null;
  private nextEl: HTMLElement | null = null;

  // Geometría
  cell = 64;
  /** La losa sin inclinar: ancho y hondo. */
  private tileW = 64;
  private tileH = 64;
  private portrait = true;
  private viewer: PlayerId = 0;

  // Elementos
  private hudEl!: HTMLElement;
  private wrapEl!: HTMLElement;
  boardEl!: HTMLElement;
  private cellsEl!: HTMLElement;
  private hlEl!: HTMLElement;
  private piecesEl!: HTMLElement;
  private barsEl!: HTMLElement;
  fxLayer!: HTMLElement;
  private marksEl!: HTMLElement;
  /** Insignias sobre las fichas (a quién se puede atacar o curar). */
  private tagsEl!: HTMLElement;
  private infoEl!: HTMLElement;
  private barEl!: HTMLElement;
  private handEl!: HTMLElement;
  private cellEls = new Map<string, HTMLElement>();
  private unitEls = new Map<number, HTMLElement>();
  /** Barra de vida de cada unidad: en su propia capa, por encima de todas las figuras. */
  private bars = new Map<number, HTMLElement>();
  private crystalEls = new Map<number, HTMLElement>();
  private overlayEl: HTMLElement | null = null;

  constructor(
    private app: AppApi,
    private save0: SavedGame,
    /** Primera batalla guiada: la mano señala siempre qué tocar. */
    private guided = false,
  ) {
    this.s = save0.state;
    this.undoStack = save0.undo ?? [];
    this.revealed = save0.revealed;
    this.root = h('div', { class: 'game life' });
    this.build();
    this.fx = new Fx(this);
    this.viewer = this.computeViewer();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.wrapEl);
    window.addEventListener('keydown', this.onKey);
    this.root.addEventListener('pointerdown', this.onActivity, true);
    this.root.addEventListener('keydown', this.onActivity, true);
    if (new URLSearchParams(location.search).has('e2e')) {
      (window as unknown as { __cristalia: unknown }).__cristalia = {
        state: () => this.s,
        ready: () => this.isInteractive() && !this.overlayEl,
        sel: () => this.sel,
        overlay: () => this.overlayEl?.dataset.kind ?? null,
        plan: () => this.ai.plan(this.s, 'medium', this.s.turn * 31 + 7),
        guided: () => this.guided,
        touch: (clientX: number, clientY: number) => {
          const target = document.elementFromPoint(clientX, clientY);
          return this.wrapEl.contains(target) ? this.touched({ clientX, clientY, target } as unknown as MouseEvent) : null;
        },
        targets: () => [...this.targets].map(([k, t]) => ({ key: k, kind: t.kind })),
      };
    }
  }

  get speed(): number {
    return this.app.settings.fast ? 0.5 : 1;
  }

  // ───────────── Construcción ─────────────

  private build(): void {
    this.hudEl = h('div', { class: 'hud' });
    this.cellsEl = h('div', { class: 'layer cells' });
    this.hlEl = h('div', { class: 'layer hl' });
    this.piecesEl = h('div', { class: 'layer pieces' });
    this.barsEl = h('div', { class: 'layer bars' });
    this.fxLayer = h('div', { class: 'layer fx' });
    this.marksEl = h('div', { class: 'layer marks' });
    this.tagsEl = h('div', { class: 'layer tags' });
    this.boardEl = h('div', { class: 'board', 'data-map': this.s.mapId }, h('div', { class: 'ground' }, this.cellsEl, this.hlEl), this.piecesEl, this.barsEl, this.tagsEl, this.fxLayer, this.marksEl);
    this.wrapEl = h('div', { class: 'board-wrap' }, this.boardEl);
    this.infoEl = h('div', { class: 'info' });
    this.barEl = h('div', { class: 'bar' });
    this.handEl = h('div', { class: 'hand' });
    this.root.innerHTML = sceneHTML(this.s.mapId);
    this.root.append(this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl);

    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        const c = cellAt(this.s.mapId, x, y);
        const cls = ['cell', `t-${c.kind}`, (x + y) % 2 ? 'alt' : ''];
        if (c.kind === 'deploy' && c.owner !== null) cls.push(`own${c.owner}`);
        if (crystalAt(this.s, x, y)) cls.push('crystal-cell');
        const el = h('div', { class: cls.join(' '), 'data-x': x, 'data-y': y, role: 'button', tabindex: -1 });
        if (c.kind !== 'plain') el.append(h('span', { class: 'ticon', 'data-owner': c.kind === 'deploy' && c.owner !== null ? c.owner : undefined, html: tileIcon(c.kind, c.owner) }));
        this.cellsEl.append(el);
        this.cellEls.set(key(x, y), el);
      }
    }

    // Escucha el hueco del tablero y no el suelo: las cabezas de la fila del fondo se salen de él.
    this.wrapEl.addEventListener('pointerdown', (e) => {
      this.lastPointer = e.pointerType || 'mouse';
    });
    this.wrapEl.addEventListener('click', (e) => {
      const at = this.touched(e);
      if (at) this.onCell(at.x, at.y, at.doubt);
    });
    // Dentro de una misma losa se puede pasar de ella a la cabeza que la tapa: no basta con entrar y salir.
    this.wrapEl.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const at = this.touched(e) ?? { x: -1, y: -1 };
      this.onHover(at.x, at.y);
    });
    this.wrapEl.addEventListener('pointerleave', () => this.onHover(-1, -1));
    this.boardEl.setAttribute('role', 'group');
    this.boardEl.setAttribute('aria-label', 'Tablero. Usa las flechas para moverte por las casillas e Intro para elegir.');
    this.boardEl.addEventListener('keydown', this.onBoardKey);
    this.boardEl.addEventListener('focusin', (e) => {
      const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      if (!cell) return;
      this.focusCell = { x: Number(cell.dataset.x), y: Number(cell.dataset.y) };
      this.updateRoving();
      if (this.lastPointer === 'keyboard') this.onHover(this.focusCell.x, this.focusCell.y);
    });
    this.root.addEventListener('focusin', (e) => {
      const t = e.target as HTMLElement;
      this.focusKey = t.dataset.act ? `act:${t.dataset.act}` : t.dataset.hand !== undefined ? `hand:${t.dataset.hand}` : t.classList.contains('cell') ? 'cell' : null;
    });
    this.root.addEventListener('keydown', () => {
      this.lastPointer = 'keyboard';
    }, true);
  }

  /**
   * Qué casilla se ha tocado. Las figuras son más altas que su losa y pisan la de detrás: tocar un cuerpo es tocar a su
   * dueño, y la cabeza también, salvo que en la losa que tapa haya alguien, algo que hacer o algo que consultar. Si a quien
   * se toca se le puede pegar o curar, manda él; pero si detrás hay una losa a la que ir, queda la duda (`doubt`) y se confirma.
   */
  private touched(e: MouseEvent): { x: number; y: number; doubt?: boolean } | null {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    const under = cell && { x: Number(cell.dataset.x), y: Number(cell.dataset.y) };
    const r = this.boardEl.getBoundingClientRect();
    const taken = !!under && !!(unitAt(this.s, under.x, under.y) || crystalAt(this.s, under.x, under.y));
    const quiet = !under || !(taken || this.targets.has(key(under.x, under.y)) || !['plain', 'deploy'].includes(cellAt(this.s.mapId, under.x, under.y).kind));
    const hit = this.s.units
      .filter((u) => !u.ko)
      .map((u) => ({ u, p: this.project(u.x, u.y) }))
      .filter(({ u, p }) => {
        const size = this.cell * p.k;
        const up = (p.y - (e.clientY - r.top)) / size;
        return Math.abs(e.clientX - r.left - p.x) < size * 0.33 && up > 0 && up < (quiet || (!taken && this.targets.has(key(u.x, u.y))) ? 1.05 : 0.5);
      })
      .sort((a, b) => b.p.y - a.p.y)[0];
    return hit ? { x: hit.u.x, y: hit.u.y, doubt: !!under && key(under.x, under.y) !== key(hit.u.x, hit.u.y) && this.targets.has(key(under.x, under.y)) } : under;
  }

  // ───────────── Teclado y accesibilidad del tablero ─────────────

  private onBoardKey = (e: KeyboardEvent): void => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (!cell || this.overlayEl) return;
    const x = Number(cell.dataset.x);
    const y = Number(cell.dataset.y);
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = moves[e.key];
    if (d) {
      e.preventDefault();
      const cur = this.toScreen(x, y);
      for (let tx = 0; tx < W; tx++) {
        for (let ty = 0; ty < H; ty++) {
          const sc = this.toScreen(tx, ty);
          if (sc.c === cur.c + d[0] && sc.r === cur.r + d[1]) {
            this.focusCell = { x: tx, y: ty };
            this.updateRoving();
            this.cellEls.get(key(tx, ty))?.focus();
            return;
          }
        }
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      this.lastPointer = 'keyboard';
      this.onCell(x, y);
    }
  };

  /** Solo una casilla del tablero entra en el orden de tabulación; las flechas mueven el foco entre ellas. */
  private updateRoving(): void {
    const k = key(this.focusCell.x, this.focusCell.y);
    for (const [ck, el] of this.cellEls) el.tabIndex = ck === k ? 0 : -1;
  }

  /** Nombre accesible de cada casilla: coordenada, contenido, tipo de casilla y lo que pasaría al elegirla. */
  private labelCells(): void {
    const verb: Record<Target['kind'], string> = { move: 'mover aquí', attack: 'atacar', heal: 'curar', deploy: 'desplegar aquí', item: 'usar el objeto aquí' };
    for (const [k, el] of this.cellEls) {
      const [x, y] = k.split(',').map(Number);
      const parts = [`${'ABCDEFGHI'[x]}${y + 1}`];
      const u = unitAt(this.s, x, y);
      const c = crystalAt(this.s, x, y);
      el.classList.toggle('busy', !!u);
      if (u) parts.push(`${unitDef(u.def).name} ${TEAM_NAMES[u.owner].toLowerCase()}${u.ko ? ', derribado' : `, ${u.hp} de ${u.maxHp} de vida`}`);
      else if (c) parts.push(`cristal ${TEAM_NAMES[c.owner].toLowerCase()}, ${c.hp > 0 ? `${c.hp} de vida` : 'roto'}`);
      else parts.push('vacía');
      const cell = cellAt(this.s.mapId, x, y);
      if (cell.kind !== 'plain') parts.push(`casilla de ${TILE_INFO[cell.kind].name}${cell.kind === 'deploy' && cell.owner !== null ? ` ${TEAM_NAMES[cell.owner].toLowerCase()}` : ''}`);
      const t = this.targets.get(k);
      if (t) parts.push(t.stomp ? 'mover aquí y pisotear' : verb[t.kind]);
      else if (this.noSight.some((n) => n.x === x && n.y === y)) parts.push('al alcance pero sin línea de visión');
      if (this.sel.kind === 'unit' && u && u.id === this.sel.id) parts.push('seleccionada');
      el.setAttribute('aria-label', parts.join(', '));
    }
    this.updateRoving();
  }

  /** Si el foco se perdió al redibujar, lo devuelve al control equivalente; con teclado, si ya no existe, al tablero. */
  private restoreFocus(): void {
    const a = document.activeElement as HTMLElement | null;
    if (!this.focusKey || this.overlayEl || (a && a !== document.body && a.isConnected)) return;
    const [kind, v] = this.focusKey.split(':');
    let el = kind === 'cell' ? null : this.root.querySelector<HTMLElement>(kind === 'act' ? `[data-act="${v}"]` : `[data-hand="${v}"]`);
    if (kind === 'cell' || this.lastPointer === 'keyboard') el ??= this.cellEls.get(key(this.focusCell.x, this.focusCell.y)) ?? null;
    if (el && !(el as HTMLButtonElement).disabled) el.focus({ preventScroll: true });
  }

  mount(parent: HTMLElement): void {
    parent.append(this.root);
    this.layout(true);
    this.syncAll();
    enliven(this.piecesEl);
    requestAnimationFrame(() => void this.startTurn(true));
  }

  dispose(): void {
    this.disposed = true;
    this.epoch++;
    this.fx.stop();
    this.ro.disconnect();
    this.ai.dispose();
    window.removeEventListener('keydown', this.onKey);
    clearTimeout(this.endTimer);
    clearTimeout(this.hintTimer);
    this.root.remove();
  }

  // ───────────── Geometría ─────────────

  private computeViewer(): PlayerId {
    if (this.save0.mode === 'local') return this.app.settings.flip ? this.s.current : 0;
    return this.save0.ai[0] ? 1 : 0;
  }

  private toScreen(x: number, y: number): { c: number; r: number } {
    const flip = this.viewer === 1;
    if (this.portrait) return flip ? { c: H - 1 - y, r: x } : { c: y, r: W - 1 - x };
    return flip ? { c: W - 1 - x, r: H - 1 - y } : { c: x, r: y };
  }

  /**
   * El centro de una casilla visto por la cámara. Hace la misma cuenta que el `transform` de `.ground`:
   * el suelo se inclina y lo lejano mengua; lo que va encima se coloca de pie en el punto que devuelve.
   */
  private project(x: number, y: number): { x: number; y: number; k: number } {
    const { c, r } = this.toScreen(x, y);
    const cols = this.portrait ? H : W;
    const rows = this.portrait ? W : H;
    const dy = r + 0.5 - rows / 2;
    const k = DEPTH / (DEPTH - dy * Math.sin(TILT));
    return { x: (cols / 2 + (c + 0.5 - cols / 2) * k) * this.tileW, y: (rows / 2 + dy * Math.cos(TILT) * k) * this.tileH, k };
  }

  center(x: number, y: number): { x: number; y: number } {
    return this.project(x, y);
  }

  /** Casilla sobre el suelo, antes de inclinarlo. */
  private tl(x: number, y: number): string {
    const { c, r } = this.toScreen(x, y);
    return `translate(${c * this.tileW}px, ${r * this.tileH}px)`;
  }

  /** Lo que está de pie en una casilla: sin inclinar, y menor cuanto más lejos. */
  stand(x: number, y: number): string {
    const p = this.project(x, y);
    return `translate(${p.x - this.cell / 2}px, ${p.y - this.cell / 2}px) scale(${p.k.toFixed(4)})`;
  }

  /** Coloca una ficha. Las filas de abajo se pintan encima: las figuras sobresalen de su casilla. */
  setPos(el: HTMLElement, x: number, y: number): void {
    el.style.transform = this.stand(x, y);
    el.style.zIndex = String(10 + this.toScreen(x, y).r);
    const bar = this.bars.get(Number(el.dataset.uid));
    if (!bar) return;
    bar.style.transform = el.style.transform;
    // Si la ficha va de camino (Fx la mueve y luego la coloca), su barra hace el mismo viaje.
    for (const a of el.getAnimations()) {
      const e = a.effect as KeyframeEffect;
      bar.animate(e.getKeyframes(), e.getTiming()).currentTime = a.currentTime;
    }
  }

  /** Hacia dónde queda el rival en pantalla para un jugador: un paso de columna o de fila. */
  private forward(owner: PlayerId): { dc: number; dr: number } {
    const a = this.toScreen(0, 0);
    const b = this.toScreen(1, 0);
    const k = owner === 0 ? 1 : -1;
    return { dc: (b.c - a.c) * k, dr: (b.r - a.r) * k };
  }

  /** Giro de las flechas de despliegue, que se dibujan hacia la derecha: apuntan al rival en el tablero y en la ficha. */
  private arrowTurn(owner: PlayerId): string {
    const f = this.forward(owner);
    return `rotate(${Math.round((Math.atan2(f.dr, f.dc) * 180) / Math.PI)}deg)`;
  }

  /** Orienta la figura: hacia el rival o, si se indica, hacia una casilla. */
  private face(el: HTMLElement, owner: PlayerId, from?: { x: number; y: number }, to?: { x: number; y: number }): void {
    let dx = this.forward(owner).dc;
    if (from && to) {
      const a = this.center(from.x, from.y);
      const b = this.center(to.x, to.y);
      dx = (b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
    }
    // Con el rival arriba o abajo, cada equipo mira hacia un lado distinto.
    const left = Math.abs(dx) > 0.15 ? dx < 0 : owner === 1;
    el.classList.toggle('left', left);
    // Su barra de vida va a la espalda y no cambia de lado aunque se gire a pegar.
    if (!to) this.bars.get(Number(el.dataset.uid))?.classList.toggle('left', left);
  }

  private layout(force = false): void {
    const portrait = window.innerHeight >= window.innerWidth * 0.95;
    let reoriented = false;
    if (portrait !== this.portrait || force) {
      reoriented = portrait !== this.portrait;
      this.portrait = portrait;
      this.root.classList.toggle('landscape', !portrait);
    }
    const short = !portrait && window.innerHeight < 560;
    const shortChanged = short !== this.root.classList.contains('short');
    this.root.classList.toggle('short', short);
    this.root.classList.toggle('roomy', portrait && window.innerWidth >= 700);
    this.root.classList.toggle('tight', portrait && window.innerHeight < 720);
    if (reoriented || shortChanged) {
      this.renderBar();
      this.renderInfo();
    }
    const rect = this.wrapEl.getBoundingClientRect();
    const cols = this.portrait ? H : W;
    const rows = this.portrait ? W : H;
    // Mínimo de 20 px: en pantallas diminutas es preferible un tablero pequeño a uno que se salga de su sitio.
    // Lo que ocupa el suelo ya inclinado: de ancho manda la fila más cercana; de alto, además, asoman las figuras del fondo.
    const near = DEPTH / (DEPTH - (rows / 2) * Math.sin(TILT));
    const far = DEPTH / (DEPTH + (rows / 2) * Math.sin(TILT));
    const tall = (rows / 2) * Math.cos(TILT) * (near + far) + HEAD;
    const tileH = Math.max(20, Math.floor(Math.min((rect.width / (cols * near)) * 1.08, rect.height / tall, 150)));
    const tileW = Math.floor(Math.min(rect.width / (cols * near), tileH * WIDE));
    const cell = Math.round(Math.min(tileW, tileH * TALL));
    // Cuántas pegatinas de equipo caben junto a una figura depende del tamaño de la losa.
    this.root.dataset.cells = cell < 50 ? 's' : cell < 80 ? 'm' : 'l';
    const shape = `${this.portrait}${this.viewer}${tileW}x${tileH}`;
    if (!force && this.boardEl.dataset.o === shape) return;
    this.cell = cell;
    this.tileW = tileW;
    this.tileH = tileH;
    this.boardEl.dataset.o = shape;
    this.boardEl.style.width = `${cols * tileW}px`;
    this.boardEl.style.height = `${rows * tileH}px`;
    // El centro del suelo inclinado no es el de su caja: se baja o sube lo justo para que quepa.
    this.boardEl.style.top = `${((rows / 2) * Math.cos(TILT) * (far - near) + HEAD) * 0.5 * tileH}px`;
    for (const [k, v] of [['cell', cell], ['tw', tileW], ['th', tileH]]) this.root.style.setProperty(`--${k}`, `${v}px`);
    for (const [k, el] of this.cellEls) {
      const [x, y] = k.split(',').map(Number);
      el.style.transform = this.tl(x, y);
      const arrow = el.querySelector<HTMLElement>('.ticon[data-owner]');
      if (arrow) arrow.style.transform = this.arrowTurn(Number(arrow.dataset.owner) as PlayerId);
    }
    for (const u of this.s.units) {
      const el = this.unitEls.get(u.id);
      if (el) {
        this.setPos(el, u.x, u.y);
        this.face(el, u.owner);
        this.renderGear(el, u);
      }
    }
    for (const c of this.s.crystals) {
      const el = this.crystalEls.get(c.id);
      if (el) this.setPos(el, c.x, c.y);
    }
    this.renderHighlights();
    this.queueGuide();
  }

  // ───────────── Stage (para Fx) ─────────────

  unitEl(id: number): HTMLElement | undefined {
    return this.unitEls.get(id);
  }

  crystalEl(id: number): HTMLElement | undefined {
    return this.crystalEls.get(id);
  }

  placeUnit(id: number, x: number, y: number): HTMLElement | undefined {
    const u = unitById(this.s, id);
    if (!u) return undefined;
    let el = this.unitEls.get(id);
    if (!el) {
      el = this.makeUnitEl(u);
      this.unitEls.set(id, el);
      this.piecesEl.append(el);
    }
    this.setPos(el, x, y);
    return el;
  }

  updateUnit(id: number, patch: { hp?: number; maxHp?: number; ko?: boolean }): void {
    const el = this.unitEls.get(id);
    if (!el) return;
    if (patch.ko !== undefined) {
      el.classList.toggle('ko', patch.ko);
      el.classList.toggle('st-ko', patch.ko);
    }
    if (patch.hp !== undefined) this.setHp(id, patch.hp, patch.maxHp);
  }

  updateCrystal(id: number, hp: number, maxHp: number): void {
    const el = this.crystalEls.get(id);
    const c = this.s.crystals.find((k) => k.id === id);
    if (!el || !c) return;
    this.setCrystalArt(el, c.owner, hp / maxHp);
  }

  refreshDecor(id: number): void {
    const u = unitById(this.s, id);
    const el = this.unitEls.get(id);
    if (u && el) this.decorate(el, u);
  }

  pose(id: number, pose: Pose | null): void {
    const el = this.unitEls.get(id);
    if (!el) return;
    el.classList.remove('st-attack', 'st-hurt', 'st-cheer', 'st-cast');
    if (pose) el.classList.add(`st-${pose}`);
  }

  aim(id: number, from?: { x: number; y: number }, to?: { x: number; y: number }): void {
    const el = this.unitEls.get(id);
    if (el) this.face(el, Number(el.dataset.owner) as PlayerId, from, to);
  }

  cheer(owner: PlayerId): void {
    for (const el of this.unitEls.values()) if (Number(el.dataset.owner) === owner && !el.classList.contains('ko')) el.classList.add('st-cheer');
  }

  removeUnitEl(id: number): void {
    this.unitEls.get(id)?.remove();
    this.unitEls.delete(id);
    this.bars.get(id)?.remove();
    this.bars.delete(id);
  }

  // ───────────── Fichas ─────────────

  private makeUnitEl(u: UnitState): HTMLElement {
    const breath = h('div', { class: 'breath', html: puppetSVG(u.def) });
    breath.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
    const el = h(
      'div',
      { class: `piece unit p${u.owner}`, 'data-uid': u.id, 'data-owner': u.owner },
      h('div', { class: 'ped', html: pedestalSVG(u.owner) }),
      h('div', { class: 'body' }, h('div', { class: 'dir' }, breath)),
      h('div', { class: 'gear' }),
      h('div', { class: 'status' }),
      h('div', { class: 'fn' }),
      h('div', { class: 'dz', html: IC.sand }),
    );
    const bar = h('div', { class: `hp p${u.owner}` }, h('i'), h('b'));
    this.bars.set(u.id, bar);
    this.barsEl.append(bar);
    this.decorate(el, u);
    this.face(el, u.owner);
    return el;
  }

  /** La vida es una barra: las cifras quedan para la vista previa y la hoja de detalles. */
  private setHp(id: number, hp: number, maxHp = 1, el = this.unitEls.get(id)): void {
    const bar = this.bars.get(id)!;
    const fill = bar.querySelector('i')!;
    const f = Math.max(0, Math.min(1, hp / maxHp));
    fill.style.transform = `scaleY(${f.toFixed(3)})`;
    fill.className = f > 0.6 ? '' : f > 0.3 ? 'mid' : 'low';
    bar.classList.toggle('out', f === 0);
    // Y el castigo se le nota en el cuerpo.
    const w = wound(f);
    for (const k of ['w0', 'w1', 'w2']) el?.classList.toggle(k, w === k);
  }

  /** El equipo que lleva: caben tantos medallones como diga la losa (y dejen los estados); si faltan, el último dice cuántos. */
  private renderGear(el: HTMLElement, u: UnitState): void {
    const size = { l: 3, m: 2, s: 1 }[this.root.dataset.cells!]!;
    const status = el.querySelector('.status')!.childElementCount;
    const cap = Math.min(size, u.ko ? 2 : Math.max(1, 3 - status));
    const rest = u.items.length > cap ? u.items.length - cap + 1 : 0;
    const gear = el.querySelector<HTMLElement>('.gear')!;
    const k = `${rest}:${u.items}`;
    if (gear.dataset.k === k) return;
    gear.dataset.k = k;
    clear(gear);
    for (const it of u.items.slice(rest)) gear.append(h('i', { html: itemSVG(it) }));
    if (rest) gear.append(h('i', { class: 'more' }, `+${rest}`));
  }

  private decorate(el: HTMLElement, u: UnitState): void {
    this.setHp(u.id, u.hp, u.maxHp, el);
    el.classList.toggle('ko', u.ko);
    el.classList.toggle('st-ko', u.ko);
    const st = el.querySelector<HTMLElement>('.status')!;
    const flags = [u.poison > 0 && 'poison', u.weak && 'weak', u.shell && 'shell', u.scroll > 0 && 'scroll'].filter(Boolean) as (keyof typeof STATUS_ICONS)[];
    const sk = flags.join(',');
    if (st.dataset.k !== sk) {
      st.dataset.k = sk;
      clear(st);
      for (const f of flags) st.append(h('i', { html: STATUS_ICONS[f] }));
    }
    this.renderGear(el, u);
    // La figura tapa el emblema de su casilla: su función se repite en pequeño a sus pies.
    const { kind } = cellAt(this.s.mapId, u.x, u.y);
    const fn = el.querySelector<HTMLElement>('.fn')!;
    const mark = kind === 'plain' || kind === 'deploy' ? '' : kind;
    if ((fn.dataset.k ?? '') !== mark) {
      fn.dataset.k = mark;
      fn.className = `fn t-${mark}`;
      fn.innerHTML = tileIcon(mark || 'plain', null);
    }
    const exp = u.ko && u.owner === this.s.current && u.koTurn < this.s.turn;
    el.classList.toggle('exp', exp);
  }

  /** El cristal enseña su vida sin cifras: brillo y grietas en tres fases, y roto. */
  private setCrystalArt(el: HTMLElement, owner: PlayerId, frac: number): void {
    const ph = crystalPhase(frac);
    if (el.dataset.b === String(ph)) return;
    el.dataset.b = String(ph);
    el.querySelector('.body')!.innerHTML = crystalSVG(owner as 0 | 1, frac);
    el.classList.toggle('dead', ph === 0);
  }

  private syncPieces(): void {
    const seen = new Set<number>();
    for (const u of this.s.units) {
      seen.add(u.id);
      let el = this.unitEls.get(u.id);
      if (!el) {
        el = this.makeUnitEl(u);
        this.unitEls.set(u.id, el);
        this.piecesEl.append(el);
      } else this.decorate(el, u);
      this.setPos(el, u.x, u.y);
      for (const part of el.querySelectorAll('.body, .ped')) part.getAnimations().forEach((a) => a.cancel());
      el.classList.remove('st-attack', 'st-hurt');
      this.face(el, u.owner);
    }
    for (const id of this.unitEls.keys()) if (!seen.has(id)) this.removeUnitEl(id);
    for (const c of this.s.crystals) {
      let el = this.crystalEls.get(c.id);
      if (!el) {
        el = h('div', { class: `piece crystal p${c.owner}` }, h('div', { class: 'body' }));
        this.crystalEls.set(c.id, el);
        this.piecesEl.append(el);
      }
      this.setPos(el, c.x, c.y);
      this.setCrystalArt(el, c.owner, c.hp / c.maxHp);
    }
  }

  private syncAll(): void {
    this.syncPieces();
    this.computeTargets();
    this.renderHud();
    this.renderHighlights();
    this.renderInfo();
    this.renderBar();
    this.renderHand();
    this.restoreFocus();
    this.refreshGuide();
    this.feel();
  }

  /** Mi cristal en peligro, para avisar una sola vez al entrar en él; nulo hasta la primera mirada. */
  private threat: boolean | null = null;

  private feel(): void {
    if (this.s.winner !== null) return;
    const m = moodOf(this.s, this.handOwner());
    audio.feel(m);
    if (m.threat && this.threat === false && this.save0.mode === 'ai') audio.play('danger');
    this.threat = !!m.threat;
  }

  // ───────────── Estado de interacción ─────────────

  private humanTurn(): boolean {
    return this.s.winner === null && !this.save0.ai[this.s.current];
  }

  private isInteractive(): boolean {
    return !this.busy && !this.disposed && this.humanTurn() && (this.save0.mode !== 'local' || this.revealed);
  }

  /** Jugador cuya mano se muestra. */
  private handOwner(): PlayerId {
    if (this.save0.mode === 'local') return this.s.current;
    return this.save0.ai[0] ? 1 : 0;
  }

  private computeTargets(): void {
    this.targets.clear();
    this.noSight = [];
    if (!this.isInteractive() || this.s.ap <= 0) return;
    const s = this.s;
    const p = s.current;
    if (this.sel.kind === 'unit') {
      const u = unitById(s, this.sel.id);
      if (!u || u.owner !== p || u.ko) return;
      for (const m of moveOptions(s, u)) {
        const v = unitAt(s, m.x, m.y);
        this.targets.set(key(m.x, m.y), { kind: 'move', action: { type: 'move', unit: u.id, x: m.x, y: m.y }, stomp: !!v });
      }
      for (const t of attackOptions(s, u)) this.targets.set(key(t.x, t.y), { kind: 'attack', action: { type: 'attack', unit: u.id, x: t.x, y: t.y } });
      const [min, max] = attackRange(u);
      const inRange = (x: number, y: number) => {
        const r = dist(u, { x, y });
        return r >= min && r <= max && !this.targets.has(key(x, y));
      };
      for (const v of s.units) if (v.owner !== p && !v.ko && inRange(v.x, v.y)) this.noSight.push({ x: v.x, y: v.y });
      for (const c of s.crystals) if (c.owner !== p && c.hp > 0 && inRange(c.x, c.y)) this.noSight.push({ x: c.x, y: c.y });
      for (const t of healOptions(s, u)) this.targets.set(key(t.x, t.y), { kind: 'heal', action: { type: 'heal', unit: u.id, x: t.x, y: t.y } });
    } else if (this.sel.kind === 'hand') {
      const tile = s.players[p].hand[this.sel.index];
      if (!tile) return;
      if (isUnitTile(tile)) {
        for (const t of deployOptions(s, p)) this.targets.set(key(t.x, t.y), { kind: 'deploy', action: { type: 'deploy', hand: this.sel.index, x: t.x, y: t.y } });
      } else {
        for (const t of itemOptions(s, p, tile)) this.targets.set(key(t.x, t.y), { kind: 'item', action: { type: 'item', hand: this.sel.index, x: t.x, y: t.y } });
      }
    }
  }

  private select(sel: Sel): void {
    this.sel = sel;
    this.pending = null;
    this.hover = null;
    this.infoExpanded = false;
    this.computeTargets();
    this.renderHighlights();
    this.renderInfo();
    this.renderHand();
    this.refreshGuide();
  }

  private onCell(x: number, y: number, doubt = false): void {
    if (this.busy || this.overlayEl) return;
    const k = key(x, y);
    const t = this.isInteractive() ? this.targets.get(k) : undefined;
    if (t) {
      if (t.kind === 'move' || t.kind === 'deploy') {
        void this.commit(t.action);
        return;
      }
      if (this.pending && this.pending.key === k) {
        // Más corto que en los botones: aquí el segundo toque es la forma normal de confirmar.
        if (tooSoon(this.armedAt, 250)) return;
        void this.commit(this.pending.target.action);
        return;
      }
      if (this.lastPointer === 'mouse' && !doubt) {
        void this.commit(t.action);
        return;
      }
      const preview = previewAction(this.s, t.action);
      if (!preview) return;
      this.pending = { key: k, target: t, preview };
      this.armedAt = performance.now();
      audio.play('select');
      this.renderHighlights();
      this.renderInfo();
      this.refreshGuide();
      return;
    }
    const u = unitAt(this.s, x, y);
    if (u) {
      if (this.sel.kind === 'unit' && this.sel.id === u.id) {
        audio.play('click');
        this.select({ kind: 'none' });
      } else {
        const blocked = this.noSight.some((n) => n.x === x && n.y === y);
        audio.play(blocked ? 'deny' : u.owner === this.s.current && this.isInteractive() && !u.ko ? 'select' : 'click');
        this.select({ kind: 'unit', id: u.id });
      }
      return;
    }
    const c = crystalAt(this.s, x, y);
    const cell = cellAt(this.s.mapId, x, y);
    if (c || cell.kind !== 'plain') {
      audio.play('click');
      if (this.sel.kind === 'cell' && this.sel.x === x && this.sel.y === y) this.select({ kind: 'none' });
      else this.select({ kind: 'cell', x, y });
      return;
    }
    if (this.sel.kind !== 'none') audio.play('click');
    this.select({ kind: 'none' });
  }

  private onHover(x: number, y: number): void {
    if (this.pending || this.busy) return;
    const k = key(x, y);
    const t = this.targets.get(k);
    const want = t && (t.kind === 'attack' || t.kind === 'heal' || t.kind === 'item') ? k : null;
    if ((this.hover?.key ?? null) === want) return;
    if (want && t) {
      const preview = previewAction(this.s, t.action);
      this.hover = preview ? { key: k, target: t, preview } : null;
    } else this.hover = null;
    this.renderHighlights();
    this.renderInfo();
  }

  private onHand(i: number): void {
    if (this.busy || this.overlayEl) return;
    const hand = this.s.players[this.handOwner()].hand;
    if (!hand[i]) return;
    if (this.sel.kind === 'hand' && this.sel.index === i) {
      audio.play('click');
      this.select({ kind: 'none' });
      return;
    }
    audio.play('select');
    this.select({ kind: 'hand', index: i });
  }

  private onKey = (e: KeyboardEvent): void => {
    if (this.overlayEl) {
      if (e.key === 'Escape' && this.overlayEl.dataset.kind === 'pause') {
        e.preventDefault();
        this.closeOverlay();
      }
      return;
    }
    // Intro sobre un botón con el foco (Cancelar, Terminar turno, una ficha…) es un clic en ese botón: no confirma.
    const onControl = e.target instanceof Element && e.target.closest('button, a, input, select, textarea') !== null;
    // Escape suelta lo que haya elegido; sin nada elegido, abre la pausa (y otra vez la cierra).
    if (e.key === 'Escape') {
      if (this.sel.kind === 'none' && !this.pending) this.showPause();
      else {
        audio.play('click');
        this.select({ kind: 'none' });
      }
    } else if (e.key === 'Enter' && this.pending && !onControl) void this.commit(this.pending.target.action);
    else if ((e.key === 'z' || e.key === 'Z') && !e.altKey) this.undo();
  };

  // ───────────── Acciones ─────────────

  private async commit(a: Action): Promise<void> {
    if (!this.isInteractive()) return;
    if (!isLegal(this.s, a)) {
      audio.play('deny');
      return;
    }
    const before = this.s;
    const res = applyAction(before, a);
    this.addLog(before, a, res.events);
    if (a.type !== 'end') this.undoStack.push(before);
    else this.undoStack = [];
    this.s = res.state;
    // Si era la jugada sugerida, el resto del plan sigue valiendo; si no, se pedirá otro.
    if (this.hintPlan && this.hintFor === before && JSON.stringify(this.hintPlan[0]) === JSON.stringify(a)) {
      this.hintPlan.shift();
      this.hintFor = this.s;
    } else this.hintPlan = null;
    this.hintOn = false;
    if (a.type === 'end') {
      this.quiet[before.current] = quietTurns(this.quiet[before.current], this.hinted, this.app.settings.hints && !this.guided);
      this.hinted = false;
    }
    this.clearNext();
    const keepUnit = (a.type === 'move' || a.type === 'attack' || a.type === 'heal') && this.sel.kind === 'unit' ? this.sel.id : null;
    this.sel = { kind: 'none' };
    this.pending = null;
    this.hover = null;
    this.targets.clear();
    this.noSight = [];
    this.endConfirm = false;
    if (a.type === 'end' && this.save0.mode === 'local') this.revealed = false;
    this.persist();
    this.busy = true;
    this.renderHighlights();
    this.renderInfo();
    this.renderBar(before.ap);
    this.renderHand();
    const ep = this.epoch;
    await this.fx.play(res.events);
    if (this.disposed || ep !== this.epoch) return;
    this.busy = false;
    if (keepUnit !== null) {
      const u = unitById(this.s, keepUnit);
      if (u && !u.ko && u.owner === this.s.current && this.s.ap > 0) this.sel = { kind: 'unit', id: keepUnit };
    }
    if (this.s.ap === 0 && before.ap > 0 && a.type !== 'end' && this.s.winner === null) audio.play('spent');
    this.syncAll();
    if (a.type === 'end' || this.s.winner !== null) void this.startTurn();
  }

  private undo(): void {
    if (!this.isInteractive() || this.undoStack.length === 0) return;
    this.s = this.undoStack.pop()!;
    if (this.log.length && this.log[0].turn === this.s.turn && !this.log[0].sys) this.log.shift();
    this.sel = { kind: 'none' };
    this.pending = null;
    this.hover = null;
    audio.play('undo');
    this.persist();
    this.syncAll();
  }

  private onEnd(): void {
    if (!this.isInteractive()) return;
    if (this.s.ap > 0 && !this.endConfirm) {
      this.endConfirm = true;
      this.armedAt = performance.now();
      audio.play('sure');
      this.renderBar();
      clearTimeout(this.endTimer);
      this.endTimer = window.setTimeout(() => {
        this.endConfirm = false;
        this.renderBar();
      }, 2600);
      return;
    }
    // Un doble toque accidental no debe confirmar: la confirmación exige un segundo toque deliberado.
    if (this.endConfirm && tooSoon(this.armedAt)) return;
    clearTimeout(this.endTimer);
    void this.commit({ type: 'end' });
  }

  private persist(): void {
    if (this.s.winner !== null) {
      clearGame();
      return;
    }
    const g: SavedGame = { ...this.save0, state: this.s, undo: this.undoStack, revealed: this.revealed, savedAt: Date.now() };
    this.save0 = g;
    saveGame(g);
  }

  // ───────────── Turnos ─────────────

  private async startTurn(initial = false): Promise<void> {
    if (this.disposed) return;
    const ep = this.epoch;
    if (this.s.winner !== null) {
      await sleep(this.speed * 500);
      if (this.disposed || ep !== this.epoch) return;
      this.showResult();
      return;
    }
    const v = this.computeViewer();
    if (v !== this.viewer) {
      this.viewer = v;
      this.layout(true);
    }
    const p = this.s.current;
    if (this.save0.ai[p]) {
      if (!initial) {
        audio.play('rival');
        await this.banner('Turno del rival', p);
      }
      // Si durante el rótulo se rindió o se salió de la partida, la IA ya no juega.
      if (this.disposed || ep !== this.epoch || this.s.winner !== null) return;
      await this.runAi();
      return;
    }
    if (this.save0.mode === 'local' && !this.revealed) {
      this.showCurtain();
      return;
    }
    this.syncAll();
    if (!initial) {
      audio.play('turn');
      await this.banner(this.save0.mode === 'local' ? `Turno ${TEAM_NAMES[p].toLowerCase()}` : 'Tu turno', p);
    }
  }

  /** Cambio de turno sin palabras: entra la capitana del equipo con sus acciones. El texto es para el lector de pantalla. */
  private async banner(text: string, p: PlayerId): Promise<void> {
    const f = factionDef(this.s.players[p].faction);
    const gems = h('span', { class: 'bn-gems', html: IC.gem.repeat(Math.max(0, this.s.ap)) });
    const b = h('div', { class: `banner p${p}`, role: 'status', 'aria-label': text }, h('div', { class: 'bn' }, tk(portraitSVG(leaderOf(f.id), p), 'bn-por'), gems));
    this.root.append(b);
    const inner = b.firstElementChild as HTMLElement;
    const frames: Keyframe[] = reducedMotion()
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [
          { transform: 'translateX(-30%)', opacity: 0, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          { transform: 'translateX(0)', opacity: 1, offset: 0.22 },
          { transform: 'translateX(0)', opacity: 1, offset: 0.82, easing: 'cubic-bezier(0.6, 0, 1, 0.8)' },
          { transform: 'translateX(20%)', opacity: 0 },
        ];
    const anim = inner.animate(frames, { duration: 1000 * this.speed });
    await anim.finished.catch(() => undefined);
    b.remove();
  }

  /** Turno de la IA. Si algo falla (p. ej. no se pudo cargar la IA), lo dice y ofrece salidas en vez de quedarse colgada. */
  private async runAi(): Promise<void> {
    const ep = this.epoch;
    try {
      await this.runAiTurn();
    } catch (e) {
      console.error(e);
      this.thinkEl?.remove();
      this.thinkEl = null;
      this.aiThinking = false;
      if (!this.disposed && ep === this.epoch && this.s.winner === null) this.showAiError();
    }
  }

  private showAiError(): void {
    this.openOverlay(
      h(
        'div',
        { class: 'modal' },
        h('h2', null, 'El rival no responde'),
        h('p', null, 'Tu partida está guardada.'),
        h('button', { class: 'btn primary', 'data-act': 'ai-retry', onclick: () => { this.closeOverlay(); void this.runAi(); } }, tk(IC.turn, 'ic'), h('span', null, 'Reintentar')),
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn second', 'data-act': 'reload', onclick: () => location.reload() }, 'Recargar'),
          h('button', { class: 'btn second', onclick: () => this.app.goMenu() }, tk(IC.home, 'ic'), h('span', null, 'Salir')),
        ),
      ),
      'ai-error',
    );
  }

  private async runAiTurn(): Promise<void> {
    const ep = this.epoch;
    const live = () => !this.disposed && ep === this.epoch;
    this.busy = true;
    this.aiThinking = true;
    this.select({ kind: 'none' });
    this.renderBar();
    this.renderInfo();
    const think = h('div', { class: 'thinking', role: 'status', 'aria-label': 'El rival está pensando' }, h('i'), h('i'), h('i'));
    this.thinkEl = think;
    this.root.append(think);
    const t0 = performance.now();
    const seed = rivalSeed(this.s);
    const plan = await this.ai.plan(this.s, this.save0.difficulty, seed);
    const elapsed = performance.now() - t0;
    if (live() && elapsed < 450 * this.speed) await sleep(450 * this.speed - elapsed);
    think.remove();
    if (!live()) return;
    this.thinkEl = null;
    this.aiThinking = false;
    for (const a of plan) {
      // Con la pausa abierta, la IA espera.
      while (live() && this.overlayEl?.dataset.kind === 'pause') await sleep(120);
      if (!live()) return;
      if (this.s.winner !== null || !this.save0.ai[this.s.current]) break;
      const act: Action = isLegal(this.s, a) ? a : { type: 'end' };
      await this.showAiIntent(act);
      if (!live()) return;
      const res = applyAction(this.s, act);
      this.addLog(this.s, act, res.events);
      this.s = res.state;
      this.persist();
      this.renderBar(this.s.ap + (act.type === 'end' ? 0 : 1));
      this.renderHand();
      this.clearMarks();
      this.labelCells();
      await this.fx.play(res.events);
      if (!live()) return;
      this.syncAll();
      if (act.type === 'end') break;
      await sleep(260 * this.speed);
    }
    if (!live()) return;
    if (this.s.winner === null && this.save0.ai[this.s.current]) {
      const res = applyAction(this.s, { type: 'end' });
      this.s = res.state;
      this.persist();
      await this.fx.play(res.events);
      if (!live()) return;
    }
    this.busy = false;
    this.syncAll();
    void this.startTurn();
  }

  /** Muestra brevemente qué va a hacer la IA (origen y destino). */
  private async showAiIntent(a: Action): Promise<void> {
    if (a.type === 'end' || a.type === 'discard') return;
    audio.play('intent');
    clear(this.hlEl);
    this.boardEl.classList.add('intent');
    const add = (x: number, y: number, cls: string) => this.addHl(x, y, cls);
    if (a.type === 'move' || a.type === 'attack' || a.type === 'heal') {
      const u = unitById(this.s, a.unit);
      if (u) add(u.x, u.y, 'selected');
      add(a.x, a.y, a.type === 'move' ? 'move' : a.type);
    } else {
      add(a.x, a.y, a.type === 'deploy' ? 'deploy' : 'item');
      if (a.type === 'item' && itemDef(this.s.players[this.s.current].hand[a.hand]).kind === 'aoe') for (const p of area3(a.x, a.y)) add(p.x, p.y, 'area');
    }
    if (a.type !== 'move' && a.type !== 'deploy') {
      const pv = previewAction(this.s, a);
      if (pv) this.drawMarks(pv);
    }
    await sleep(520 * this.speed);
    this.boardEl.classList.remove('intent');
    clear(this.hlEl);
    clear(this.tagsEl);
  }

  // ───────────── Render: tablero ─────────────

  private clearMarks(): void {
    clear(this.marksEl);
    for (const g of this.barsEl.querySelectorAll('b.on')) g.classList.remove('on');
  }

  /** Vista previa: la cifra exacta sobre el objetivo y, en su barra, el trozo de vida que perdería. */
  private drawMarks(pv: Preview): void {
    this.clearMarks();
    const agg = new Map<string, { x: number; y: number; dmg: number; heal: number; ko: boolean; crystal: boolean }>();
    for (const hit of pv.hits) {
      // La cifra va donde está ahora cada uno: tras un trueque o un empujón, el golpe ya cuenta desde otra losa.
      const k = `${hit.target.kind}${hit.target.id}`;
      const { x, y } = (hit.target.kind === 'unit' && unitById(this.s, hit.target.id)) || hit;
      const a = agg.get(k) ?? { x, y, dmg: 0, heal: 0, ko: false, crystal: hit.target.kind === 'crystal' };
      if (hit.heal) a.heal += hit.amount;
      else a.dmg += hit.amount;
      if (hit.ko) a.ko = true;
      agg.set(k, a);
    }
    for (const a of agg.values()) {
      const c = this.center(a.x, a.y);
      const m = h('div', { class: 'mark' });
      m.style.left = `${c.x - this.cell / 2}px`;
      m.style.top = `${c.y - this.cell / 2}px`;
      m.style.width = m.style.height = `${this.cell}px`;
      if (a.dmg > 0) m.append(h('div', { class: `num${a.ko ? ' ko' : ''}` }, `−${a.dmg}`, a.ko ? h('span', { class: 'kx', html: IC.skull }) : null));
      if (a.heal > 0) m.append(h('div', { class: 'num heal' }, `+${a.heal}`));
      this.marksEl.append(m);
      const u = a.crystal ? undefined : unitAt(this.s, a.x, a.y);
      const ghost = u && a.dmg > 0 ? this.bars.get(u.id)?.querySelector('b') : null;
      if (u && ghost) {
        const lost = Math.min(u.hp, a.dmg);
        ghost.style.transform = `translateY(${((lost - u.hp) / u.maxHp * 100).toFixed(1)}%) scaleY(${(lost / u.maxHp).toFixed(3)})`;
        ghost.classList.add('on');
      }
    }
  }

  private addHl(x: number, y: number, cls: string): void {
    const kind = cls.split(' ')[0];
    const el = h('div', { class: `hlc ${cls}`, html: HL_ICON[kind] ?? '' });
    el.style.transform = this.tl(x, y);
    this.hlEl.append(el);
    // Atacar, curar, usar un objeto o no tener visión recae sobre una ficha: la insignia va por encima para que no la tape.
    if (['attack', 'heal', 'item', 'nolos'].includes(kind)) {
      const tag = h('div', { class: `htag ${kind}`, html: HL_ICON[kind] });
      tag.style.transform = this.stand(x, y);
      this.tagsEl.append(tag);
    }
  }

  private renderHighlights(): void {
    clear(this.hlEl);
    clear(this.tagsEl);
    this.clearMarks();
    const add = (x: number, y: number, cls: string) => this.addHl(x, y, cls);
    // La figura elegida se pone «lista».
    for (const el of this.unitEls.values()) el.classList.remove('st-ready');
    if (this.sel.kind === 'unit') {
      const u = unitById(this.s, this.sel.id);
      if (u && !u.ko && u.owner === this.s.current && this.isInteractive()) this.unitEls.get(u.id)?.classList.add('st-ready');
    }
    // Amenaza de una unidad enemiga inspeccionada.
    if (this.sel.kind === 'unit' && this.app.settings.showThreat) {
      const u = unitById(this.s, this.sel.id);
      if (u && !u.ko && (u.owner !== this.s.current || !this.isInteractive())) {
        for (const k of this.threatCells(u)) {
          const [x, y] = k.split(',').map(Number);
          add(x, y, 'threat');
        }
      }
    }
    if (this.sel.kind === 'unit') {
      const u = unitById(this.s, this.sel.id);
      if (u) add(u.x, u.y, 'selected');
    } else if (this.sel.kind === 'cell') add(this.sel.x, this.sel.y, 'selected');
    for (const [k, t] of this.targets) {
      const [x, y] = k.split(',').map(Number);
      // Sobre una casilla especial las huellas se apartan a la esquina: su dibujo se sigue viendo.
      add(x, y, `${t.kind}${t.stomp ? ' stomp' : t.kind === 'move' && cellAt(this.s.mapId, x, y).kind !== 'plain' ? ' aside' : ''}`);
    }
    for (const c of this.noSight) add(c.x, c.y, 'nolos');
    this.labelCells();
    const pv = this.pending ?? this.hover;
    if (pv) {
      const [x, y] = pv.key.split(',').map(Number);
      if (pv.target.action.type === 'item') {
        const tile = this.s.players[this.s.current].hand[pv.target.action.hand];
        if (tile && itemDef(tile).kind === 'aoe') for (const p of area3(x, y)) add(p.x, p.y, 'area');
      }
      // El contenedor se coloca con translate y el anillo interior se anima (una animación de transform
      // sobre el mismo elemento anularía la posición).
      const ring = h('div', { class: 'tring' }, h('div', { class: 'target-ring' }));
      ring.style.transform = this.tl(x, y);
      this.hlEl.append(ring);
      this.drawMarks(pv.preview);
    }
  }

  private threatCells(u: UnitState): Set<string> {
    const d = unitDef(u.def);
    const out = new Set<string>();
    const from = [{ x: u.x, y: u.y }, ...moveOptions(this.s, u).map((m) => ({ x: m.x, y: m.y }))];
    const max = d.attack.quake ? 1 : d.range;
    const min = d.attack.quake ? 1 : d.minRange ?? 1;
    for (const f of from) {
      for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) {
          const dd = dist(f, { x, y });
          if (dd >= min && dd <= max) out.add(key(x, y));
        }
      }
    }
    return out;
  }

  // ───────────── Render: HUD ─────────────

  private playerLabel(p: PlayerId): { short: string; long: string } {
    if (this.save0.mode === 'local') return { short: TEAM_NAMES[p], long: `Jugador ${TEAM_NAMES[p].toLowerCase()}` };
    if (this.save0.ai[p]) return { short: 'Rival', long: `Rival (${DIFFICULTIES.find((d) => d.id === this.save0.difficulty)!.name})` };
    return { short: 'Tú', long: 'Tú' };
  }

  /** Marcador sin cifras: la capitana de cada equipo y sus dos cristales. Los datos exactos, para el lector de pantalla. */
  private renderHud(): void {
    clear(this.hudEl);
    const menuBtn = h('button', { class: 'btn icon menu-btn', 'aria-label': 'Pausa', 'data-act': 'menu', html: IC.pause, onclick: () => this.showPause() });
    const side = (p: PlayerId) => {
      const f = factionDef(this.s.players[p].faction);
      const crystals = this.s.crystals.filter((c) => c.owner === p);
      const active = this.s.current === p && this.s.winner === null;
      const crys = h('span', { class: 'crys', 'aria-hidden': 'true' });
      for (const c of crystals) crys.append(h('i', { class: `ph${crystalPhase(c.hp / c.maxHp)}`, html: crystalSVG(p, c.hp / c.maxHp) }));
      return h(
        'div',
        { class: `side p${p}${active ? ' active' : ''}`, 'data-player': p },
        tk(portraitSVG(leaderOf(f.id), p), 'tk face'),
        crys,
        h('span', { class: 'sr' }, `${this.playerLabel(p).long}, ${f.name}. Cristales: ${crystals.map((c) => (c.hp > 0 ? `${c.hp} de vida` : 'roto')).join(' y ')}. ${unitsRemaining(this.s, p)} unidades.${active ? ' Es su turno.' : ''}`),
      );
    };
    const mid = h('div', { class: 'hud-mid' });
    if (this.s.turn >= EROSION_TURN - 10) {
      const left = EROSION_TURN - this.s.turn;
      mid.append(
        h('span', { class: 'erosion', role: 'img', 'aria-label': left > 0 ? `La erosión empieza en ${left} turnos` : `Erosión: los cristales pierden ${erosionAt(this.s.turn + 1)} de vida por turno`, html: IC.spark }, left > 0 ? h('b', null, String(left)) : null),
      );
    }
    const me = this.viewer;
    this.hudEl.append(menuBtn, side(me), mid, side(other(me)));
  }

  /** Acciones como cinco gemas. «Terminar» solo es el botón principal cuando ya no queda ninguna. */
  private renderBar(prevAp?: number): void {
    this.queueGuide();
    clear(this.barEl);
    const n = Math.max(0, this.s.ap);
    const ap = h('div', { class: 'ap', role: 'img', 'aria-label': `Acciones: ${n} de 5` });
    for (let i = 0; i < 5; i++) {
      const on = i < this.s.ap;
      const gone = prevAp !== undefined && !on && i < prevAp;
      ap.append(h('i', { class: `${on ? 'on' : ''}${gone ? ' gone' : ''}`, html: IC.gem }));
    }
    const can = this.isInteractive();
    const undo = h('button', { class: 'btn icon undo', 'data-act': 'undo', 'aria-label': 'Deshacer', disabled: !can || this.undoStack.length === 0, html: IC.undo, onclick: () => this.undo() });
    const done = can && this.s.ap === 0;
    const end = h(
      'button',
      {
        class: `btn end ${done ? 'primary pulse' : 'second'}${this.endConfirm ? ' confirming' : ''}`,
        'data-act': 'end',
        'aria-label': this.endConfirm ? `¿Seguro? Quedan ${this.s.ap} acciones. Toca otra vez para terminar el turno.` : 'Terminar el turno',
        disabled: !can,
        onclick: () => this.onEnd(),
      },
      tk(this.endConfirm ? IC.check : IC.end, 'ic'),
      h('span', null, this.endConfirm ? '¿Seguro?' : 'Terminar'),
    );
    this.barEl.append(ap, h('div', { class: 'spacer' }), undo, end);
    this.restoreFocus();
  }

  /** La mano son seis fichas con dibujo: el nombre lo lee el lector de pantalla y aparece al elegirla. */
  private renderHand(): void {
    this.queueGuide();
    clear(this.handEl);
    const p = this.handOwner();
    const hidden = this.save0.mode === 'local' && !this.revealed;
    const hand = this.s.players[p].hand;
    const canPlay = this.isInteractive() && this.s.ap > 0 && this.s.current === p;
    for (let i = 0; i < 6; i++) {
      const tile = hand[i];
      if (!tile) {
        this.handEl.append(h('div', { class: 'htile empty' }));
        continue;
      }
      if (hidden) {
        this.handEl.append(h('div', { class: 'htile hidden-tile' }));
        continue;
      }
      const unit = isUnitTile(tile);
      const name = unit ? unitDef(tile).name : itemDef(tile).name;
      const sel = this.sel.kind === 'hand' && this.sel.index === i;
      const playable = canPlay && (unit ? deployOptions(this.s, p).length > 0 : itemOptions(this.s, p, tile).length > 0);
      this.handEl.append(
        h(
          'button',
          {
            class: `htile ${unit ? 'unit' : 'item'} p${p}${sel ? ' sel' : ''}${canPlay && !playable ? ' noplay' : ''}`,
            'data-hand': i,
            title: name,
            'aria-label': name,
            'aria-pressed': String(sel),
            onclick: () => this.onHand(i),
          },
          tk(tileSVG(tile, p), 'ic'),
        ),
      );
    }
    const bag = this.s.players[p].bag.length;
    this.handEl.append(h('div', { class: 'bag', role: 'img', 'aria-label': `${bag} fichas en la bolsa` }, tk(IC.bag, 'ic'), h('b', { 'aria-hidden': 'true' }, String(bag))));
    this.restoreFocus();
  }

  // ───────────── Registro de jugadas ─────────────

  /** Registro de jugadas, la más reciente primero. No se guarda: `App` lo conserva mientras se leen las reglas. */
  log: { turn: number; p: PlayerId; html: string; sys?: boolean }[] = [];

  private who(p: PlayerId): string {
    return `<b class="p${p}">${this.playerLabel(p).short}</b>`;
  }

  private addLog(before: GameState, a: Action, events: GameEvent[]): void {
    const p = before.current;
    const name = (id: number) => {
      const u = unitById(before, id);
      return u ? unitDef(u.def).name : '';
    };
    const dmg = events.reduce((t, e) => t + (e.t === 'damage' && e.kind !== 'poison' ? e.amount : 0), 0);
    const heal = events.reduce((t, e) => t + (e.t === 'heal' ? e.amount : 0), 0);
    const kos = events.filter((e) => e.t === 'ko').length;
    const breaks = events.filter((e) => e.t === 'crystalBreak').length;
    const fx = [dmg ? `<span class="d">−${dmg}</span>` : '', heal ? `<span class="hh">+${heal}</span>` : '', kos ? `<span class="k">${kos > 1 ? `${kos} KO` : 'KO'}</span>` : '', breaks ? '<span class="k">cristal roto</span>' : ''].filter(Boolean).join(' ');
    const at = (x: number, y: number) => {
      const u = unitAt(before, x, y);
      const c = crystalAt(before, x, y);
      return u ? unitDef(u.def).name : c ? `cristal ${TEAM_NAMES[c.owner]}` : 'casilla';
    };
    let txt = '';
    switch (a.type) {
      case 'deploy': {
        const rm = events.find((e) => e.t === 'remove');
        txt = `despliega ${unitDef(before.players[p].hand[a.hand]).name}${rm && rm.t === 'remove' ? ` y pisotea a ${name(rm.unit)}` : ''}`;
        break;
      }
      case 'move': {
        const st = events.find((e) => e.t === 'stomp');
        txt = `mueve ${name(a.unit)}${st && st.t === 'stomp' ? ` y pisotea a ${name(st.victim)}` : ''}`;
        break;
      }
      case 'attack':
        txt = events.some((e) => e.t === 'remove' && e.reason === 'smash')
          ? `${name(a.unit)} destroza el cuerpo de ${at(a.x, a.y)}`
          : `${name(a.unit)} → ${at(a.x, a.y)}`;
        break;
      case 'heal':
        txt = events.some((e) => e.t === 'revive') ? `${name(a.unit)} revive a ${at(a.x, a.y)}` : `${name(a.unit)} cura a ${at(a.x, a.y)}`;
        break;
      case 'item':
        txt = `usa ${itemDef(before.players[p].hand[a.hand]).name}${itemDef(before.players[p].hand[a.hand]).kind === 'equip' ? ` en ${at(a.x, a.y)}` : ''}`;
        break;
      case 'discard':
        txt = 'devuelve una ficha a la bolsa';
        break;
      case 'end': {
        const ero = events.find((e) => e.t === 'erosion');
        const next = events.find((e) => e.t === 'turn');
        if (ero && ero.t === 'erosion' && next && next.t === 'turn') {
          const lost = events.reduce((s, e) => s + (e.t === 'damage' && e.kind === 'true' && e.target.kind === 'crystal' ? e.amount : 0), 0);
          this.log.unshift({ turn: next.turn, p: next.player, html: `Erosión: cristales de ${this.who(ero.player)} <span class="d">−${lost || ero.amount}</span>`, sys: true });
        }
        break;
      }
    }
    if (txt) this.log.unshift({ turn: before.turn, p, html: `${txt.charAt(0).toUpperCase()}${txt.slice(1)}${fx ? ` ${fx}` : ''}` });
    if (this.log.length > 80) this.log.length = 80;
  }

  private logBlock(): HTMLElement {
    const box = h('div', { class: 'log' }, h('div', null, 'Registro'));
    if (!this.log.length) box.append(h('div', { class: 'sep' }, 'Aún no hay jugadas.'));
    // Agrupado por turno: el turno más reciente arriba y, dentro de cada turno, en orden cronológico.
    for (let i = 0; i < this.log.length; ) {
      const { turn } = this.log[i];
      let j = i;
      while (j < this.log.length && this.log[j].turn === turn) j++;
      const group = this.log.slice(i, j).reverse();
      const actor = group.find((l) => !l.sys)?.p ?? group[0].p;
      box.append(h('div', { class: 'sep', html: `Turno ${turn}, ${this.who(actor)}` }), ...group.map((l) => h('div', { html: l.html })));
      i = j;
    }
    return box;
  }

  // ───────────── Render: info ─────────────

  private renderInfo(): void {
    this.queueGuide();
    clear(this.infoEl);
    this.infoEl.classList.toggle('expanded', this.infoExpanded);
    this.infoEl.classList.remove('is-idle', 'is-over');
    const s = this.s;
    const pv = this.pending ?? this.hover;
    if (pv) {
      this.infoEl.append(this.confirmBlock(pv, !!this.pending));
      return;
    }
    // Los números completos se abren como una hoja sobre el tablero: el panel no cambia de altura.
    const toggleSheet = () => {
      this.infoExpanded = !this.infoExpanded;
      audio.play(this.infoExpanded ? 'open' : 'close');
      this.infoEl.classList.toggle('expanded', this.infoExpanded);
      for (const b of this.infoEl.querySelectorAll('[aria-controls="isheet"]')) b.setAttribute('aria-expanded', String(this.infoExpanded));
    };
    const moreBtn = () =>
      h('button', { class: 'btn icon small more', 'data-act': 'details', 'aria-label': 'Ver los números', 'aria-controls': 'isheet', 'aria-expanded': String(this.infoExpanded), html: IC.info, onclick: toggleSheet });
    const sheet = (...kids: HTMLElement[]) => h('div', { class: 'imore', id: 'isheet' }, ...kids);
    // En el panel, dibujo y nombre: la frase queda para el lector de pantalla y la explicación, tras la ⓘ.
    const quiet = (head: HTMLElement) => {
      head.querySelector('.t small')?.classList.add('sr');
      return head;
    };
    const who = (id: string) => h('div', { class: 'tags' }, h('span', { class: 'epi' }, CAST[id].epithet), h('span', null, factionDef(unitDef(id).faction).name), h('span', null, ROLE_NAMES[unitDef(id).role]));
    if (this.sel.kind === 'unit') {
      const u = unitById(s, this.sel.id);
      if (u) {
        const d = unitDef(u.def);
        const head = quiet(unitHeader(d, u.owner, CAST[d.id].does));
        // Lo que lleva puesto, bajo el nombre y a un tamaño que se distingue.
        if (u.items.length) {
          const kit = h('span', { class: 'kit', role: 'img', 'aria-label': `Lleva: ${u.items.map((it) => itemDef(it).name).join(', ')}` });
          for (const it of u.items) kit.append(h('i', { html: itemSVG(it) }));
          head.querySelector('.t')!.append(kit);
        }
        head.append(moreBtn());
        this.infoEl.append(head, sheet(who(d.id), unitStatsGrid(d, s, u), abilityBlock(d), unitTags(s, u)));
        return;
      }
    }
    if (this.sel.kind === 'hand') {
      const p = this.handOwner();
      const tile = s.players[p].hand[this.sel.index];
      if (tile) {
        const canAct = this.isInteractive() && s.ap > 0;
        const index = this.sel.index;
        const discard = () =>
          h('button', {
            class: 'btn icon small discard',
            'data-act': 'discard',
            'aria-label': 'Devolver a la bolsa: gasta 1 acción',
            title: 'Devolver a la bolsa (1 acción)',
            html: IC.toBag,
            onclick: () => void this.commit({ type: 'discard', hand: index }),
          });
        if (isUnitTile(tile)) {
          const d = unitDef(tile);
          const head = quiet(unitHeader(d, p, CAST[d.id].does));
          if (canAct) head.append(discard());
          head.append(moreBtn());
          this.infoEl.append(head, sheet(who(d.id), unitStatsGrid(d), abilityBlock(d)));
        } else {
          const it = itemDef(tile);
          const head = quiet(itemHeader(it, itemShort(it)));
          if (canAct) head.append(discard());
          head.append(moreBtn());
          this.infoEl.append(head, sheet(itemBlock(it)));
        }
        return;
      }
    }
    if (this.sel.kind === 'cell') {
      const { x, y } = this.sel;
      const c = crystalAt(s, x, y);
      if (c) {
        this.infoEl.append(quiet(crystalHeader(c.owner as 0 | 1, c.hp, c.maxHp)));
        return;
      }
      const cell = cellAt(s.mapId, x, y);
      if (cell.kind !== 'plain') {
        const head = quiet(tileBlock(cell.kind, cell.owner));
        if (cell.kind === 'deploy' && cell.owner !== null) head.querySelector<SVGElement>('.tobj')!.style.transform = this.arrowTurn(cell.owner);
        head.append(moreBtn());
        this.infoEl.append(head, sheet(h('div', { class: 'ability' }, TILE_INFO[cell.kind].more)));
        return;
      }
    }
    this.infoEl.classList.add('is-idle');
    this.infoEl.classList.toggle('is-over', s.winner !== null);
    this.infoEl.append(this.idleBlock());
  }

  /** Sin nada elegido: quién juega y, en dibujos, qué toca hacer. La frase es para el lector de pantalla. */
  private idleBlock(): HTMLElement {
    const s = this.s;
    const p = s.winner ?? s.current;
    const f = factionDef(s.players[p].faction);
    const waiting = this.save0.mode === 'local' && !this.revealed;
    const label =
      s.winner !== null ? 'Partida terminada.' : !this.humanTurn() ? 'Turno del rival.' : waiting ? '' : s.ap <= 0 ? 'Sin acciones: termina el turno.' : 'Toca una de tus figuras o una ficha de tu mano.';
    const box = h('div', { class: `idle p${p}`, role: 'img', 'aria-label': label });
    if (s.winner !== null) return box;
    if (waiting || !this.humanTurn() || this.aiThinking) box.append(tk(portraitSVG(leaderOf(f.id), p), 'tk'));
    if (waiting) return box;
    if (!this.humanTurn() || this.aiThinking) box.append(h('span', { class: 'dots' }, h('i'), h('i'), h('i')));
    else if (s.ap <= 0) box.append(h('span', { class: 'cue go', html: IC.end }));
    else box.append(h('span', { class: 'cue tap', html: IC.hand }), h('span', { class: 'cue fig', html: figureHTML(leaderOf(f.id), p) }), h('span', { class: 'cue tile', html: IC.step }));
    return box;
  }

  /** Vista previa: quién hace qué a quién, con la cifra exacta. Aquí «Confirmar» es el botón principal. */
  private confirmBlock(pv: Pending, pending: boolean): HTMLElement {
    const a = pv.target.action;
    const s = this.s;
    let title = '';
    let from = '';
    let to = '';
    let verb = 'Usar';
    let icon = IC.spark;
    if (a.type === 'attack' || a.type === 'heal') {
      const u = unitById(s, a.unit)!;
      const tgtU = unitAt(s, a.x, a.y);
      const tgtC = crystalAt(s, a.x, a.y);
      const tname = tgtU ? unitDef(tgtU.def).name : tgtC ? `cristal ${TEAM_NAMES[tgtC.owner].toLowerCase()}` : '';
      title = a.type === 'attack' ? `${unitDef(u.def).name} ataca a ${tname}` : tgtU?.ko ? `${unitDef(u.def).name} revive a ${tname}` : `${unitDef(u.def).name} cura a ${tname}`;
      from = portraitSVG(u.def, u.owner);
      to = tgtU ? portraitSVG(tgtU.def, tgtU.owner) : tgtC ? crystalSVG(tgtC.owner as 0 | 1, tgtC.hp / tgtC.maxHp) : '';
      verb = a.type === 'attack' ? 'Atacar' : tgtU?.ko ? 'Revivir' : 'Curar';
      icon = a.type === 'attack' ? IC.sword : IC.heart;
    } else if (a.type === 'item') {
      const tile = s.players[s.current].hand[a.hand];
      const it = itemDef(tile);
      const tgtU = unitAt(s, a.x, a.y);
      title = tgtU && it.kind !== 'aoe' ? `${it.name} para ${unitDef(tgtU.def).name}` : `Usar ${it.name}`;
      from = itemSVG(tile);
      to = tgtU && it.kind !== 'aoe' ? portraitSVG(tgtU.def, tgtU.owner) : '';
    }
    const dmg = pv.preview.hits.filter((x) => !x.heal).reduce((t, x) => t + x.amount, 0);
    const heal = pv.preview.hits.filter((x) => x.heal).reduce((t, x) => t + x.amount, 0);
    const kos = pv.preview.hits.filter((x) => x.ko).length;
    const parts: string[] = [];
    if (dmg) parts.push(`${dmg} de daño`);
    if (heal) parts.push(`${heal} de curación`);
    if (kos) parts.push(`${kos} ${kos === 1 ? 'derribo' : 'derribos'}`);
    if (pv.preview.win) parts.push('victoria');
    const what = h(
      'div',
      { class: 'what', role: 'img', 'aria-label': `${title}${parts.length ? `: ${parts.join(', ')}` : ''}` },
      h('span', { class: 'pv', html: from }),
      h('span', { class: `pv-arrow ${a.type}`, html: icon }),
      to ? h('span', { class: 'pv', html: to }) : null,
      h(
        'span',
        { class: 'pv-nums' },
        dmg ? h('b', { class: 'd' }, `−${dmg}`) : null,
        heal ? h('b', { class: 'hh' }, `+${heal}`) : null,
        kos ? h('span', { class: 'k', html: IC.skull }) : null,
        pv.preview.win ? h('span', { class: 'w', html: IC.spark }) : null,
      ),
    );
    const wrap = h('div', { class: 'confirm' }, what);
    if (pending) {
      wrap.append(
        h('button', { class: 'btn icon small', 'data-act': 'cancel', 'aria-label': 'Cancelar', html: IC.close, onclick: () => this.select(this.sel) }),
        h('button', { class: 'btn primary', 'data-act': 'confirm', onclick: () => void this.commit(pv.target.action) }, tk(icon, 'ic'), h('span', null, verb)),
      );
    }
    return wrap;
  }

  // ───────────── Guía y pistas: una mano señala qué tocar ─────────────

  /** ¿Se ve la mano ahora? En la batalla guiada, siempre que te toque; con pistas, tras un rato sin tocar nada. */
  private guideActive(): boolean {
    if (!this.isInteractive() || this.overlayEl) return false;
    return this.guided || (this.hintOn && this.app.settings.hints);
  }

  /** Pide recalcular la guía cuando termine de pintarse lo que haya cambiado. */
  private queueGuide(): void {
    if (this.guideQueued || this.disposed) return;
    this.guideQueued = true;
    requestAnimationFrame(() => {
      this.guideQueued = false;
      if (!this.disposed) this.refreshGuide();
    });
  }

  /** Decide a qué apunta la mano: el siguiente toque de la jugada que propone la IA. */
  private refreshGuide(): void {
    this.clearNext();
    this.armHintTimer();
    if (!this.guideActive()) return;
    if (this.hintFor !== this.s) this.hintPlan = null;
    if (!this.hintPlan) {
      void this.askHint();
      return;
    }
    const el = this.nextTarget(this.hintPlan[0] ?? { type: 'end' });
    if (el) this.pointAt(el);
  }

  private async askHint(): Promise<void> {
    if (this.hintBusy) return;
    const s = this.s;
    this.hintBusy = true;
    let plan: Action[] = [];
    try {
      plan = await this.ai.plan(s, 'medium', hintSeed(s));
    } catch {
      plan = [];
    }
    this.hintBusy = false;
    if (this.disposed) return;
    if (s !== this.s) {
      // El tablero cambió mientras se calculaba: se pide otra vez si la mano sigue haciendo falta.
      this.queueGuide();
      return;
    }
    this.hintPlan = plan.length ? plan : [{ type: 'end' }];
    this.hintFor = s;
    this.refreshGuide();
  }

  /** El elemento que hay que tocar ahora para avanzar en la jugada `a`. */
  private nextTarget(a: Action): HTMLElement | null {
    const q = (root: HTMLElement, sel: string) => root.querySelector<HTMLElement>(sel);
    // Con una vista previa abierta, lo siguiente es confirmar (sea o no la jugada sugerida: es la que has elegido).
    if (this.pending) return q(this.infoEl, '[data-act="confirm"]');
    const end = () => q(this.barEl, '[data-act="end"]');
    if (a.type === 'end') return end();
    // Si la jugada sugerida no se puede hacer desde aquí, lo seguro es proponer terminar el turno.
    const giveUp = () => {
      this.hintPlan = [{ type: 'end' }];
      return end();
    };
    if (!isLegal(this.s, a)) return giveUp();
    const cellEl = (x: number, y: number) => (this.targets.get(key(x, y))?.action.type === a.type ? (this.cellEls.get(key(x, y)) ?? null) : giveUp());
    const handEl = (i: number) => q(this.handEl, `[data-hand="${i}"]`);
    switch (a.type) {
      case 'deploy':
      case 'item':
        return this.sel.kind === 'hand' && this.sel.index === a.hand ? cellEl(a.x, a.y) : handEl(a.hand);
      case 'discard':
        return this.sel.kind === 'hand' && this.sel.index === a.hand ? q(this.infoEl, '[data-act="discard"]') : handEl(a.hand);
      default: {
        if (this.sel.kind === 'unit' && this.sel.id === a.unit) return cellEl(a.x, a.y);
        const u = unitById(this.s, a.unit);
        return u ? (this.cellEls.get(key(u.x, u.y)) ?? null) : giveUp();
      }
    }
  }

  private pointAt(el: HTMLElement): void {
    el.setAttribute('data-next', '');
    this.nextEl = el;
    if (!this.pointerEl) {
      this.pointerEl = h('div', { class: 'pointer', 'aria-hidden': 'true' }, h('i', { html: IC.hand }));
      this.root.append(this.pointerEl);
    }
    const r = el.getBoundingClientRect();
    const g = this.root.getBoundingClientRect();
    // La punta toca el borde y no tapa lo que señala: desde abajo en el tablero y el panel; desde arriba en la barra y la mano.
    // Sobre una ficha la mano entra un poco más: entre la ficha y la barra no hay sitio y taparía «Terminar».
    const inHand = this.handEl.contains(el);
    const down = inHand || this.barEl.contains(el);
    this.pointerEl.classList.toggle('down', down);
    this.pointerEl.style.transform = `translate(${Math.round(r.left - g.left + r.width / 2)}px, ${Math.round((down ? r.top : r.bottom) - g.top + (inHand ? r.height * 0.4 : 0))}px)`;
    this.pointerEl.classList.add('on');
    // Una sola pista a la vez: mientras la mano señala, la píldora de dibujos calla.
    this.root.classList.add('pointing');
  }

  private clearNext(): void {
    this.nextEl?.removeAttribute('data-next');
    this.nextEl = null;
    this.pointerEl?.classList.remove('on');
    this.root.classList.remove('pointing');
  }

  /** Pistas en una partida normal: tras unos segundos sin tocar nada, la mano sugiere una jugada. */
  private armHintTimer(): void {
    clearTimeout(this.hintTimer);
    if (this.guided || this.hintOn || !this.app.settings.hints || !this.isInteractive() || this.overlayEl) return;
    // Quien ya hizo la batalla guiada y encadena turnos sin pararse no necesita más la mano en esta partida.
    if (this.app.settings.guideDone && this.quiet[this.s.current] >= HANDS_OFF_TURNS) return;
    this.hintTimer = window.setTimeout(() => {
      this.hintOn = true;
      this.hinted = true;
      audio.play('hint');
      this.refreshGuide();
    }, HINT_AFTER_MS);
  }

  /** Cualquier toque fuera de lo que señala la mano la esconde; tocar lo señalado sigue la jugada sugerida. */
  private onActivity = (e: Event): void => {
    if (this.guided || !this.hintOn) return;
    if (this.nextEl && e.target instanceof Node && this.nextEl.contains(e.target)) return;
    this.hintOn = false;
    this.refreshGuide();
  };

  // ───────────── Superposiciones ─────────────

  /** Ventana modal: el resto de la partida queda inerte (ni clics ni tabulación) hasta cerrarla. */
  private openOverlay(content: HTMLElement, kind: string, cls = ''): HTMLElement {
    const had = !!this.overlayEl;
    this.closeOverlay(false);
    if (!had) this.overlayReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const ov = h('div', { class: `overlay ${cls}`, 'data-kind': kind, role: 'dialog', 'aria-modal': 'true', tabindex: -1 }, content);
    const title = ov.querySelector('h2');
    if (title) {
      title.id = `dlg-${kind}`;
      ov.setAttribute('aria-labelledby', title.id);
    }
    this.overlayEl = ov;
    if (kind !== 'result') audio.feel({ dim: true });
    this.clearNext();
    clearTimeout(this.hintTimer);
    for (const el of [this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl]) el.inert = true;
    this.root.append(ov);
    requestAnimationFrame(() => {
      if (this.overlayEl !== ov) return;
      (ov.querySelector<HTMLElement>('button:not([disabled])') ?? ov).focus({ preventScroll: true });
    });
    return ov;
  }

  private closeOverlay(restore = true): void {
    if (restore && this.overlayEl) audio.play('close');
    audio.feel({ dim: false });
    this.overlayEl?.remove();
    this.overlayEl = null;
    for (const el of [this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl]) el.inert = false;
    this.queueGuide();
    if (restore) {
      const r = this.overlayReturn;
      this.overlayReturn = null;
      if (r && r.isConnected && !(r as HTMLButtonElement).disabled) r.focus({ preventScroll: true });
      else this.restoreFocus();
    }
  }

  private showCurtain(): void {
    const p = this.s.current;
    const f = factionDef(this.s.players[p].faction);
    const ov = this.openOverlay(
      h(
        'div',
        { class: `modal card p${p}` },
        h('div', { class: 'big', 'aria-hidden': 'true', html: figureHTML(leaderOf(f.id), p) }),
        h('h2', null, `Turno ${TEAM_NAMES[p].toLowerCase()}`),
        h('button', { class: 'btn primary', 'data-act': 'reveal' }, tk(IC.check, 'ic'), h('span', null, 'Listo')),
      ),
      'curtain',
      'curtain',
    );
    this.syncAll();
    // Solo el botón revela la mano, y no enseguida: un doble toque en «Terminar turno» no debe
    // mostrar la mano del otro jugador.
    const btn = ov.querySelector<HTMLButtonElement>('[data-act="reveal"]')!;
    btn.disabled = true;
    window.setTimeout(() => {
      btn.disabled = false;
      if (this.overlayEl === ov) btn.focus({ preventScroll: true });
    }, 700);
    btn.addEventListener('click', () => {
      audio.play('turn');
      this.revealed = true;
      this.closeOverlay(false);
      this.persist();
      this.syncAll();
    });
  }

  /** Pausa: «Seguir» es el botón principal; los ajustes son iconos y lo destructivo queda al fondo. */
  private showPause(): void {
    // Entre dos jugadores, al terminar el turno ya manda el otro: hasta su cortina no hay pausa, o se rendiría quien no la abrió.
    if (this.overlayEl || this.s.winner !== null || (this.save0.mode === 'local' && !this.revealed)) return;
    audio.play('open');
    const st = this.app.settings;
    const toggle = (act: string, label: string, on: () => boolean, flip: () => void, icon: string) => {
      const b = h('button', { class: 'btn icon tog', 'data-act': act, 'aria-label': label, html: icon });
      const paint = () => b.setAttribute('aria-pressed', String(on()));
      b.onclick = () => {
        flip();
        audio.apply(st);
        audio.unlock();
        audio.play(on() ? 'on' : 'off');
        this.app.saveSettings();
        paint();
      };
      paint();
      return b;
    };
    const sound = toggle('sound', 'Sonido', () => st.sound, () => { st.sound = !st.sound; }, IC.sound);
    const music = toggle('music', 'Música', () => st.music, () => { st.music = !st.music; }, IC.note);
    const fast = toggle('fast', 'Animaciones rápidas', () => st.fast, () => { st.fast = !st.fast; }, IC.fast);
    const hints = toggle('hints', 'Pistas', () => st.hints, () => { st.hints = !st.hints; this.quiet = [0, 0]; }, IC.bulb);
    const surrender = h('button', { class: 'btn danger', 'data-act': 'surrender' }, tk(IC.flag, 'ic'), h('span', null, 'Rendirse'));
    surrender.onclick = () => {
      if (!surrender.dataset.sure) {
        surrender.dataset.sure = '1';
        audio.play('sure');
        surrender.querySelector('span')!.textContent = '¿Seguro?';
        this.armedAt = performance.now();
      } else if (!tooSoon(this.armedAt)) {
        this.closeOverlay();
        this.surrender();
      }
    };
    const logBox = this.logBlock();
    logBox.id = 'plog';
    logBox.hidden = true;
    const logBtn = h('button', { class: 'btn icon', 'data-act': 'log', 'aria-label': 'Registro de jugadas', 'aria-expanded': 'false', 'aria-controls': 'plog', html: IC.log });
    logBtn.onclick = () => {
      logBox.hidden = !logBox.hidden;
      audio.play(logBox.hidden ? 'close' : 'open');
      logBtn.setAttribute('aria-expanded', String(!logBox.hidden));
    };
    this.openOverlay(
      h(
        'div',
        { class: 'modal pause' },
        h('h2', null, 'Pausa'),
        h('button', { class: 'btn primary', 'data-act': 'resume', onclick: () => this.closeOverlay() }, tk(IC.play, 'ic'), h('span', null, 'Seguir')),
        h(
          'div',
          { class: 'row tools' },
          h('div', { class: 'togs', role: 'group', 'aria-label': 'Ajustes rápidos' }, sound, music, fast, hints),
          // Lo que abre otra cosa va aparte; si no caben los seis en una fila, estos dos bajan juntos.
          h('div', { class: 'opens' }, h('button', { class: 'btn icon', 'data-act': 'rules', 'aria-label': 'Cómo se juega', html: IC.book, onclick: () => this.app.openRules() }), logBtn),
        ),
        logBox,
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn second', 'data-act': 'quit', 'aria-label': 'Salir: la partida se guarda', onclick: () => this.app.goMenu() }, tk(IC.home, 'ic'), h('span', null, 'Salir')),
          surrender,
        ),
      ),
      'pause',
    );
  }

  /**
   * Botón «atrás» del sistema (Android, gesto de volver o navegador): cierra lo que esté abierto y, si no hay nada,
   * muestra la pausa. Nunca saca de la partida sin pasar por ella.
   */
  back(): void {
    if (this.overlayEl) {
      const kind = this.overlayEl.dataset.kind;
      if (kind === 'pause') this.closeOverlay();
      else if (kind === 'result') this.app.goMenu();
      return;
    }
    if (this.infoExpanded) {
      this.infoExpanded = false;
      this.renderInfo();
      return;
    }
    if (this.sel.kind !== 'none' && !this.busy) {
      this.select({ kind: 'none' });
      return;
    }
    this.showPause();
  }

  private surrender(): void {
    if (this.s.winner !== null) return;
    this.s = { ...this.s, winner: other(this.handOwner()), winReason: 'surrender', ap: 0 };
    // Abandona cualquier turno de la IA o animación en curso.
    this.epoch++;
    this.fx.stop();
    this.thinkEl?.remove();
    this.thinkEl = null;
    this.aiThinking = false;
    this.busy = false;
    this.persist();
    this.syncAll();
    this.showResult();
  }

  /** Final de la partida: el resultado, el motivo y la revancha. Los números quedan detrás de un toque. */
  private showResult(): void {
    if (this.resultShown) return;
    this.resultShown = true;
    clearGame();
    if (this.guided && !this.app.settings.guideDone) {
      this.app.settings.guideDone = true;
      this.app.saveSettings();
    }
    const s = this.s;
    const w = s.winner!;
    const local = this.save0.mode === 'local';
    const humanWon = !this.save0.ai[w];
    const win = local || humanWon;
    audio.play(win ? 'victory' : 'defeat');
    // El ganador lo canta con su instrumento; quien pierde, con el suyo.
    audio.feel({ scene: win ? 'win' : 'lose', team: s.players[win ? w : other(w)].faction });
    const title = local ? `Gana ${TEAM_NAMES[w]}` : humanWon ? 'Victoria' : 'Derrota';
    const reason =
      s.winReason === 'crystals'
        ? local
          ? `${TEAM_NAMES[w]} ha roto los dos cristales.`
          : humanWon
            ? 'Has roto los dos cristales.'
            : 'Te han roto los dos cristales.'
        : s.winReason === 'units'
          ? local
            ? `${TEAM_NAMES[other(w)]} se quedó sin figuras.`
            : humanWon
              ? 'El rival se quedó sin figuras.'
              : 'Te quedaste sin figuras.'
          : local
            ? `${TEAM_NAMES[other(w)]} se rindió.`
            : humanWon
              ? 'El rival se rindió.'
              : 'Te rendiste.';
    // En la foto: tres figuras del ganador o, en la derrota, la capitana propia.
    const shown: PlayerId = win ? w : other(w);
    const f = factionDef(s.players[shown].faction);
    const stage = h('div', { class: `rstage ${win ? 'st-cheer' : 'st-hurt'}`, 'aria-hidden': 'true' });
    for (const id of win ? [f.units[0], f.units[4], f.units[2]] : [f.units[4]]) stage.append(h('span', { class: 'rfig', html: figureHTML(id, shown) }));
    if (win) for (let i = 0; i < 12; i++) stage.append(h('i', { class: 'ember', style: { '--i': String(i) } }));
    const st = s.stats;
    const row = (label: string, v: [number, number]) => [h('div', null, label), h('div', { class: 'v p0' }, String(v[0])), h('div', { class: 'v p1' }, String(v[1]))];
    const table = h(
      'div',
      { class: 'rstats', id: 'rstats', hidden: true },
      h('div', { class: 'h' }, `Turnos: ${s.turn}`),
      h('div', { class: 'h p0' }, local ? 'Azul' : this.save0.ai[0] ? 'Rival' : 'Tú'),
      h('div', { class: 'h p1' }, local ? 'Rojo' : this.save0.ai[1] ? 'Rival' : 'Tú'),
      ...row('Derribos', st.kos),
      ...row('Daño a unidades', st.damage),
      ...row('Daño a cristales', st.crystalDmg),
      ...row('Curación', st.healing),
      ...row('Acciones', st.actions),
    );
    const statsBtn = h('button', { class: 'btn icon', 'data-act': 'stats', 'aria-label': 'Ver los números de la partida', 'aria-expanded': 'false', 'aria-controls': 'rstats', html: IC.chart });
    statsBtn.onclick = () => {
      table.hidden = !table.hidden;
      audio.play(table.hidden ? 'close' : 'open');
      statsBtn.setAttribute('aria-expanded', String(!table.hidden));
    };
    this.openOverlay(
      h(
        'div',
        { class: `modal result ${win ? 'win' : 'lose'}` },
        stage,
        h('h2', null, title),
        h('p', null, reason),
        h('button', { class: 'btn primary', 'data-act': 'rematch', onclick: () => this.app.rematch(this.save0) }, tk(IC.turn, 'ic'), h('span', null, 'Revancha')),
        h('div', { class: 'row' }, h('button', { class: 'btn second', 'data-act': 'to-menu', onclick: () => this.app.goMenu() }, tk(IC.home, 'ic'), h('span', null, 'Salir')), statsBtn),
        table,
      ),
      'result',
    );
    this.cheer(w);
  }
}

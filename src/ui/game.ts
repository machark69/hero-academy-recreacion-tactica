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
import { TILE_INFO, crystalSVG, itemSVG, TEAM_COLORS, TEAM_NAMES, tileIcon, unitSVG } from './art';
import { clear, h, sleep, tk } from './dom';
import { Fx, type Stage } from './fx';
import { clearGame, saveGame, type SavedGame, type Settings } from './storage';
import {
  abilityBlock, crystalHeader, factionLine, itemHeader, itemKindName, itemTargetText, quickLine, tileBlock, unitHeader,
  unitStatsGrid, unitTags,
} from './text';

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

const STATUS_ICONS = {
  poison: '<svg viewBox="0 0 20 20"><path d="M10 3 Q15.5 10 15.5 12.8 A5.5 5.5 0 0 1 4.5 12.8 Q4.5 10 10 3Z" fill="#8fe36b"/></svg>',
  weak: '<svg viewBox="0 0 20 20"><path d="M5 15 L8.5 11.5 M11.5 8.5 L15 5" stroke="#ff9d9d" stroke-width="2.6" stroke-linecap="round"/><path d="M4 11.5 L8.5 16" stroke="#ff9d9d" stroke-width="2" stroke-linecap="round"/></svg>',
  shell: '<svg viewBox="0 0 20 20"><path d="M10 16 L3.5 8.5 Q10 1.5 16.5 8.5Z" fill="#ffd6e0"/><path d="M10 16 L7 6 M10 16 L10 5 M10 16 L13 6" stroke="#141018" stroke-width="1"/></svg>',
  scroll: '<svg viewBox="0 0 20 20"><rect x="5" y="4" width="10" height="12" rx="2" fill="#f4e4bc"/><path d="M7 8H13M7 11H13" stroke="#7a5a2a" stroke-width="1.5"/></svg>',
};

const ICON = {
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" transform="translate(0 -6)"/></svg>',
  bag: '<svg viewBox="0 0 40 40"><path d="M12 14 Q12 6 20 6 Q28 6 28 14" fill="none" stroke="#c9a46a" stroke-width="3"/><path d="M8 16 Q20 11 32 16 L30 34 Q20 37 10 34 Z" fill="#8a6235" stroke="#141018" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 18 Q20 16 26 18" stroke="#c9a46a" stroke-width="2" fill="none"/></svg>',
  pawn: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4" fill="currentColor"/><path d="M5 21 Q5 12 12 12 Q19 12 19 21 Z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.5" fill="currentColor"/></svg>',
};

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
  private endArmedAt = 0;
  private thinkEl: HTMLElement | null = null;
  private overlayReturn: HTMLElement | null = null;
  /** Último control con foco (para devolverlo tras redibujar). */
  private focusKey: string | null = null;
  /** Casilla con foco de teclado en el tablero (tabulación itinerante). */
  private focusCell = { x: 0, y: 2 };
  private fx: Fx;
  private ro: ResizeObserver;

  // Geometría
  cell = 64;
  private portrait = true;
  private viewer: PlayerId = 0;

  // Elementos
  private hudEl!: HTMLElement;
  private wrapEl!: HTMLElement;
  boardEl!: HTMLElement;
  private cellsEl!: HTMLElement;
  private hlEl!: HTMLElement;
  private piecesEl!: HTMLElement;
  fxLayer!: HTMLElement;
  private marksEl!: HTMLElement;
  private infoEl!: HTMLElement;
  private barEl!: HTMLElement;
  private handEl!: HTMLElement;
  private cellEls = new Map<string, HTMLElement>();
  private unitEls = new Map<number, HTMLElement>();
  private crystalEls = new Map<number, HTMLElement>();
  private overlayEl: HTMLElement | null = null;

  constructor(
    private app: AppApi,
    private save0: SavedGame,
  ) {
    this.s = save0.state;
    this.undoStack = save0.undo ?? [];
    this.revealed = save0.revealed;
    this.root = h('div', { class: 'game' });
    this.build();
    this.fx = new Fx(this);
    this.viewer = this.computeViewer();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.wrapEl);
    window.addEventListener('keydown', this.onKey);
    if (new URLSearchParams(location.search).has('e2e')) {
      (window as unknown as { __cristalia: unknown }).__cristalia = {
        state: () => this.s,
        ready: () => this.isInteractive() && !this.overlayEl,
        sel: () => this.sel,
        overlay: () => this.overlayEl?.dataset.kind ?? null,
        plan: () => this.ai.plan(this.s, 'medium', this.s.turn * 31 + 7),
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
    this.fxLayer = h('div', { class: 'layer fx' });
    this.marksEl = h('div', { class: 'layer marks' });
    this.boardEl = h('div', { class: 'board' }, this.cellsEl, this.hlEl, this.piecesEl, this.fxLayer, this.marksEl);
    this.wrapEl = h('div', { class: 'board-wrap' }, this.boardEl);
    this.infoEl = h('div', { class: 'info' });
    this.barEl = h('div', { class: 'bar' });
    this.handEl = h('div', { class: 'hand' });
    this.root.append(this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl);

    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        const c = cellAt(this.s.mapId, x, y);
        const cls = ['cell', `t-${c.kind}`, (x + y) % 2 ? 'alt' : ''];
        if (c.kind === 'deploy' && c.owner !== null) cls.push(`own${c.owner}`);
        if (x <= 2) cls.push('side0');
        if (x >= 6) cls.push('side1');
        if (crystalAt(this.s, x, y)) cls.push('crystal-cell');
        const el = h('div', { class: cls.join(' '), 'data-x': x, 'data-y': y, role: 'button', tabindex: -1 });
        if (c.kind !== 'plain') el.append(h('span', { class: 'ticon', html: tileIcon(c.kind, c.owner) }));
        this.cellsEl.append(el);
        this.cellEls.set(key(x, y), el);
      }
    }

    this.boardEl.addEventListener('pointerdown', (e) => {
      this.lastPointer = e.pointerType || 'mouse';
      audio.unlock();
    });
    this.boardEl.addEventListener('click', (e) => {
      const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      if (!cell) return;
      this.onCell(Number(cell.dataset.x), Number(cell.dataset.y));
    });
    this.boardEl.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      if (cell) this.onHover(Number(cell.dataset.x), Number(cell.dataset.y));
    });
    this.boardEl.addEventListener('pointerleave', () => this.onHover(-1, -1));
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

  /** Si el foco se perdió al redibujar, lo devuelve al control equivalente. */
  private restoreFocus(): void {
    const a = document.activeElement as HTMLElement | null;
    if (!this.focusKey || this.overlayEl || (a && a !== document.body && a.isConnected)) return;
    let el: HTMLElement | null = null;
    if (this.focusKey === 'cell') el = this.cellEls.get(key(this.focusCell.x, this.focusCell.y)) ?? null;
    else {
      const [kind, v] = this.focusKey.split(':');
      el = this.root.querySelector<HTMLElement>(kind === 'act' ? `[data-act="${v}"]` : `[data-hand="${v}"]`);
    }
    if (el && !(el as HTMLButtonElement).disabled) el.focus({ preventScroll: true });
  }

  mount(parent: HTMLElement): void {
    parent.append(this.root);
    this.layout(true);
    this.syncAll();
    requestAnimationFrame(() => {
      if (this.app.settings.tutorialSeen) void this.startTurn(true);
      else this.showTutorial();
    });
  }

  dispose(): void {
    this.disposed = true;
    this.epoch++;
    this.ro.disconnect();
    this.ai.dispose();
    window.removeEventListener('keydown', this.onKey);
    clearTimeout(this.endTimer);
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

  center(x: number, y: number): { x: number; y: number } {
    const { c, r } = this.toScreen(x, y);
    return { x: (c + 0.5) * this.cell, y: (r + 0.5) * this.cell };
  }

  private tl(x: number, y: number): string {
    const { c, r } = this.toScreen(x, y);
    return `translate(${c * this.cell}px, ${r * this.cell}px)`;
  }

  setPos(el: HTMLElement, x: number, y: number): void {
    el.style.transform = this.tl(x, y);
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
    this.root.classList.toggle('compact', portrait && window.innerHeight < 720);
    this.root.classList.toggle('tight', portrait && window.innerHeight < 720);
    if (reoriented || shortChanged) {
      this.renderBar();
      this.renderInfo();
    }
    const rect = this.wrapEl.getBoundingClientRect();
    const cols = this.portrait ? H : W;
    const rows = this.portrait ? W : H;
    // Mínimo de 20 px: en pantallas diminutas es preferible un tablero pequeño a uno que se salga de su sitio.
    const cell = Math.max(20, Math.floor(Math.min(rect.width / cols, rect.height / rows, 132)));
    if (!force && cell === this.cell && this.boardEl.dataset.o === `${this.portrait}${this.viewer}`) return;
    this.cell = cell;
    this.boardEl.dataset.o = `${this.portrait}${this.viewer}`;
    this.boardEl.style.width = `${cols * cell}px`;
    this.boardEl.style.height = `${rows * cell}px`;
    this.root.style.setProperty('--cell', `${cell}px`);
    for (const [k, el] of this.cellEls) {
      const [x, y] = k.split(',').map(Number);
      el.style.transform = this.tl(x, y);
    }
    for (const u of this.s.units) {
      const el = this.unitEls.get(u.id);
      if (el) this.setPos(el, u.x, u.y);
    }
    for (const c of this.s.crystals) {
      const el = this.crystalEls.get(c.id);
      if (el) this.setPos(el, c.x, c.y);
    }
    this.renderHighlights();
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
    if (patch.ko !== undefined) el.classList.toggle('ko', patch.ko);
    if (patch.hp !== undefined) this.setHp(el, patch.hp, patch.maxHp ?? Number(el.dataset.max));
  }

  updateCrystal(id: number, hp: number, maxHp: number): void {
    const el = this.crystalEls.get(id);
    const c = this.s.crystals.find((k) => k.id === id);
    if (!el || !c) return;
    this.setHp(el, hp, maxHp);
    this.setCrystalArt(el, c.owner, hp / maxHp);
  }

  refreshDecor(id: number): void {
    const u = unitById(this.s, id);
    const el = this.unitEls.get(id);
    if (u && el) this.decorate(el, u);
  }

  removeUnitEl(id: number): void {
    this.unitEls.get(id)?.remove();
    this.unitEls.delete(id);
  }

  // ───────────── Fichas ─────────────

  private makeUnitEl(u: UnitState): HTMLElement {
    const el = h(
      'div',
      { class: `piece unit p${u.owner}`, 'data-uid': u.id },
      h('div', { class: 'body', html: unitSVG(u.def, u.owner) }),
      h('div', { class: 'gear' }),
      h('div', { class: 'status' }),
      h('div', { class: 'hp' }, h('i'), h('span')),
      h('div', { class: 'kotag' }, 'KO'),
    );
    el.style.setProperty('--team', TEAM_COLORS[u.owner]);
    this.decorate(el, u);
    return el;
  }

  private setHp(el: HTMLElement, hp: number, maxHp: number): void {
    el.dataset.max = String(maxHp);
    const bar = el.querySelector<HTMLElement>('.hp i')!;
    const f = Math.max(0, Math.min(1, hp / maxHp));
    bar.style.width = `${f * 100}%`;
    bar.className = f > 0.6 ? '' : f > 0.3 ? 'mid' : 'low';
    el.querySelector('.hp span')!.textContent = String(hp);
  }

  private decorate(el: HTMLElement, u: UnitState): void {
    this.setHp(el, u.hp, u.maxHp);
    el.classList.toggle('ko', u.ko);
    const gear = el.querySelector<HTMLElement>('.gear')!;
    const gk = u.items.join(',');
    if (gear.dataset.k !== gk) {
      gear.dataset.k = gk;
      clear(gear);
      for (const it of u.items) gear.append(h('i', { html: itemSVG(it) }));
    }
    const st = el.querySelector<HTMLElement>('.status')!;
    const flags = [u.poison > 0 && 'poison', u.weak && 'weak', u.shell && 'shell', u.scroll > 0 && 'scroll'].filter(Boolean) as (keyof typeof STATUS_ICONS)[];
    const sk = flags.join(',');
    if (st.dataset.k !== sk) {
      st.dataset.k = sk;
      clear(st);
      for (const f of flags) st.append(h('i', { html: STATUS_ICONS[f] }));
    }
    const exp = u.ko && u.owner === this.s.current && u.koTurn < this.s.turn;
    el.classList.toggle('exp', exp);
  }

  private setCrystalArt(el: HTMLElement, owner: PlayerId, frac: number): void {
    const bucket = frac <= 0 ? 0 : frac < 0.33 ? 1 : frac < 0.66 ? 2 : 3;
    if (el.dataset.b === String(bucket)) return;
    el.dataset.b = String(bucket);
    el.querySelector('.body')!.innerHTML = crystalSVG(owner as 0 | 1, frac);
    el.classList.toggle('dead', frac <= 0);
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
      el.querySelector<HTMLElement>('.body')!.getAnimations().forEach((a) => a.cancel());
    }
    for (const [id, el] of this.unitEls) {
      if (!seen.has(id)) {
        el.remove();
        this.unitEls.delete(id);
      }
    }
    for (const c of this.s.crystals) {
      let el = this.crystalEls.get(c.id);
      if (!el) {
        el = h('div', { class: `piece crystal p${c.owner}` }, h('div', { class: 'body' }), h('div', { class: 'hp' }, h('i'), h('span')));
        el.style.setProperty('--team', TEAM_COLORS[c.owner]);
        this.crystalEls.set(c.id, el);
        this.piecesEl.append(el);
      }
      this.setPos(el, c.x, c.y);
      this.setHp(el, c.hp, c.maxHp);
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
  }

  private onCell(x: number, y: number): void {
    if (this.busy || this.overlayEl) return;
    const k = key(x, y);
    const t = this.isInteractive() ? this.targets.get(k) : undefined;
    if (t) {
      if (t.kind === 'move' || t.kind === 'deploy') {
        void this.commit(t.action);
        return;
      }
      if (this.pending && this.pending.key === k) {
        void this.commit(this.pending.target.action);
        return;
      }
      if (this.lastPointer === 'mouse') {
        void this.commit(t.action);
        return;
      }
      const preview = previewAction(this.s, t.action);
      if (!preview) return;
      this.pending = { key: k, target: t, preview };
      audio.play('select');
      this.renderHighlights();
      this.renderInfo();
      return;
    }
    const u = unitAt(this.s, x, y);
    if (u) {
      if (this.sel.kind === 'unit' && this.sel.id === u.id) this.select({ kind: 'none' });
      else {
        audio.play(u.owner === this.s.current && this.isInteractive() && !u.ko ? 'select' : 'click');
        this.select({ kind: 'unit', id: u.id });
      }
      return;
    }
    const c = crystalAt(this.s, x, y);
    const cell = cellAt(this.s.mapId, x, y);
    if (c || cell.kind !== 'plain') {
      if (this.sel.kind === 'cell' && this.sel.x === x && this.sel.y === y) this.select({ kind: 'none' });
      else {
        audio.play('click');
        this.select({ kind: 'cell', x, y });
      }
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
    audio.unlock();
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
    if (e.key === 'Escape') this.select({ kind: 'none' });
    else if (e.key === 'Enter' && this.pending && !onControl) void this.commit(this.pending.target.action);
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
    const keepUnit = (a.type === 'move' || a.type === 'attack' || a.type === 'heal') && this.sel.kind === 'unit' ? this.sel.id : null;
    this.sel = { kind: 'none' };
    this.pending = null;
    this.hover = null;
    this.targets.clear();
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
    audio.unlock();
    if (this.s.ap > 0 && !this.endConfirm) {
      this.endConfirm = true;
      this.endArmedAt = performance.now();
      audio.play('click');
      this.renderBar();
      clearTimeout(this.endTimer);
      this.endTimer = window.setTimeout(() => {
        this.endConfirm = false;
        this.renderBar();
      }, 2600);
      return;
    }
    // Un doble toque accidental no debe confirmar: la confirmación exige un segundo toque deliberado.
    if (this.endConfirm && performance.now() - this.endArmedAt < 450) return;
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
      if (!initial) await this.banner(`Turno de la IA`, p);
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
      await this.banner(this.save0.mode === 'local' ? `Turno de ${TEAM_NAMES[p]}` : 'Tu turno', p);
    }
  }

  private async banner(text: string, p: PlayerId): Promise<void> {
    const b = h('div', { class: 'banner' }, h('div', null, text));
    b.style.setProperty('--team', TEAM_COLORS[p]);
    this.root.append(b);
    const inner = b.firstElementChild as HTMLElement;
    const anim = inner.animate(
      [
        { transform: 'translateX(-60%) skewX(-12deg)', opacity: 0 },
        { transform: 'translateX(0) skewX(0)', opacity: 1, offset: 0.25 },
        { transform: 'translateX(0)', opacity: 1, offset: 0.75 },
        { transform: 'translateX(60%) skewX(12deg)', opacity: 0 },
      ],
      { duration: 1100 * this.speed, easing: 'ease-in-out' },
    );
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
        h('h2', null, 'La IA no ha podido jugar'),
        h('p', null, 'La partida está guardada. Puedes reintentarlo o recargar el juego y seguir donde estabas.'),
        h(
          'div',
          { class: 'col' },
          h('button', { class: 'btn primary', 'data-act': 'ai-retry', onclick: () => { this.closeOverlay(); void this.runAi(); } }, 'Reintentar'),
          h('button', { class: 'btn ghost', 'data-act': 'reload', onclick: () => location.reload() }, 'Recargar el juego'),
          h('button', { class: 'btn ghost', onclick: () => this.app.goMenu() }, 'Salir al menú'),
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
    const think = h('div', { class: 'thinking', role: 'status' }, h('i'), h('i'), h('i'), ' La IA está pensando');
    this.thinkEl = think;
    this.root.append(think);
    const t0 = performance.now();
    const seed = (this.s.rng ^ (this.s.turn * 2654435761)) >>> 0;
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
      if (this.s.winner !== null || this.s.current !== this.currentAi()) break;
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
      await this.fx.play(res.events);
      if (!live()) return;
      this.syncAll();
      if (act.type === 'end') break;
      await sleep(260 * this.speed);
    }
    if (!live()) return;
    if (this.s.winner === null && this.save0.ai[this.s.current] && this.s.current === this.currentAi()) {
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

  private currentAiCache: PlayerId | null = null;
  private currentAi(): PlayerId {
    if (this.currentAiCache === null) this.currentAiCache = this.save0.ai[1] ? 1 : 0;
    return this.currentAiCache;
  }

  /** Muestra brevemente qué va a hacer la IA (origen y destino). */
  private async showAiIntent(a: Action): Promise<void> {
    if (a.type === 'end' || a.type === 'discard') return;
    clear(this.hlEl);
    const add = (x: number, y: number, cls: string) => {
      const el = h('div', { class: `hlc ${cls}` });
      el.style.transform = this.tl(x, y);
      this.hlEl.append(el);
    };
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
    clear(this.hlEl);
  }

  // ───────────── Render: tablero ─────────────

  private clearMarks(): void {
    clear(this.marksEl);
  }

  private drawMarks(pv: Preview): void {
    this.clearMarks();
    const agg = new Map<string, { x: number; y: number; dmg: number; heal: number; ko: boolean; crystal: boolean }>();
    for (const hit of pv.hits) {
      const k = key(hit.x, hit.y);
      const a = agg.get(k) ?? { x: hit.x, y: hit.y, dmg: 0, heal: 0, ko: false, crystal: hit.target.kind === 'crystal' };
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
      const col = h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' } });
      if (a.ko) col.append(h('div', { class: 'num ko' }, a.crystal ? '¡ROTO!' : 'KO'));
      else if (a.dmg > 0) col.append(h('div', { class: 'num' }, `−${a.dmg}`));
      if (a.heal > 0) col.append(h('div', { class: 'num heal' }, `+${a.heal}`));
      m.append(col);
      this.marksEl.append(m);
    }
  }

  private renderHighlights(): void {
    clear(this.hlEl);
    this.clearMarks();
    const add = (x: number, y: number, cls: string) => {
      const el = h('div', { class: `hlc ${cls}` });
      el.style.transform = this.tl(x, y);
      this.hlEl.append(el);
    };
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
      add(x, y, `${t.kind}${t.stomp ? ' stomp' : ''}`);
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
    if (this.save0.mode === 'local') return { short: TEAM_NAMES[p], long: `Jugador ${TEAM_NAMES[p]}` };
    if (this.save0.ai[p]) return { short: 'IA', long: `IA ${DIFFICULTIES.find((d) => d.id === this.save0.difficulty)!.name}` };
    return { short: 'Tú', long: 'Tú' };
  }

  private renderHud(): void {
    clear(this.hudEl);
    const menuBtn = h('button', { class: 'btn ghost icon menu-btn', 'aria-label': 'Menú de pausa', 'data-act': 'menu', html: ICON.menu, onclick: () => this.showPause() });
    const plate = (p: PlayerId) => {
      const f = factionDef(this.s.players[p].faction);
      const crystals = this.s.crystals.filter((c) => c.owner === p);
      const cbar = h('span', { class: 'cbar' });
      for (const c of crystals) {
        const b = h('b');
        b.style.width = `${(c.hp / c.maxHp) * 100}%`;
        cbar.append(h('i', { title: `${c.hp}` }, b, h('em', null, c.hp > 0 ? String(c.hp) : 'roto')));
      }
      const label = this.playerLabel(p);
      const el = h(
        'div',
        { class: `plate p${p} ${this.s.current === p && this.s.winner === null ? 'active' : ''}`, 'data-player': p },
        tk(unitSVG(f.units[4], p, { badge: false })),
        h(
          'div',
          { class: 'who' },
          h('div', { class: 'name' }, h('span', { class: 'short' }, label.short), h('span', { class: 'long' }, label.long), h('small', null, f.name)),
          h('div', { class: 'meta', 'aria-hidden': 'true' }, cbar, h('span', { class: 'units', title: 'Unidades que le quedan: en pie en el tablero, en la mano y en la bolsa', html: `${ICON.pawn}${unitsRemaining(this.s, p)}` })),
          h('span', { class: 'sr' }, `, cristales: ${crystals.map((c) => (c.hp > 0 ? `${c.hp} de vida` : 'roto')).join(' y ')}; ${unitsRemaining(this.s, p)} unidades`),
        ),
      );
      el.style.setProperty('--team', TEAM_COLORS[p]);
      el.title = `${f.name}: ${crystals.map((c) => c.hp).join(' / ')} de vida en cristales`;
      return el;
    };
    const tb = h('div', { class: 'turnbox' }, 'Turno', h('b', null, String(this.s.turn)));
    if (this.s.turn >= EROSION_TURN - 10) {
      tb.append(h('span', { class: 'erosion' }, this.s.turn < EROSION_TURN ? `Erosión en ${EROSION_TURN - this.s.turn}` : `Erosión −${erosionAt(this.s.turn + 1)}`));
    }
    const me = this.viewer;
    this.hudEl.append(menuBtn, plate(me), tb, plate(other(me)));
  }

  private renderBar(prevAp?: number): void {
    clear(this.barEl);
    const ap = h('div', { class: 'ap', title: 'Acciones restantes' }, h('div', { class: 'lbl' }, h('span', { class: 'word' }, 'Acciones'), h('b', null, String(Math.max(0, this.s.ap)))));
    for (let i = 0; i < 5; i++) {
      const on = i < this.s.ap;
      const gone = prevAp !== undefined && !on && i < prevAp;
      ap.append(h('i', { class: `${on ? 'on' : ''} ${gone ? 'gone' : ''}` }));
    }
    const can = this.isInteractive();
    const undo = h('button', { class: 'btn ghost undo', 'data-act': 'undo', 'aria-label': 'Deshacer', disabled: !can || this.undoStack.length === 0, onclick: () => this.undo() }, tk(ICON.undo, 'ic'), h('span', { class: 'lbl' }, 'Deshacer'));
    const endTxt = this.endConfirm ? `¿Terminar? (quedan ${this.s.ap})` : 'Terminar turno';
    const end = h(
      'button',
      {
        class: `btn primary end ${this.endConfirm ? 'confirming' : ''} ${can && this.s.ap === 0 ? 'pulse' : ''}`,
        'data-act': 'end',
        disabled: !can,
        onclick: () => this.onEnd(),
      },
      endTxt,
    );
    if (this.portrait) this.barEl.append(ap, h('div', { class: 'spacer' }), undo, end);
    else this.barEl.append(ap, undo, end);
    this.restoreFocus();
  }

  private renderHand(): void {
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
      const b = h(
        'button',
        {
          class: `htile ${unit ? 'unit' : 'item'} ${sel ? 'sel' : ''} ${canPlay && !playable ? 'noplay' : ''}`,
          'data-hand': i,
          title: name,
          'aria-label': name,
          onclick: () => this.onHand(i),
        },
        tk(unit ? unitSVG(tile, p) : itemSVG(tile), 'ic'),
        h('span', { class: `nm ${name.length > 13 ? 'long' : ''}` }, name),
      );
      this.handEl.append(b);
    }
    const bag = this.s.players[p].bag.length;
    this.handEl.append(h('div', { class: 'bag', title: 'Fichas en la bolsa' }, tk(ICON.bag, 'ic'), h('b', null, String(bag)), 'bolsa'));
    this.restoreFocus();
  }

  // ───────────── Registro de jugadas ─────────────

  /** Registro de jugadas, la más reciente primero. */
  private log: { turn: number; p: PlayerId; html: string; sys?: boolean }[] = [];

  private who(p: PlayerId): string {
    return `<b style="color:${TEAM_COLORS[p]}">${this.playerLabel(p).short}</b>`;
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
    const fx = [dmg ? `<span class="d">−${dmg}</span>` : '', heal ? `<span class="hh">+${heal}</span>` : '', kos ? `<span class="k">${kos > 1 ? `${kos} KO` : 'KO'}</span>` : '', breaks ? '<span class="k">¡cristal roto!</span>' : ''].filter(Boolean).join(' ');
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
    const box = h('div', { class: 'log' }, h('div', { class: 'lh' }, 'Registro'));
    if (!this.log.length) box.append(h('div', { class: 'li sep' }, 'Aún no hay jugadas.'));
    // Agrupado por turno: el turno más reciente arriba y, dentro de cada turno, en orden cronológico.
    for (let i = 0; i < this.log.length; ) {
      const { turn } = this.log[i];
      let j = i;
      while (j < this.log.length && this.log[j].turn === turn) j++;
      const group = this.log.slice(i, j).reverse();
      const actor = group.find((l) => !l.sys)?.p ?? group[0].p;
      const g = h('div', { class: 'lg', style: { '--team': TEAM_COLORS[actor] } as unknown as Record<string, string> }, h('div', { class: 'li sep', html: `Turno ${turn} · ${this.who(actor)}` }));
      for (const l of group) g.append(h('div', { class: `li ${l.sys ? 'sys' : ''}`, html: l.html }));
      box.append(g);
      i = j;
    }
    return box;
  }

  // ───────────── Render: info ─────────────

  private renderInfo(): void {
    this.renderInfoMain();
    if (!this.portrait && !this.root.classList.contains('short')) this.infoEl.append(this.logBlock());
  }

  private renderInfoMain(): void {
    clear(this.infoEl);
    this.infoEl.classList.toggle('expanded', this.infoExpanded);
    const s = this.s;
    const pv = this.pending ?? this.hover;
    if (pv) {
      this.infoEl.append(this.confirmBlock(pv, !!this.pending));
      return;
    }
    // En vertical, los detalles (y el registro) se abren como una hoja sobre el tablero: el panel no cambia de altura.
    const toggleSheet = () => {
      this.infoExpanded = !this.infoExpanded;
      this.infoEl.classList.toggle('expanded', this.infoExpanded);
      for (const b of this.infoEl.querySelectorAll('[aria-controls="isheet"]')) b.setAttribute('aria-expanded', String(this.infoExpanded));
    };
    const moreBtn = () =>
      h('button', {
        class: 'btn ghost icon small more',
        'aria-label': 'Más información',
        'aria-controls': 'isheet',
        'aria-expanded': String(this.infoExpanded),
        html: ICON.info,
        onclick: toggleSheet,
      });
    const sheet = (...kids: HTMLElement[]) => h('div', { class: 'imore', id: 'isheet' }, ...kids);
    if (this.sel.kind === 'unit') {
      const u = unitById(s, this.sel.id);
      if (u) {
        const d = unitDef(u.def);
        const head = unitHeader(d, u.owner, quickLine(d, s, u));
        head.append(moreBtn());
        const mine = u.owner === s.current && this.isInteractive();
        const hint = mine && !u.ko && s.ap > 0 ? this.unitHint() : null;
        this.infoEl.append(head);
        if (hint) this.infoEl.append(h('div', { class: 'hint', html: hint }));
        this.infoEl.append(sheet(h('small', { style: { color: 'var(--muted)', fontWeight: '700' } }, `${factionLine(d)} · ${TEAM_NAMES[u.owner]}`), unitStatsGrid(d, s, u), abilityBlock(d), unitTags(s, u)));
        return;
      }
    }
    if (this.sel.kind === 'hand') {
      const p = this.handOwner();
      const tile = s.players[p].hand[this.sel.index];
      if (tile) {
        const canAct = this.isInteractive() && s.ap > 0;
        const index = this.sel.index;
        const label = 'Devolver a la bolsa (gasta 1 acción)';
        const onclick = () => void this.commit({ type: 'discard', hand: index });
        // En vertical (y en horizontal bajo) va en la cabecera para que el panel conserve su altura;
        // en el panel lateral, que tiene sitio, va en su propia fila con el texto completo.
        const inHead = this.portrait || this.root.classList.contains('short');
        const discard = () =>
          inHead
            ? h('button', { class: 'btn ghost small discard', 'data-act': 'discard', 'aria-label': label, title: label, onclick }, h('span', null, 'Devolver'), h('small', null, '1 acción'))
            : h('div', { class: 'iact' }, h('button', { class: 'btn ghost small', 'data-act': 'discard', onclick }, 'Devolver a la bolsa (1 acción)'));
        if (isUnitTile(tile)) {
          const d = unitDef(tile);
          const head = unitHeader(d, p, quickLine(d));
          if (canAct && inHead) head.append(discard());
          head.append(moreBtn());
          this.infoEl.append(head);
          if (canAct) this.infoEl.append(h('div', { class: 'hint', html: this.targets.size ? 'Elige una casilla de <b>despliegue</b> resaltada.' : 'No hay casillas de despliegue libres.' }));
          if (canAct && !inHead) this.infoEl.append(discard());
          this.infoEl.append(sheet(h('small', { style: { color: 'var(--muted)', fontWeight: '700' } }, factionLine(d)), unitStatsGrid(d), abilityBlock(d)));
        } else {
          const it = itemDef(tile);
          const head = itemHeader(it, itemKindName(it));
          if (canAct && inHead) head.append(discard());
          head.append(moreBtn());
          this.infoEl.append(head);
          if (canAct) this.infoEl.append(h('div', { class: 'hint', html: this.targets.size ? 'Elige un objetivo resaltado.' : 'Ahora mismo no tiene objetivos válidos.' }));
          if (canAct && !inHead) this.infoEl.append(discard());
          this.infoEl.append(sheet(h('div', { class: 'ability', html: `${it.desc}<br><small style="color:var(--muted)">${itemTargetText(it)}</small>` })));
        }
        return;
      }
    }
    if (this.sel.kind === 'cell') {
      const { x, y } = this.sel;
      const c = crystalAt(s, x, y);
      if (c) {
        const head = crystalHeader(c.owner as 0 | 1, c.hp, c.maxHp, TEAM_NAMES[c.owner]);
        this.infoEl.append(head, h('div', { class: 'hint' }, c.hp > 0 ? 'Destruye los dos cristales rivales para ganar.' : 'Este cristal ya está roto.'));
        return;
      }
      const cell = cellAt(s.mapId, x, y);
      if (cell.kind !== 'plain') {
        this.infoEl.append(tileBlock(cell.kind, cell.owner));
        return;
      }
    }
    const idle = this.idleHint();
    if (idle) this.infoEl.append(h('div', { class: 'hint', html: idle }));
    // En vertical no cabe el registro completo: se muestra la última jugada y al tocarla se abre el registro.
    if (this.portrait && this.log.length) {
      this.infoEl.append(
        h(
          'button',
          { class: 'lastlog', 'aria-controls': 'isheet', 'aria-expanded': String(this.infoExpanded), 'aria-label': 'Ver el registro de jugadas', onclick: toggleSheet },
          h('span', { class: 'li', html: this.log[0].html }),
          h('span', { class: 'open' }, 'Registro'),
        ),
        sheet(this.logBlock()),
      );
    }
  }

  private unitHint(): string {
    const kinds = new Set([...this.targets.values()].map((t) => t.kind));
    const parts: string[] = [];
    if (kinds.has('move')) parts.push('<b style="color:#9fd8ff">mover</b>');
    if (kinds.has('attack')) parts.push('<b style="color:#ff8a8a">atacar</b>');
    if (kinds.has('heal')) parts.push('<b style="color:#8ff0b0">curar</b>');
    const tapados = this.noSight.length ? ` <span class="nolos-key"></span> ${this.noSight.length} sin visión.` : '';
    if (parts.length === 0) return `Sin acciones posibles ahora.${tapados}`;
    return `Puedes ${parts.join(', ').replace(/, ([^,]*)$/, ' o $1')}.${tapados}`;
  }

  private idleHint(): string {
    if (this.s.winner !== null) return 'Partida terminada.';
    if (this.aiThinking || (this.busy && this.save0.ai[this.s.current])) return 'Turno de la IA…';
    if (!this.humanTurn()) return 'Turno de la IA…';
    if (this.save0.mode === 'local' && !this.revealed) return '';
    if (this.s.ap <= 0) return 'Sin acciones. Pulsa <b>Terminar turno</b>.';
    const tip = 'Toca una de tus <b>unidades</b> o una ficha de tu <b>mano</b>.';
    // Con la última jugada a la vista en vertical no cabe la segunda frase.
    return this.portrait && this.log.length ? tip : `${tip} Toca rivales o casillas para ver información.`;
  }

  private confirmBlock(pv: Pending, pending: boolean): HTMLElement {
    const a = pv.target.action;
    const s = this.s;
    let title = '';
    let icon = '';
    if (a.type === 'attack' || a.type === 'heal') {
      const u = unitById(s, a.unit)!;
      const tgtU = unitAt(s, a.x, a.y);
      const tgtC = crystalAt(s, a.x, a.y);
      const tname = tgtU ? unitDef(tgtU.def).name : tgtC ? `cristal ${TEAM_NAMES[tgtC.owner]}` : '';
      title = a.type === 'attack' ? `${unitDef(u.def).name} ataca a ${tname}` : tgtU?.ko ? `${unitDef(u.def).name} revive a ${tname}` : `${unitDef(u.def).name} cura a ${tname}`;
      icon = unitSVG(u.def, u.owner, { badge: false });
    } else if (a.type === 'item') {
      const tile = s.players[s.current].hand[a.hand];
      const it = itemDef(tile);
      const tgtU = unitAt(s, a.x, a.y);
      // Título corto: el objeto y, si va a una unidad, a quién.
      title = tgtU && it.kind !== 'aoe' ? `${it.name} → ${unitDef(tgtU.def).name}` : `Usar ${it.name}`;
      icon = itemSVG(tile);
    }
    const dmg = pv.preview.hits.filter((x) => !x.heal).reduce((t, x) => t + x.amount, 0);
    const heal = pv.preview.hits.filter((x) => x.heal).reduce((t, x) => t + x.amount, 0);
    const kos = pv.preview.hits.filter((x) => x.ko).length;
    const parts: string[] = [];
    if (dmg) parts.push(`${dmg} de daño`);
    if (heal) parts.push(`${heal} de curación`);
    if (kos) parts.push(`${kos} ${kos === 1 ? 'derribo' : 'derribos'}`);
    if (pv.preview.win) parts.push('¡VICTORIA!');
    if (!parts.length) parts.push(a.type === 'item' ? itemDef(s.players[s.current].hand[a.hand]).desc : 'Sin efecto inmediato');
    const what = h('div', { class: 'what' }, h('span', { class: 'tt' }, title), h('small', null, parts.join(' · ')));
    const wrap = h('div', { class: 'confirm' }, h('span', { style: { width: '40px', height: '40px', flex: 'none' }, html: icon }), what);
    if (pending) {
      wrap.append(
        // En vertical, «Cancelar» es un icono para dejar sitio al texto de la vista previa.
        this.portrait
          ? h('button', { class: 'btn ghost icon small', 'data-act': 'cancel', 'aria-label': 'Cancelar', title: 'Cancelar', html: ICON.close, onclick: () => this.select(this.sel) })
          : h('button', { class: 'btn ghost small', 'data-act': 'cancel', onclick: () => this.select(this.sel) }, 'Cancelar'),
        h('button', { class: 'btn primary small', 'data-act': 'confirm', onclick: () => void this.commit(pv.target.action) }, 'Confirmar'),
      );
    } else {
      what.append(h('small', null, 'Clic para confirmar'));
    }
    return wrap;
  }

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
    for (const el of [this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl]) el.inert = true;
    this.root.append(ov);
    requestAnimationFrame(() => {
      if (this.overlayEl !== ov) return;
      (ov.querySelector<HTMLElement>('button:not([disabled])') ?? ov).focus({ preventScroll: true });
    });
    return ov;
  }

  private closeOverlay(restore = true): void {
    this.overlayEl?.remove();
    this.overlayEl = null;
    for (const el of [this.hudEl, this.wrapEl, this.infoEl, this.barEl, this.handEl]) el.inert = false;
    if (restore) {
      const r = this.overlayReturn;
      this.overlayReturn = null;
      if (r && r.isConnected && !(r as HTMLButtonElement).disabled) r.focus({ preventScroll: true });
    }
  }

  private showCurtain(): void {
    const p = this.s.current;
    const f = factionDef(this.s.players[p].faction);
    const ov = this.openOverlay(
      h('div', null, tk(unitSVG(f.units[4], p, { badge: false })), h('h2', null, `Turno de ${TEAM_NAMES[p]}`), h('p', null, `${f.name} · Pasa el dispositivo y pulsa «Estoy listo».`), h('button', { class: 'btn primary', 'data-act': 'reveal' }, 'Estoy listo')),
      'curtain',
      'curtain',
    );
    ov.style.setProperty('--team', TEAM_COLORS[p]);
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
      audio.unlock();
      audio.play('turn');
      this.revealed = true;
      this.closeOverlay(false);
      this.persist();
      this.syncAll();
    });
  }

  private showTutorial(): void {
    const step = (n: number, art: string, html: string) =>
      h('div', { class: 'tstep' }, h('span', { class: 'tnum' }, String(n)), h('span', { class: 'tart', html: art }), h('div', { html }));
    const p = this.handOwner();
    const f = factionDef(this.s.players[p].faction);
    const pips = '<svg viewBox="0 0 100 40">' + [0, 1, 2, 3, 4].map((i) => `<circle cx="${12 + i * 19}" cy="20" r="8" fill="${i < 3 ? '#ffcf5a' : '#262b4d'}" stroke="#7a4a00" stroke-width="1.5"/>`).join('') + '</svg>';
    const close = () => {
      this.app.settings.tutorialSeen = true;
      this.app.saveSettings();
      this.closeOverlay();
      void this.startTurn(true);
    };
    this.openOverlay(
      h(
        'div',
        { class: 'modal tutorial' },
        h('h2', null, 'Cómo se juega'),
        h('p', null, 'Cuatro ideas y a la batalla:'),
        step(1, tileIcon('deploy', p), '<b>Despliega.</b> Toca una ficha de tu mano y después una de tus dos casillas con flechas.'),
        step(2, unitSVG(f.units[1], p), 'Toca una <b>unidad</b>: <b style="color:#9fd8ff">azul</b> para mover (salta por encima de todo), <b style="color:#ff8a8a">rojo</b> para atacar (los enemigos tapan los disparos), <b style="color:#8ff0b0">verde</b> para curar. Verás el daño antes de confirmar.'),
        step(3, pips, 'Cada turno tienes <b>5 acciones</b> (puedes deshacer). Al terminar robas fichas hasta tener 6.'),
        step(4, crystalSVG(other(p), 0.4), '<b>Gana</b> rompiendo los <b>2 cristales</b> rivales o dejando al rival sin unidades.'),
        h(
          'div',
          { class: 'col', style: { marginTop: '14px' } },
          h('button', { class: 'btn primary', 'data-act': 'tutorial-ok', onclick: close }, '¡A jugar!'),
          h('button', { class: 'btn ghost', onclick: () => { this.app.settings.tutorialSeen = true; this.app.saveSettings(); this.app.openRules(); } }, 'Ver reglas completas'),
        ),
      ),
      'tutorial',
    );
  }

  private showPause(): void {
    if (this.overlayEl || this.s.winner !== null) return;
    audio.unlock();
    audio.play('click');
    const st = this.app.settings;
    const soundBtn = h('button', { class: 'btn ghost', 'data-act': 'sound' }, `Sonido: ${st.sound ? 'Sí' : 'No'}`);
    soundBtn.onclick = () => {
      st.sound = !st.sound;
      audio.setEnabled(st.sound);
      this.app.saveSettings();
      soundBtn.textContent = `Sonido: ${st.sound ? 'Sí' : 'No'}`;
    };
    const fastBtn = h('button', { class: 'btn ghost' }, `Animaciones: ${st.fast ? 'rápidas' : 'normales'}`);
    fastBtn.onclick = () => {
      st.fast = !st.fast;
      this.app.saveSettings();
      fastBtn.textContent = `Animaciones: ${st.fast ? 'rápidas' : 'normales'}`;
    };
    const surrender = h('button', { class: 'btn danger', 'data-act': 'surrender' }, 'Rendirse');
    surrender.onclick = () => {
      if (surrender.dataset.sure) {
        this.closeOverlay();
        this.surrender();
      } else {
        surrender.dataset.sure = '1';
        surrender.textContent = '¿Seguro? Toca otra vez';
      }
    };
    this.openOverlay(
      h(
        'div',
        { class: 'modal' },
        h('h2', null, 'Pausa'),
        h('p', null, `${factionDef(this.s.players[0].faction).name} contra ${factionDef(this.s.players[1].faction).name}`, h('br'), `Turno ${this.s.turn}`),
        h(
          'div',
          { class: 'col' },
          h('button', { class: 'btn primary', 'data-act': 'resume', onclick: () => this.closeOverlay() }, 'Continuar'),
          h('button', { class: 'btn ghost', onclick: () => this.app.openRules() }, 'Cómo se juega'),
          soundBtn,
          fastBtn,
          h('button', { class: 'btn ghost', 'data-act': 'quit', onclick: () => this.app.goMenu() }, 'Guardar y salir al menú'),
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
    const loser: PlayerId = this.save0.mode === 'local' ? this.s.current : this.save0.ai[0] ? 1 : 0;
    const s: GameState = { ...this.s, winner: other(loser), winReason: 'surrender', ap: 0 };
    this.s = s;
    // Abandona cualquier turno de la IA o animación en curso.
    this.epoch++;
    this.thinkEl?.remove();
    this.thinkEl = null;
    this.aiThinking = false;
    this.busy = false;
    this.persist();
    this.syncAll();
    this.showResult();
  }

  private showResult(): void {
    if (this.resultShown) return;
    this.resultShown = true;
    clearGame();
    const s = this.s;
    const w = s.winner!;
    const local = this.save0.mode === 'local';
    const humanWon = !this.save0.ai[w];
    const win = local || humanWon;
    audio.play(win ? 'victory' : 'defeat');
    const title = local ? `¡Gana ${TEAM_NAMES[w]}!` : humanWon ? '¡Victoria!' : 'Derrota';
    const reason =
      s.winReason === 'crystals'
        ? local
          ? `${TEAM_NAMES[w]} ha destruido los dos cristales de ${TEAM_NAMES[other(w)]}.`
          : humanWon
            ? 'Has destruido los dos cristales de la IA.'
            : 'La IA ha destruido tus dos cristales.'
        : s.winReason === 'units'
          ? `${local ? `${TEAM_NAMES[other(w)]} se ha quedado` : humanWon ? 'El rival se ha quedado' : 'Te has quedado'} sin unidades.`
          : `${local ? TEAM_NAMES[other(w)] : humanWon ? 'La IA' : 'Te'} ${local || humanWon ? 'se ha rendido' : 'has rendido'}.`;
    const f = factionDef(s.players[w].faction);
    const st = s.stats;
    const row = (label: string, v: [number, number]) => [h('div', null, label), h('div', { class: 'v p0' }, String(v[0])), h('div', { class: 'v p1' }, String(v[1]))];
    const table = h(
      'div',
      { class: 'rstats' },
      h('div', { class: 'h' }, `Turnos: ${s.turn}`),
      h('div', { class: 'h', style: { color: TEAM_COLORS[0], textAlign: 'right' } }, local ? 'Azul' : this.save0.ai[0] ? 'IA' : 'Tú'),
      h('div', { class: 'h', style: { color: TEAM_COLORS[1], textAlign: 'right' } }, local ? 'Rojo' : this.save0.ai[1] ? 'IA' : 'Tú'),
      ...row('Derribos', st.kos),
      ...row('Daño a unidades', st.damage),
      ...row('Daño a cristales', st.crystalDmg),
      ...row('Curación', st.healing),
      ...row('Acciones', st.actions),
    );
    const ov = this.openOverlay(
      h(
        'div',
        { class: `modal result ${win ? 'win' : 'lose'}` },
        h('div', { class: 'big', html: unitSVG(f.units[4], w, { badge: false }) }),
        h('h2', null, title),
        h('p', null, reason),
        table,
        h(
          'div',
          { class: 'col' },
          h('button', { class: 'btn primary', 'data-act': 'rematch', onclick: () => this.app.rematch(this.save0) }, 'Revancha'),
          h('button', { class: 'btn ghost', 'data-act': 'to-menu', onclick: () => this.app.goMenu() }, 'Menú principal'),
        ),
      ),
      'result',
    );
    ov.style.setProperty('--team', TEAM_COLORS[w]);
  }
}

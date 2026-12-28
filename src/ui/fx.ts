// Reproduce los eventos del motor como animaciones sobre el tablero.
import type { AttackStyle, GameEvent } from '../engine';
import { cellAt, itemDef } from '../engine';
import { audio, type Sfx } from './audio';
import { IC, itemSVG, STATUS_ICONS, TEAM_COLORS } from './art';
import { h, sleep } from './dom';
import { reducedMotion } from './life';
import { unhinge } from './puppets';

export type Pose = 'attack' | 'hurt' | 'cheer' | 'cast';

export interface Stage {
  readonly cell: number;
  readonly speed: number;
  readonly fxLayer: HTMLElement;
  readonly boardEl: HTMLElement;
  center(x: number, y: number): { x: number; y: number };
  unitEl(id: number): HTMLElement | undefined;
  crystalEl(id: number): HTMLElement | undefined;
  /** Crea (si no existe) la ficha de una unidad tal y como está en el estado final. */
  placeUnit(id: number, x: number, y: number): HTMLElement | undefined;
  updateUnit(id: number, patch: { hp?: number; maxHp?: number; ko?: boolean }): void;
  updateCrystal(id: number, hp: number, maxHp: number): void;
  setPos(el: HTMLElement, x: number, y: number): void;
  /** El `transform` de una ficha puesta en esa casilla. */
  stand(x: number, y: number): string;
  refreshDecor(id: number): void;
  removeUnitEl(id: number): void;
  /** Pone una expresión y postura a la figura (o la devuelve al reposo). */
  pose(id: number, pose: Pose | null): void;
  /** Gira la figura y su mirada hacia una casilla; sin casillas, hacia el rival. */
  aim(id: number, from?: { x: number; y: number }, to?: { x: number; y: number }): void;
  /** El equipo ganador celebra. */
  cheer(owner: 0 | 1): void;
}

type P = { x: number; y: number };

const MELEE: AttackStyle[] = ['slash', 'bite', 'quake'];
const GLOW = { bolt: '#ffe45c', chain: '#6fc4ff', spore: '#b06cff', wave: '#58d8ec' };
const MAGIC = Object.keys(GLOW) as AttackStyle[];

/** El rastro del golpe: el arco del filo o las tres garras. */
const TRAIL = {
  slash: '<path d="M12 78C20 30 52 8 94 10C60 22 38 44 30 84Z"/>',
  bite: '<path d="M10 60C18 34 34 18 56 10C40 28 28 44 24 68ZM32 78C38 48 54 30 80 20C62 40 50 58 46 84ZM58 90C64 66 76 50 96 42C82 58 74 74 72 94Z"/>',
};

/** Del primer gesto al contacto, y la pausa del impacto: quien pega y quien recibe se quedan clavados. */
const REACH = 240;
const HOLD = 70;

/** Polvo y esquirlas de losa. */
const STONE = ['#8a94a3', '#5a6677', '#d9dee5'];

export class Fx {
  /** El golpe en curso: de qué casilla a cuál va y cuántos píxeles sacude el tablero al llegar. */
  private blow: { from: P; to: P; px: number; glow?: string } | null = null;
  /** El empujón anterior era la primera mitad de un trueque. */
  private crossing = false;
  /** Cuándo vuelve al reposo cada figura: una pose nueva anula el aviso de la anterior. */
  private rest = new Map<number, number>();
  /** La última cifra de daño de cada figura, para que la siga si sale empujada. */
  private nums = new Map<number, HTMLElement>();
  /** Cuándo saltaron los últimos destellos. */
  private flares: number[] = [];

  private stopped = false;

  constructor(private st: Stage) {}

  /** Se salió o se rindió: lo que quede por contar de la jugada ni se ve ni se oye. */
  stop(): void {
    this.stopped = true;
  }

  /** Sin sacudidas ni lluvias de partículas. */
  private get calm(): boolean {
    return reducedMotion();
  }

  private ms(v: number): number {
    return Math.max(16, Math.round(v * this.st.speed));
  }

  private wait(v: number): Promise<void> {
    return sleep(this.ms(v));
  }

  /**
   * Lanza una animación. Con «reducir movimiento» nada se desplaza: solo cambia la opacidad.
   * - 'fx': elemento de usar y tirar; se queda quieto donde más se ve y aparece y desaparece.
   * - 'move': una figura que cambia de casilla; salta a su sitio y aparece.
   * - 'keep': cualquier otro; conserva solo sus cambios de opacidad.
   */
  private anim(el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions, mode: 'fx' | 'move' | 'keep' = 'keep'): Animation {
    if (!this.calm) return el.animate(frames, opts);
    if (mode === 'move') return el.animate([{ opacity: 0.25 }, { opacity: 1 }], opts);
    const op = (f: Keyframe) => (f.opacity === undefined ? 1 : Number(f.opacity));
    const hasOpacity = frames.some((f) => f.opacity !== undefined);
    if (mode === 'fx') {
      const peak = hasOpacity ? frames.reduce((a, b) => (op(b) > op(a) ? b : a)) : frames[frames.length - 1];
      if (peak.transform !== undefined) (el as HTMLElement).style.transform = String(peak.transform);
      if (!hasOpacity) return el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], opts);
    }
    return el.animate(
      frames.map((f) => (f.offset === undefined || f.offset === null ? { opacity: op(f) } : { opacity: op(f), offset: f.offset })),
      opts,
    );
  }

  private sfx(name: Sfx): void {
    audio.play(name);
  }

  /** Dirección en pantalla de una casilla a otra (vector unidad). */
  private dir(from: P, to: P): P {
    const a = this.st.center(from.x, from.y);
    const b = this.st.center(to.x, to.y);
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  }

  /** El pecho de quien está en una casilla: ahí salen los disparos y ahí se clavan. */
  private chest(p: P): P {
    const c = this.st.center(p.x, p.y);
    return { x: c.x, y: c.y - this.st.cell * 0.4 };
  }

  /** Hacia dónde empuja el golpe en curso a lo que hay en una casilla; si no hay hacia dónde, `idle`. */
  private away(e: P, idle: P): P {
    if (!this.blow) return idle;
    const { from, to } = this.blow;
    // A quien pega lo echa atrás lo que le devuelven (espinas).
    const d = from.x === e.x && from.y === e.y ? this.dir(to, from) : this.dir(from, e);
    return d.x || d.y ? d : idle;
  }

  /** Pone una pose durante un rato y luego devuelve la figura al reposo, mirando al rival. */
  private posed(id: number, pose: Pose, dur: number): void {
    clearTimeout(this.rest.get(id));
    this.st.pose(id, pose);
    this.rest.set(id, window.setTimeout(() => {
      this.st.pose(id, null);
      this.st.aim(id);
    }, this.ms(dur)));
  }

  /** Texto flotante (daño, curación, estados). */
  float(x: number, y: number, text: string, cls: string, delay = 0, dy = 0, icon = '', dur = 1100): HTMLElement {
    const c = this.chest({ x, y });
    const el = h('div', { class: `float ${cls}${icon ? ' pic' : ''}`, html: icon }, text);
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y - this.st.cell * 0.15 + dy}px`;
    this.st.fxLayer.append(el);
    const rise = this.st.cell * 0.4;
    const anim = this.anim(
      el,
      [
        { transform: 'translate(-50%, -80%)', opacity: 0 },
        { transform: 'translate(-50%, -90%)', opacity: 1, offset: 0.07 },
        { transform: 'translate(-50%, -90%)', opacity: 1, offset: 0.6 },
        { transform: `translate(-50%, calc(-90% - ${rise}px))`, opacity: 0 },
      ],
      { duration: Math.max(550, this.ms(dur)), delay: this.ms(delay), easing: 'ease-out', fill: 'backwards' },
      'fx',
    );
    anim.onfinish = () => el.remove();
    return el;
  }

  private burst(x: number, y: number, color: string, scale = 1.4, dur = 420): void {
    if (this.calm) return;
    const c = this.chest({ x, y });
    const el = h('div', { class: 'burst' });
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
    el.style.boxShadow = `0 0 0 2px ${color}, 0 0 14px 3px ${color}`;
    this.st.fxLayer.append(el);
    el.animate(
      [
        { transform: 'scale(0.3)', opacity: 1 },
        { transform: `scale(${scale})`, opacity: 0 },
      ],
      { duration: this.ms(dur), easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }

  /** Quien recibe aguanta la pausa clavado, sale despedido en la dirección del golpe y vuelve a su sitio. */
  private recoil(el: HTMLElement | undefined, d: P, reach: number): void {
    if (this.calm) {
      el?.querySelector('.body')?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: this.ms(260) });
      return;
    }
    const rest = 'translate(0, 0)';
    const k = this.st.cell * reach;
    const dur = HOLD + 210;
    for (const part of el?.querySelectorAll('.body, .ped') ?? []) part.animate(
      [
        { transform: rest },
        { transform: rest, offset: HOLD / dur, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
        { transform: `translate(${d.x * k}px, ${d.y * k}px)`, offset: (HOLD + 50) / dur, easing: 'ease-in-out' },
        { transform: rest },
      ],
      // Se suma a lo que ya esté haciendo: quien aún vuelve de pegar retrocede desde donde está.
      { duration: this.ms(dur), composite: 'add' },
    );
  }

  /**
   * Destello en el punto de contacto, entero mientras dura la pausa y fuera; a la figura golpeada se le enciende
   * la silueta. Nunca más de tres por segundo (WCAG 2.3.1).
   */
  private spark(x: number, y: number, d: P, color: string, size: number, hit?: Element | null): void {
    const now = performance.now();
    if (now - this.flares[2] < 1000) return;
    this.flares = [now, ...this.flares.slice(0, 2)];
    if (hit && !this.calm) {
      const lit = hit.cloneNode(true) as Element;
      lit.classList.add('lit');
      hit.after(lit);
      lit.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0 }], { duration: this.ms(120) }).onfinish = () => lit.remove();
    }
    const c = this.chest({ x, y });
    const el = h('div', { class: 'sparkfx' });
    el.style.left = `${c.x - d.x * this.st.cell * 0.3}px`;
    el.style.top = `${c.y - d.y * this.st.cell * 0.3}px`;
    el.style.background = color;
    this.st.fxLayer.append(el);
    const at = `translate(-50%, -50%) rotate(${Math.atan2(d.y, d.x) + 0.3}rad) scale(${this.calm ? 1 : size})`;
    const dur = HOLD + 110;
    this.anim(el, [{ opacity: 1, transform: at }, { opacity: 1, transform: at, offset: HOLD / dur }, { opacity: 0, transform: at }], { duration: this.ms(dur), easing: 'ease-out' }, 'fx').onfinish = () => el.remove();
  }

  /** Cura, equipo o vuelta a la vida: la figura se yergue apenas. */
  private glow(el: HTMLElement | undefined): void {
    const body = el?.querySelector<HTMLElement>('.body');
    if (this.calm) return;
    body?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: this.ms(360), easing: 'ease-in-out' });
  }

  /** Sacudida corta y amortiguada del tablero, en la dirección del golpe. */
  private shake(px: number, d: P = { x: 0, y: 1 }, dur = 150, delay = 0): void {
    if (this.calm) return;
    const at = (k: number) => ({ transform: `translate(${d.x * px * k}px, ${d.y * px * k}px)` });
    this.st.boardEl.animate([at(0), at(1), at(-0.6), at(0.3), at(0)], { duration: this.ms(dur), delay: this.ms(delay) });
  }

  /**
   * Recorre el camino casilla a casilla, un paso por losa: una pierna se adelanta en el aire, pisa a mitad de camino y la otra la alcanza.
   * Un tramo de más de una casilla es un salto por encima de lo que haya: se agacha, vuela con las piernas abiertas y encaja.
   */
  private async moveAlong(el: HTMLElement, path: { x: number; y: number }[]): Promise<void> {
    const body = el.querySelector<HTMLElement>('.body');
    const pup = el.querySelector<SVGSVGElement>('.pup');
    const cell = this.st.cell;
    const walk = this.calm || !pup ? null : await unhinge(pup);
    const step = (i: number) => i > 0 && i < path.length && Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y) === 1;
    let from = el.style.transform;
    for (let i = 1; i < path.length; i++) {
      const a0 = path[i - 1];
      const b0 = path[i];
      const span = Math.abs(b0.x - a0.x) + Math.abs(b0.y - a0.y);
      const to = this.st.stand(b0.x, b0.y);
      this.sfx('step');
      const jump = !step(i);
      const d = this.dir(a0, b0);
      const dur = this.ms(jump ? 300 + span * 70 : 300);
      // Arranca y frena solo en los extremos: entre losa y losa no se para.
      const easing = step(i - 1) ? (step(i + 1) ? 'linear' : 'cubic-bezier(0.3, 0.3, 0.6, 1)') : step(i + 1) ? 'cubic-bezier(0.4, 0, 0.7, 0.7)' : 'cubic-bezier(0.4, 0, 0.6, 1)';
      let frames: Keyframe[] = [{ transform: from, easing }, { transform: to }];
      if (jump) {
        const lift = cell * (0.55 + span * 0.12);
        frames = [
          { transform: from },
          { transform: from, offset: 0.2, easing: 'cubic-bezier(0.2, 0.7, 0.6, 1)' },
          { transform: `${this.st.stand((a0.x + b0.x) / 2, (a0.y + b0.y) / 2)} translateY(${-lift}px)`, offset: 0.52, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: to, offset: 0.8 },
          { transform: to },
        ];
      }
      if (walk && body && pup) {
        const lean = d.x * 9;
        const foot = (deg: number, sx = 1, sy = 1): Keyframe => ({ transform: `rotate(${deg}deg) scale(${sx}, ${sy})` });
        if (jump)
          body.animate([foot(0), { ...foot(0, 1.08, 0.86), offset: 0.18 }, { ...foot(lean * 1.6, 0.94, 1.08), offset: 0.36 }, { ...foot(-lean * 0.5), offset: 0.7 }, { ...foot(0, 1.1, 0.86), offset: 0.84 }, foot(0)], { duration: dur });
        else {
          // El cuerpo baja al abrir el paso y sube al juntar los pies. La peana solo se desliza.
          const fwd = (el.classList.contains('left') ? -d.x : d.x) * 5;
          const sway = (deg: number, up: number): Keyframe => ({ transform: `translateY(${-up * cell}px) rotate(${deg}deg)` });
          pup.animate([sway(step(i - 1) ? fwd : 0, 0), { ...sway(fwd, 0.05), offset: 0.25 }, { ...sway(fwd, -0.035), offset: 0.5 }, { ...sway(fwd, 0.05), offset: 0.78 }, sway(step(i + 1) ? fwd : 0, 0)], { duration: dur, easing: 'linear' });
        }
        walk.legs.forEach((leg, n) => {
          // +1 la que da el paso, −1 la que empuja: se turnan en cada losa. Empieza la de delante, que abre más.
          const side = (n + i) % 2 ? -1 : 1;
          const swing = (k: number, up = 0): Keyframe => ({ transform: walk.legs.length === 1 ? `skewX(${side * k * 9}deg)` : `translateY(${-up}px) rotate(${-side * k * 21 * walk.open}deg)` });
          leg.animate(
            jump
              ? [swing(0), { ...swing(0), offset: 0.18 }, { ...swing(1.4, 3), offset: 0.4 }, { ...swing(1.1, 2), offset: 0.7 }, { ...swing(0.3), offset: 0.84 }, swing(0)]
              : side > 0
                ? [swing(0), { ...swing(0.7, 5), offset: 0.25 }, { ...swing(1), offset: 0.5 }, swing(0)]
                : [swing(0), { ...swing(1), offset: 0.5 }, { ...swing(0.7, 5), offset: 0.75 }, swing(0)],
            { duration: dur },
          );
        });
      }
      const a = this.anim(el, frames, { duration: dur }, 'move');
      if (!jump) this.dust(a0.x, a0.y, 0.6);
      this.st.setPos(el, b0.x, b0.y);
      await a.finished.catch(() => undefined);
      if (jump) {
        this.dust(b0.x, b0.y, 1.4);
        this.shake(1.5);
      }
      from = to;
    }
    walk?.mend();
  }

  private async projectile(style: AttackStyle, from: P, to: P, mend = false): Promise<void> {
    const a = this.chest(from);
    const b = this.chest(to);
    // Sale de delante de la figura, no de su centro.
    const way = this.dir(from, to);
    a.x += way.x * this.st.cell * 0.4;
    a.y += way.y * this.st.cell * 0.4;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) / this.st.cell;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const el = h('div', { class: `proj ${style}${mend ? ' mend' : ''}` });
    this.st.fxLayer.append(el);
    const dur = this.ms(100 + d * 60);
    const rot = ` rotate(${ang}deg)`;
    let frames: Keyframe[];
    if (style === 'mortar') {
      const lift = this.st.cell * (0.8 + d * 0.25);
      frames = [
        { transform: `translate(${a.x}px, ${a.y}px) scale(0.85)` },
        { transform: `translate(${a.x + dx / 2}px, ${a.y + dy / 2 - lift}px)`, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) scale(0.85)` },
      ];
    } else if (mend) {
      // Sube, se queda un instante arriba y baja sobre quien la recibe.
      const top = b.y - this.st.cell * 0.9;
      frames = [
        { transform: `translate(${a.x}px, ${a.y}px) rotate(-90deg) scale(0.6)` },
        { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(top, a.y - this.st.cell * 0.7)}px) rotate(${ang}deg)`, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) rotate(90deg) scale(1.2)` },
      ];
    } else {
      frames = [{ transform: `translate(${a.x}px, ${a.y}px)${rot}` }, { transform: `translate(${b.x}px, ${b.y}px)${rot}` }];
    }
    const anim = this.anim(el, frames, { duration: style === 'mortar' ? dur * 1.6 : mend ? dur * 2 : dur, easing: style === 'mortar' ? 'ease-in-out' : 'linear' }, 'fx');
    await anim.finished.catch(() => undefined);
    el.remove();
    if (style === 'mortar') {
      this.sfx('aoe');
      this.burst(to.x, to.y, '#ffb347', 1.8, 300);
      this.dust(to.x, to.y, 1.8);
      this.chips(to.x, to.y, 8, STONE, 0.7);
    }
  }

  /** Fogonazo en la boca del arma y el humo que deja. */
  private muzzle(from: P, d: P): void {
    if (this.calm) return;
    const c = this.chest(from);
    const el = h('div', { class: 'muzzle' });
    el.style.left = `${c.x + d.x * this.st.cell * 0.4}px`;
    el.style.top = `${c.y + d.y * this.st.cell * 0.4}px`;
    this.st.fxLayer.append(el);
    const turn = `rotate(${Math.atan2(d.y, d.x)}rad)`;
    el.animate([{ transform: `${turn} scale(0.5)`, opacity: 1 }, { transform: `${turn} scale(1.1)`, opacity: 1, offset: 0.4 }, { transform: `${turn} scale(1.2)`, opacity: 0 }], { duration: this.ms(170) }).onfinish = () => el.remove();
    this.dust(from.x + d.x * 0.5, from.y + d.y * 0.5 - 0.6, 0.9);
  }

  /** El conjuro se junta en la mano antes de salir. */
  private charge(from: P, d: P, color: string): void {
    if (this.calm) return;
    const c = this.chest(from);
    const el = h('div', { class: 'charge' });
    el.style.setProperty('--glow', color);
    el.style.left = `${c.x + d.x * this.st.cell * 0.45}px`;
    el.style.top = `${c.y + (d.y * 0.45 - 0.1) * this.st.cell}px`;
    this.st.fxLayer.append(el);
    el.animate([{ transform: 'scale(0.1)', opacity: 0.3 }, { transform: 'scale(1.5)', opacity: 1 }], { duration: this.ms(REACH), easing: 'ease-in' }).onfinish = () => el.remove();
  }

  /**
   * El gesto de quien ataca, en píxeles: se carga hacia `back`, llega de golpe a `hit` y se queda clavado
   * mientras dura la pausa. Se resuelve en el contacto. La animación arranca un fotograma después que el
   * reloj: llega un fotograma antes y suelta uno después para que las dos figuras paren a la vez.
   */
  private async strike(el: HTMLElement | undefined, back: P, hit: P, whole = false): Promise<void> {
    // Solo quien embiste se lleva la peana (`whole`); los demás se mueven sobre ella, y nada más que la figura se inclina.
    const side = Math.abs(hit.x) > this.st.cell * 0.1 ? Math.sign(hit.x) : el?.classList.contains('left') ? -1 : 1;
    const drive = Math.min(1, Math.hypot(hit.x, hit.y) / (this.st.cell * 0.5)) * side;
    for (const part of (!this.calm && el?.querySelectorAll(whole ? '.body, .ped' : '.body')) || []) {
      const m = part.className === 'ped' ? 0 : 1;
      const at = (p: P, deg = 0, sx = 1, sy = 1) => `translate(${p.x}px, ${p.y}px) rotate(${deg * m}deg) scale(${m ? sx : 1}, ${m ? sy : 1})`;
      const frame = 17;
      const land = this.ms(REACH) - frame;
      const free = this.ms(REACH + HOLD) + frame;
      const dur = free + this.ms(150);
      part.animate(
        [
          { transform: at({ x: 0, y: 0 }), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          { transform: at(back, -17 * drive, 1.07, 0.9), offset: (land - this.ms(50)) / dur, easing: 'cubic-bezier(0.6, 0, 1, 0.8)' },
          { transform: at(hit, 16 * drive, 1.05, 0.98), offset: land / dur },
          { transform: at(hit, 16 * drive, 1.05, 0.98), offset: free / dur, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
          { transform: at({ x: 0, y: 0 }) },
        ],
        { duration: dur },
      );
    }
    await this.wait(REACH);
  }

  /** El rastro del filo o de las garras cruza el cuerpo de quien recibe, en la dirección del golpe. */
  private trail(to: P, d: P, art: string): void {
    if (this.calm) return;
    const c = this.chest(to);
    const el = h('div', { class: 'trail', html: `<svg viewBox="0 0 100 100">${art}</svg>` });
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
    this.st.fxLayer.append(el);
    // Nace del lado de quien pega y lo atraviesa.
    const at = (deg: number, k: number, along: number) => `translate(-50%, -50%) translate(${d.x * along * this.st.cell}px, ${d.y * along * this.st.cell}px) scaleX(${d.x < -0.2 ? -1 : 1}) rotate(${deg}deg) scale(${k})`;
    el.animate(
      [{ transform: at(-70, 0.7, -0.6), opacity: 0 }, { transform: at(-10, 1.05, -0.15), opacity: 1, offset: 0.35 }, { transform: at(10, 1.1, 0.05), opacity: 1, offset: 0.6 }, { transform: at(35, 1.15, 0.2), opacity: 0 }],
      { duration: this.ms(260), easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }

  private lightning(from: { x: number; y: number }, to: { x: number; y: number }): void {
    const a = this.chest(from);
    const b = this.chest(to);
    const pts: string[] = [];
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const jx = i === 0 || i === n ? 0 : (Math.random() - 0.5) * this.st.cell * 0.3;
      const jy = i === 0 || i === n ? 0 : (Math.random() - 0.5) * this.st.cell * 0.3;
      pts.push(`${a.x + (b.x - a.x) * t + jx},${a.y + (b.y - a.y) * t + jy}`);
    }
    const W = this.st.fxLayer.clientWidth;
    const H = this.st.fxLayer.clientHeight;
    const wrap = document.createElement('div');
    wrap.className = 'boltline';
    wrap.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.join(' ')}" fill="none" stroke="#9fd8ff" stroke-width="7" stroke-linejoin="round" opacity="0.45"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    this.st.fxLayer.append(wrap);
    wrap.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: this.ms(380) }).onfinish = () => wrap.remove();
  }

  /** Esquirlas que caen por su peso: con dirección saltan del cuerpo; sin ella, en corro y a ras de losa. */
  private chips(x: number, y: number, n: number, colors: string[], size: number, d?: P): void {
    if (this.calm) return;
    const c = d ? this.chest({ x, y }) : this.st.center(x, y);
    const cell = this.st.cell;
    for (let i = 0; i < n; i++) {
      const s = h('div', { class: 'shard' });
      s.style.backgroundColor = colors[i % colors.length];
      s.style.left = `${c.x}px`;
      s.style.top = `${c.y + (d ? 0 : cell * 0.28)}px`;
      this.st.fxLayer.append(s);
      const ang = ((i + Math.random()) / n) * Math.PI * 2;
      const dist = cell * size * (0.4 + Math.random() * 0.6);
      const dx = (Math.cos(ang) * (d ? 1 : 1.5) + (d?.x ?? 0)) * dist;
      const dy = (Math.sin(ang) * (d ? 0.6 : 0.3) + (d?.y ?? 0)) * dist;
      const from = d ? 0 : 0.5;
      const turn = Math.random() * 240 - 120;
      const k = size * (0.6 + Math.random() * 0.5);
      s.animate(
        [
          { transform: `translate(calc(-50% + ${dx * from}px), -50%) scale(${k})`, opacity: 1, easing: 'cubic-bezier(0.1, 0.6, 0.5, 1)' },
          { transform: `translate(calc(-50% + ${dx * 0.75}px), calc(-50% + ${dy * 0.75 - cell * 0.15}px)) rotate(${turn * 0.6}deg) scale(${k})`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)' },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + (d ? cell * 0.35 : 0)}px)) rotate(${turn}deg) scale(${k})`, opacity: 0 },
        ],
        { duration: this.ms(340 + Math.random() * 160) },
      ).onfinish = () => s.remove();
    }
  }

  /** Polvo a ras de losa: se abre desde los pies y se posa. */
  private dust(x: number, y: number, size = 1): void {
    if (this.calm) return;
    const c = this.st.center(x, y);
    const el = h('div', { class: 'dust' });
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y + this.st.cell * 0.34}px`;
    this.st.fxLayer.append(el);
    el.animate(
      [
        { transform: `translate(-50%, -50%) scale(${size * 0.7})`, opacity: 1 },
        { transform: `translate(-50%, -58%) scale(${size * 1.05})`, opacity: 0.75, offset: 0.4 },
        { transform: `translate(-50%, -65%) scale(${size * 1.25})`, opacity: 0 },
      ],
      { duration: this.ms(460), easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
    ).onfinish = () => el.remove();
  }

  private area(x: number, y: number, color: string): void {
    const c = this.st.center(x, y);
    const size = this.st.cell * 3;
    const el = h('div', { class: 'areafx' });
    el.style.left = `${c.x - size / 2}px`;
    el.style.top = `${c.y - size / 2}px`;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.background = `radial-gradient(circle, ${color}cc, ${color}55 55%, transparent 72%)`;
    this.st.fxLayer.append(el);
    this.anim(
      el,
      [
        { transform: 'scale(0.5)', opacity: 0.2 },
        { transform: 'scale(1)', opacity: 1, offset: 0.35 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration: this.ms(560), easing: 'ease-out' },
      'fx',
    ).onfinish = () => el.remove();
  }

  async play(events: GameEvent[]): Promise<void> {
    this.blow = null;
    this.st.boardEl.style.setProperty('--hold', `${this.ms(HOLD)}ms`);
    for (let i = 0; i < events.length && !this.stopped; i++) {
      await this.one(events[i], events[i + 1]);
    }
  }

  private async one(e: GameEvent, next?: GameEvent): Promise<void> {
    const st = this.st;
    switch (e.t) {
      case 'deploy': {
        const el = st.placeUnit(e.unit, e.x, e.y);
        // Cae a plomo, pisa y se asienta: el polvo y el golpe suenan al tocar la losa.
        el?.querySelector<HTMLElement>('.body')?.animate(
          this.calm
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                { transform: 'translateY(-60%)', opacity: 0 },
                { transform: 'translateY(-46%)', opacity: 1, offset: 0.24, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)' },
                { transform: 'translateY(0) scale(1.03, 0.95)', offset: 0.5 },
                { transform: 'translateY(0) scale(1.03, 0.95)', offset: 0.66, easing: 'ease-out' },
                { transform: 'translateY(0) scale(1)', opacity: 1 },
              ],
          { duration: this.ms(340) },
        );
        el?.querySelector<HTMLElement>('.ped')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: this.ms(150), easing: 'ease-out' });
        window.setTimeout(() => {
          this.sfx('deploy');
          this.dust(e.x, e.y, 1.6);
          this.chips(e.x, e.y, 6, STONE, 0.45);
          this.shake(2);
        }, this.ms(170));
        await this.wait(380);
        break;
      }
      case 'move': {
        const el = st.unitEl(e.unit);
        if (el) await this.moveAlong(el, e.path);
        const end = e.path[e.path.length - 1];
        if (!['plain', 'deploy'].includes(cellAt(st.boardEl.dataset.map!, end.x, end.y).kind)) this.sfx('rune');
        break;
      }
      case 'stomp': {
        const v = st.unitEl(e.victim);
        this.sfx('stomp');
        const flat = v?.querySelector<HTMLElement>('.body');
        if (flat) this.anim(flat, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(6%)', opacity: 0 }], { duration: this.ms(200), fill: 'forwards' });
        this.dust(e.x, e.y, 1.5);
        this.chips(e.x, e.y, 6, STONE, 0.5);
        this.shake(2);
        this.float(e.x, e.y, '', 'info', 0, 0, IC.spark);
        await this.wait(260);
        st.removeUnitEl(e.victim);
        break;
      }
      case 'attack': {
        const el = st.unitEl(e.unit);
        // Mira a lo que apunta y pone cara de atacar; al terminar vuelve a mirar al rival.
        st.aim(e.unit, e.from, e.to);
        const magic = MAGIC.includes(e.style);
        this.posed(e.unit, magic ? 'cast' : 'attack', 620);
        const heavy = e.style === 'quake' || e.style === 'mortar';
        const mends = next?.t === 'heal' || next?.t === 'revive';
        const melee = MELEE.includes(e.style);
        const k = st.cell;
        const d = this.dir(e.from, e.to);
        this.blow = { from: e.from, to: e.to, px: heavy ? 4 : melee ? 3 : 2, glow: magic ? GLOW[e.style as keyof typeof GLOW] : undefined };
        if (e.style === 'quake') {
          // Se alza y descarga contra el suelo.
          await this.strike(el, { x: 0, y: -k * 0.16 }, { x: 0, y: k * 0.05 });
          this.sfx(e.style);
          this.dust(e.from.x, e.from.y, 2.6);
          this.chips(e.from.x, e.from.y, 10, STONE, 0.8);
        } else if (melee) {
          // El filo se oye al salir; el cuerpo del golpe, en el contacto.
          window.setTimeout(() => {
            this.sfx(e.style);
            this.trail(e.to, d, TRAIL[e.style as 'slash' | 'bite']);
          }, this.ms(REACH - 30));
          await this.strike(el, { x: -d.x * k * 0.32, y: -d.y * k * 0.32 }, { x: d.x * k * 0.55, y: d.y * k * 0.55 }, true);
        } else {
          // Afianza, suelta y encaja el culatazo.
          // O se alza y suelta el conjuro.
          if (magic) this.charge(e.from, d, mends ? '#7dffa8' : GLOW[e.style as keyof typeof GLOW]);
          if (magic) await this.strike(el, { x: -d.x * k * 0.12, y: k * 0.04 }, { x: d.x * k * 0.14, y: -k * 0.04 });
          else {
            const shot = this.strike(el, { x: d.x * k * 0.1, y: d.y * k * 0.1 }, { x: -d.x * k * 0.26, y: -d.y * k * 0.26 });
            if (e.style === 'bullet') window.setTimeout(() => this.muzzle(e.from, d), this.ms(REACH - 30));
            await shot;
          }
          this.sfx(e.style);
          await this.projectile(e.style, e.from, e.to, mends);
        }
        break;
      }
      case 'damage': {
        const isUnit = e.target.kind === 'unit';
        const el = isUnit ? st.unitEl(e.target.id) : st.crystalEl(e.target.id);
        const cls = e.kind === 'mag' ? 'dmg mag' : e.kind === 'poison' ? 'dmg mag' : 'dmg';
        // Sin golpe de por medio (veneno, erosión) solo acusa el peso.
        const d = this.away(e, { x: 0, y: 0.3 });
        this.recoil(el, d, isUnit ? 0.24 : 0.05);
        this.spark(e.x, e.y, d, e.kind === 'poison' ? '#d7b3ff' : (this.blow?.glow ?? (e.kind === 'mag' ? '#d7b3ff' : '#ffffff')), 1.7, isUnit ? el?.querySelector('.pup') : null);
        if (this.blow?.px) {
          this.shake(isUnit ? this.blow.px : 4, d, 150, HOLD);
          this.chips(e.x, e.y, 5, STONE, 0.45, d);
          this.blow.px = 0;
        }
        const num = this.float(e.x, e.y, `−${e.amount}`, cls, 0, 0, '', 750);
        if (isUnit) this.nums.set(e.target.id, num);
        this.sfx(!isUnit ? 'crystalHit' : e.kind === 'poison' ? 'sting' : 'hit');
        if (isUnit) {
          const id = e.target.id;
          this.posed(id, 'hurt', 420);
          st.updateUnit(id, { hp: e.hp, maxHp: e.maxHp });
        } else if (next?.t !== 'crystalBreak') st.updateCrystal(e.target.id, e.hp, e.maxHp);
        // Tras la pausa, lo que provoca el golpe (caer, salir empujado, romperse) no espera a que termine el retroceso.
        await this.wait(HOLD + (next && ['damage', 'chain', 'ko', 'push', 'crystalBreak'].includes(next.t) ? 40 : 210));
        break;
      }
      case 'heal': {
        const el = e.target.kind === 'unit' ? st.unitEl(e.target.id) : st.crystalEl(e.target.id);
        this.glow(el);
        this.burst(e.x, e.y, '#7dffa8', 1.1, 380);
        this.float(e.x, e.y, `+${e.amount}`, 'heal');
        this.sfx('heal');
        if (e.target.kind === 'unit') st.updateUnit(e.target.id, { hp: e.hp, maxHp: e.maxHp });
        else st.updateCrystal(e.target.id, e.hp, e.maxHp);
        await this.wait(next && next.t === 'heal' ? 90 : 240);
        break;
      }
      case 'revive': {
        st.updateUnit(e.unit, { ko: false, hp: e.hp, maxHp: e.maxHp });
        this.glow(st.unitEl(e.unit));
        this.burst(e.x, e.y, '#ffe066', 1.3, 420);
        this.float(e.x, e.y, '', 'heal', 0, 0, IC.heart);
        this.sfx('revive');
        this.posed(e.unit, 'cheer', 700);
        await this.wait(420);
        break;
      }
      case 'ko': {
        st.pose(e.unit, null);
        st.updateUnit(e.unit, { ko: true, hp: 0 });
        // El polvo salta cuando el cuerpo llega al suelo (la caída es de puppets.css: dura igual en «Rápido»).
        window.setTimeout(() => {
          this.dust(e.x, e.y, 1.6);
          this.chips(e.x, e.y, 5, STONE, 0.4);
        }, 180);
        this.float(e.x, e.y, '', 'ko', 120, -this.st.cell * 0.2, IC.skull);
        this.sfx('ko');
        await this.wait(300);
        break;
      }
      case 'push': {
        const el = st.unitEl(e.unit);
        // Un trueque son dos empujones cruzados: tras el golpe, uno salta por encima y el otro pasa por debajo, y suena una sola vez.
        const crossed = next?.t === 'push' && next.to.x === e.from.x && next.to.y === e.from.y;
        const swap = crossed || this.crossing;
        this.crossing = crossed;
        if (crossed) await this.wait(170);
        if (!crossed) this.sfx('push');
        if (el) {
          const to = this.st.stand(e.to.x, e.to.y);
          const from = el.style.transform;
          const slide = swap ? { duration: this.ms(400), easing: 'ease-in-out' } : { duration: this.ms(170), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
          const over = `${st.stand((e.from.x + e.to.x) / 2, (e.from.y + e.to.y) / 2)} translateY(${-st.cell * (crossed ? 1 : 0)}px) scale(${crossed ? 1.08 : 0.8})`;
          this.anim(el, swap ? [{ transform: from }, { transform: over }, { transform: to }] : [{ transform: from }, { transform: to }], slide, 'move');
          if (swap) window.setTimeout(() => this.dust(e.to.x, e.to.y, 1.3), this.ms(380));
          st.setPos(el, e.to.x, e.to.y);
          const num = this.nums.get(e.unit);
          if (num) {
            const a = st.center(e.from.x, e.from.y);
            const b = st.center(e.to.x, e.to.y);
            num.style.translate = `${b.x - a.x}px ${b.y - a.y}px`;
            if (!this.calm) num.animate([{ translate: '0 0' }, { translate: num.style.translate }], slide);
          }
          if (!crossed) await this.wait(swap ? 420 : 170);
        }
        break;
      }
      case 'chain':
        this.lightning(e.from, e.to);
        this.sfx('chain');
        await this.wait(110);
        break;
      case 'crystalBreak': {
        st.updateCrystal(e.crystal, 0, 1);
        const d = this.away(e, { x: 0, y: 1 });
        this.spark(e.x, e.y, { x: 0, y: 0 }, '#ffffff', 2.2);
        this.chips(e.x, e.y, 16, [TEAM_COLORS[e.owner], TEAM_COLORS[e.owner], STONE[0]], 1.2, { x: d.x * 0.5, y: d.y * 0.5 });
        this.dust(e.x, e.y, 2);
        this.shake(7, d, 240);
        this.sfx('crystalBreak');
        await this.wait(650);
        break;
      }
      case 'equip': {
        const c = st.center(e.x, e.y);
        const icon = h('div', { class: 'proj', html: itemSVG(e.item) });
        icon.style.width = icon.style.height = `${this.st.cell * 0.5}px`;
        icon.style.margin = `${-this.st.cell * 0.25}px`;
        icon.style.borderRadius = '0';
        st.fxLayer.append(icon);
        this.sfx('equip');
        await this.anim(
          icon,
          [
            { transform: `translate(${c.x}px, ${c.y - this.st.cell * 0.9}px)`, opacity: 0 },
            { transform: `translate(${c.x}px, ${c.y - this.st.cell * 0.6}px)`, opacity: 1, offset: 0.4 },
            { transform: `translate(${c.x}px, ${c.y}px) scale(0.6)`, opacity: 0.2 },
          ],
          { duration: this.ms(420), easing: 'ease-in' },
          'fx',
        ).finished.catch(() => undefined);
        icon.remove();
        this.glow(st.unitEl(e.unit));
        st.refreshDecor(e.unit);
        await this.wait(160);
        break;
      }
      case 'aoe': {
        const def = itemDef(e.item);
        const color = def.faction === 'alba' ? '#ff7b2e' : def.faction === 'marea' ? '#4fd1e8' : def.faction === 'forja' ? '#ffb347' : def.faction === 'teatro' ? '#e58abb' : '#c58cff';
        this.area(e.x, e.y, color);
        this.sfx('aoe');
        this.blow = { from: e, to: e, px: 0 };
        if (def.aoe?.dmgType === 'phys' || def.faction === 'alba') this.shake(4);
        await this.wait(330);
        break;
      }
      case 'remove': {
        const el = st.unitEl(e.unit);
        if (e.reason === 'smash' || e.reason === 'stomp') {
          this.sfx('stomp');
          this.dust(e.x, e.y, 1.5);
          this.chips(e.x, e.y, 6, STONE, 0.5);
          this.float(e.x, e.y, '', 'info', 0, 0, IC.spark);
        } else this.sfx('expire');
        const gone = el?.querySelector<HTMLElement>('.body');
        if (gone) this.anim(gone, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.95)' }], { duration: this.ms(320), fill: 'forwards' });
        await this.wait(e.reason === 'expired' ? 200 : 260);
        st.removeUnitEl(e.unit);
        break;
      }
      case 'status':
        this.float(e.x, e.y, '', 'info', 200, this.st.cell * 0.3, STATUS_ICONS[e.status]);
        this.sfx(`status-${e.status}`);
        st.refreshDecor(e.unit);
        await this.wait(120);
        break;
      case 'refund':
        this.float(e.x, e.y, '+1', 'heal', 250, -this.st.cell * 0.3, IC.gem);
        this.sfx('refund');
        await this.wait(260);
        break;
      case 'erosion':
        this.sfx('erosion');
        await this.wait(200);
        break;
      case 'discard':
        this.sfx('discard');
        await this.wait(120);
        break;
      case 'win':
        // Nadie se queda a medio gesto, y ningún aviso pendiente apaga la celebración.
        for (const [id, t] of this.rest) {
          clearTimeout(t);
          st.pose(id, null);
        }
        st.cheer(e.player);
        break;
      case 'draw':
        this.sfx('draw');
        break;
      // Mudo a propósito: el cambio de turno lo anuncia el rótulo, y el final, la pantalla del resultado.
      case 'turn':
        break;
    }
  }
}

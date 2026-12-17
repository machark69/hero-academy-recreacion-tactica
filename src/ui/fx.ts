// Reproduce los eventos del motor como animaciones sobre el tablero.
import type { AttackStyle, GameEvent } from '../engine';
import { itemDef } from '../engine';
import { audio, type Sfx } from './audio';
import { itemSVG, PALETTES, TEAM_COLORS } from './art';
import { h, sleep } from './dom';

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
  refreshDecor(id: number): void;
  removeUnitEl(id: number): void;
}

const MELEE: AttackStyle[] = ['slash', 'bite', 'quake'];

const STATUS_TEXT = { weak: 'Debilitado', poison: 'Envenenado', shell: 'Concha', scroll: 'Pergamino' } as const;

/** Preferencia del sistema «reducir movimiento»: sin sacudidas ni lluvias de partículas. */
const reducedMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export class Fx {
  constructor(private st: Stage) {}

  private get calm(): boolean {
    return !!reducedMotion?.matches;
  }

  private ms(v: number): number {
    return Math.max(16, Math.round(v * this.st.speed));
  }

  private wait(v: number): Promise<void> {
    return sleep(this.ms(v));
  }

  private sfx(name: Sfx): void {
    audio.play(name);
  }

  private posFromTransform(el: HTMLElement): string {
    return el.style.transform;
  }

  private translateFor(x: number, y: number): string {
    const c = this.st.center(x, y);
    const half = this.st.cell / 2;
    return `translate(${c.x - half}px, ${c.y - half}px)`;
  }

  /** Texto flotante (daño, curación, estados). */
  float(x: number, y: number, text: string, cls: string, delay = 0, dy = 0): void {
    const c = this.st.center(x, y);
    const el = h('div', { class: `float ${cls}` }, text);
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y - this.st.cell * 0.15 + dy}px`;
    this.st.fxLayer.append(el);
    const rise = this.st.cell * 0.55;
    const anim = el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, -80%) scale(1.15)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -90%) scale(1)', opacity: 1, offset: 0.6 },
        { transform: `translate(-50%, calc(-90% - ${rise}px)) scale(0.95)`, opacity: 0 },
      ],
      { duration: this.ms(1100), delay: this.ms(delay), easing: 'ease-out', fill: 'backwards' },
    );
    anim.onfinish = () => el.remove();
  }

  private burst(x: number, y: number, color: string, scale = 1.4, dur = 420): void {
    const c = this.st.center(x, y);
    const el = h('div', { class: 'burst' });
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
    el.style.boxShadow = `0 0 0 4px ${color}, 0 0 24px 6px ${color}`;
    this.st.fxLayer.append(el);
    el.animate(
      [
        { transform: 'scale(0.3)', opacity: 1 },
        { transform: `scale(${scale})`, opacity: 0 },
      ],
      { duration: this.ms(dur), easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }

  private flash(el: HTMLElement | undefined, color: string): void {
    const body = el?.querySelector<HTMLElement>('.body');
    if (!body) return;
    body.animate(
      [
        { filter: `brightness(2.2) drop-shadow(0 0 8px ${color})`, transform: 'translateX(0)' },
        { transform: 'translateX(-6%)', offset: 0.25 },
        { transform: 'translateX(5%)', offset: 0.5 },
        { transform: 'translateX(-3%)', offset: 0.75 },
        { filter: 'none', transform: 'translateX(0)' },
      ],
      { duration: this.ms(300), easing: 'ease-out' },
    );
  }

  private glow(el: HTMLElement | undefined, color: string): void {
    const body = el?.querySelector<HTMLElement>('.body');
    body?.animate([{ filter: `brightness(1.6) drop-shadow(0 0 10px ${color})` }, { filter: 'none' }], { duration: this.ms(600), easing: 'ease-out' });
  }

  shakeBoard(strength = 1): void {
    if (this.calm) return;
    const k = strength;
    this.st.boardEl.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: `translate(${-6 * k}px, ${3 * k}px)` },
        { transform: `translate(${6 * k}px, ${-3 * k}px)` },
        { transform: `translate(${-4 * k}px, ${2 * k}px)` },
        { transform: `translate(${3 * k}px, 0)` },
        { transform: 'translate(0,0)' },
      ],
      { duration: this.ms(380), easing: 'ease-out' },
    );
  }

  /** Recorre el camino casilla a casilla; un tramo de más de una casilla es un salto por encima de lo que haya. */
  private async moveAlong(el: HTMLElement, path: { x: number; y: number }[]): Promise<void> {
    let from = this.posFromTransform(el);
    const half = this.st.cell / 2;
    for (let i = 1; i < path.length; i++) {
      const a0 = path[i - 1];
      const b0 = path[i];
      const span = Math.abs(b0.x - a0.x) + Math.abs(b0.y - a0.y);
      const to = this.translateFor(b0.x, b0.y);
      this.sfx('step');
      let frames: Keyframe[];
      if (span > 1) {
        const ca = this.st.center(a0.x, a0.y);
        const cb = this.st.center(b0.x, b0.y);
        const lift = this.st.cell * (0.45 + span * 0.12);
        frames = [
          { transform: from },
          { transform: `translate(${(ca.x + cb.x) / 2 - half}px, ${(ca.y + cb.y) / 2 - half - lift}px) scale(1.08)`, offset: 0.5 },
          { transform: to },
        ];
      } else {
        frames = [
          { transform: from },
          { transform: `${from} translateY(-${this.st.cell * 0.12}px)`, offset: 0.4 },
          { transform: to },
        ];
      }
      const a = el.animate(frames, { duration: this.ms(span > 1 ? 150 + span * 70 : 130), easing: 'ease-in-out' });
      el.style.transform = to;
      await a.finished.catch(() => undefined);
      from = to;
    }
  }

  private async projectile(style: AttackStyle, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
    const a = this.st.center(from.x, from.y);
    const b = this.st.center(to.x, to.y);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) / this.st.cell;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const el = h('div', { class: `proj ${style}` });
    this.st.fxLayer.append(el);
    const dur = this.ms(110 + d * 70);
    const rot = ['arrow', 'harpoon', 'bullet'].includes(style) ? ` rotate(${ang}deg)` : '';
    let frames: Keyframe[];
    if (style === 'mortar') {
      const lift = this.st.cell * (0.8 + d * 0.25);
      frames = [
        { transform: `translate(${a.x}px, ${a.y}px) scale(0.8)` },
        { transform: `translate(${a.x + dx / 2}px, ${a.y + dy / 2 - lift}px) scale(1.3)`, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) scale(0.9)` },
      ];
    } else {
      frames = [{ transform: `translate(${a.x}px, ${a.y}px)${rot}` }, { transform: `translate(${b.x}px, ${b.y}px)${rot}` }];
    }
    const anim = el.animate(frames, { duration: style === 'mortar' ? dur * 1.6 : dur, easing: style === 'mortar' ? 'ease-in-out' : 'linear' });
    await anim.finished.catch(() => undefined);
    el.remove();
    if (style === 'mortar') {
      this.burst(to.x, to.y, '#ffb347', 2.2, 380);
      this.shakeBoard(0.5);
    }
  }

  private async lunge(el: HTMLElement | undefined, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
    const body = el?.querySelector<HTMLElement>('.body');
    if (!body) return;
    const a = this.st.center(from.x, from.y);
    const b = this.st.center(to.x, to.y);
    const k = 0.42;
    const tx = (b.x - a.x) * k;
    const ty = (b.y - a.y) * k;
    const anim = body.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: `translate(${-tx * 0.15}px, ${-ty * 0.15}px)`, offset: 0.25 },
        { transform: `translate(${tx}px, ${ty}px) scale(1.08)`, offset: 0.6 },
        { transform: 'translate(0,0)' },
      ],
      { duration: this.ms(300), easing: 'ease-in-out' },
    );
    await sleep(this.ms(180));
    void anim;
  }

  private lightning(from: { x: number; y: number }, to: { x: number; y: number }, color = '#9fd8ff'): void {
    const a = this.st.center(from.x, from.y);
    const b = this.st.center(to.x, to.y);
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
    wrap.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round" opacity="0.45"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    this.st.fxLayer.append(wrap);
    wrap.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: this.ms(380) }).onfinish = () => wrap.remove();
  }

  private shards(x: number, y: number, color: string): void {
    if (this.calm) return;
    const c = this.st.center(x, y);
    for (let i = 0; i < 16; i++) {
      const s = h('div', { class: 'shard' });
      s.style.background = i % 3 === 0 ? '#ffffff' : color;
      s.style.left = `${c.x}px`;
      s.style.top = `${c.y}px`;
      this.st.fxLayer.append(s);
      const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const dist = this.st.cell * (0.8 + Math.random() * 1.1);
      s.animate(
        [
          { transform: 'translate(-50%, -50%) rotate(0deg) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist + this.st.cell * 0.4}px)) rotate(${Math.random() * 540 - 270}deg) scale(0.6)`, opacity: 0 },
        ],
        { duration: this.ms(800 + Math.random() * 300), easing: 'cubic-bezier(.2,.7,.4,1)' },
      ).onfinish = () => s.remove();
    }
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
    el.animate(
      [
        { transform: 'scale(0.2) rotate(-20deg)', opacity: 0.2 },
        { transform: 'scale(1.05) rotate(0deg)', opacity: 1, offset: 0.4 },
        { transform: 'scale(1.15)', opacity: 0 },
      ],
      { duration: this.ms(650), easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }

  async play(events: GameEvent[]): Promise<void> {
    for (let i = 0; i < events.length; i++) {
      await this.one(events[i], events[i + 1]);
    }
  }

  private async one(e: GameEvent, next?: GameEvent): Promise<void> {
    const st = this.st;
    switch (e.t) {
      case 'deploy': {
        const el = st.placeUnit(e.unit, e.x, e.y);
        this.sfx('deploy');
        el?.querySelector<HTMLElement>('.body')?.animate(
          [
            { transform: 'translateY(-40%) scale(1.35)', opacity: 0 },
            { transform: 'translateY(4%) scale(0.95)', opacity: 1, offset: 0.7 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: this.ms(340), easing: 'ease-out' },
        );
        this.burst(e.x, e.y, TEAM_COLORS[e.owner], 1.3);
        await this.wait(300);
        break;
      }
      case 'move': {
        const el = st.unitEl(e.unit);
        if (el) await this.moveAlong(el, e.path);
        break;
      }
      case 'stomp': {
        const v = st.unitEl(e.victim);
        this.sfx('stomp');
        v?.querySelector<HTMLElement>('.body')?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.3,0.2)', opacity: 0 }], { duration: this.ms(260), fill: 'forwards' });
        this.burst(e.x, e.y, '#ffb347', 1.6);
        this.float(e.x, e.y, '¡Pisotón!', 'info');
        await this.wait(260);
        st.removeUnitEl(e.victim);
        break;
      }
      case 'attack': {
        const el = st.unitEl(e.unit);
        this.sfx(e.style);
        if (e.style === 'quake') {
          this.burst(e.from.x, e.from.y, '#ffb347', 3.2, 520);
          this.shakeBoard(1);
          await this.lunge(el, e.from, e.from);
        } else if (MELEE.includes(e.style)) {
          await this.lunge(el, e.from, e.to);
        } else {
          this.glow(el, '#ffffff');
          await this.projectile(e.style, e.from, e.to);
        }
        break;
      }
      case 'damage': {
        const isUnit = e.target.kind === 'unit';
        const el = isUnit ? st.unitEl(e.target.id) : st.crystalEl(e.target.id);
        const cls = e.kind === 'mag' ? 'dmg mag' : e.kind === 'poison' ? 'dmg mag' : 'dmg';
        this.flash(el, e.kind === 'mag' ? '#c58cff' : '#ff4040');
        this.float(e.x, e.y, `−${e.amount}`, cls);
        this.sfx(isUnit ? 'hit' : 'crystalHit');
        if (isUnit) st.updateUnit(e.target.id, { hp: e.hp, maxHp: e.maxHp });
        else st.updateCrystal(e.target.id, e.hp, e.maxHp);
        await this.wait(next && (next.t === 'damage' || next.t === 'chain') ? 90 : 220);
        break;
      }
      case 'heal': {
        const el = e.target.kind === 'unit' ? st.unitEl(e.target.id) : st.crystalEl(e.target.id);
        this.glow(el, '#7dffa8');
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
        this.glow(st.unitEl(e.unit), '#ffe066');
        this.burst(e.x, e.y, '#ffe066', 1.7, 560);
        this.float(e.x, e.y, '¡En pie!', 'heal');
        this.sfx('revive');
        await this.wait(420);
        break;
      }
      case 'ko': {
        st.updateUnit(e.unit, { ko: true, hp: 0 });
        this.float(e.x, e.y, 'KO', 'ko', 120, -this.st.cell * 0.2);
        this.sfx('ko');
        await this.wait(300);
        break;
      }
      case 'push': {
        const el = st.unitEl(e.unit);
        if (el) {
          const to = this.translateFor(e.to.x, e.to.y);
          const from = el.style.transform;
          el.animate([{ transform: from }, { transform: to }], { duration: this.ms(170), easing: 'cubic-bezier(.2,.9,.3,1.2)' });
          el.style.transform = to;
          await this.wait(170);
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
        this.shards(e.x, e.y, TEAM_COLORS[e.owner]);
        this.burst(e.x, e.y, TEAM_COLORS[e.owner], 3, 700);
        this.shakeBoard(1.6);
        this.sfx('crystalBreak');
        this.float(e.x, e.y, '¡Cristal roto!', 'ko', 150);
        await this.wait(750);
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
        await icon
          .animate(
            [
              { transform: `translate(${c.x}px, ${c.y - this.st.cell * 0.9}px) scale(1.4)`, opacity: 0 },
              { transform: `translate(${c.x}px, ${c.y - this.st.cell * 0.6}px) scale(1.3)`, opacity: 1, offset: 0.4 },
              { transform: `translate(${c.x}px, ${c.y}px) scale(0.4)`, opacity: 0.2 },
            ],
            { duration: this.ms(420), easing: 'ease-in' },
          )
          .finished.catch(() => undefined);
        icon.remove();
        this.glow(st.unitEl(e.unit), '#ffe066');
        st.refreshDecor(e.unit);
        this.float(e.x, e.y, itemDef(e.item).name, 'info');
        await this.wait(160);
        break;
      }
      case 'aoe': {
        const def = itemDef(e.item);
        const pal = PALETTES[def.faction];
        const color = def.faction === 'alba' ? '#ff7b2e' : def.faction === 'marea' ? '#4fd1e8' : def.faction === 'forja' ? '#ffb347' : '#c58cff';
        void pal;
        this.area(e.x, e.y, color);
        this.sfx('aoe');
        if (def.aoe?.dmgType === 'phys' || def.faction === 'alba') this.shakeBoard(0.7);
        await this.wait(330);
        break;
      }
      case 'remove': {
        const el = st.unitEl(e.unit);
        if (e.reason === 'smash' || e.reason === 'stomp') {
          this.sfx('stomp');
          this.burst(e.x, e.y, '#ffb347', 1.4);
          this.float(e.x, e.y, e.reason === 'smash' ? '¡Destrozado!' : '¡Pisotón!', 'info');
        }
        el?.querySelector<HTMLElement>('.body')?.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.4) rotate(30deg)' }], { duration: this.ms(320), fill: 'forwards' });
        await this.wait(e.reason === 'expired' ? 200 : 260);
        st.removeUnitEl(e.unit);
        break;
      }
      case 'status':
        this.float(e.x, e.y, STATUS_TEXT[e.status], 'info', 200, this.st.cell * 0.3);
        this.sfx('status');
        st.refreshDecor(e.unit);
        await this.wait(120);
        break;
      case 'refund':
        this.float(e.x, e.y, '+1 acción', 'heal', 250, -this.st.cell * 0.3);
        this.sfx('refund');
        await this.wait(260);
        break;
      case 'erosion':
        await this.wait(200);
        break;
      case 'discard':
        this.sfx('discard');
        await this.wait(120);
        break;
      case 'turn':
      case 'draw':
      case 'win':
        break;
    }
  }
}

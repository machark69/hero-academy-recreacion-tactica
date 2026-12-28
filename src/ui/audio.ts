// La mesa de sonido: dos canales, música y efectos, sobre Web Audio. Todo se sintetiza, sin archivos.
// Los instrumentos y la partitura (`music.ts`) pesan y no hacen falta para pintar el menú: se cargan aparte.
import { MOOD, type Mood } from './mood';
import type { Music } from './music';
import type { Settings } from './storage';
import type { Desk } from './synth';

export type Sfx =
  | 'click' | 'select' | 'deny' | 'undo' | 'open' | 'close' | 'page' | 'on' | 'off' | 'sure' | 'hint'
  | 'sign-alba' | 'sign-marea' | 'sign-forja' | 'sign-espinas' | 'sign-teatro'
  | 'start' | 'turn' | 'rival' | 'intent' | 'spent' | 'danger' | 'draw' | 'discard' | 'refund'
  | 'equip' | 'status-weak' | 'status-poison' | 'status-shell' | 'status-scroll' | 'rune'
  | 'step' | 'push' | 'deploy' | 'stomp' | 'ko' | 'expire'
  | 'slash' | 'arrow' | 'bolt' | 'chain' | 'mortar' | 'bullet' | 'knife' | 'harpoon' | 'quake' | 'bite' | 'spore' | 'wave' | 'aoe' | 'hit' | 'sting'
  | 'crystalHit' | 'crystalBreak' | 'erosion' | 'heal' | 'revive' | 'victory' | 'defeat';

/** Los que apartan la música: a qué volumen la dejan y cuántos segundos. */
const DUCK: Partial<Record<Sfx, [number, number]>> = {
  crystalBreak: [0.04, 2],
  crystalHit: [0.45, 0.3], hit: [0.6, 0.15], ko: [0.5, 0.35], aoe: [0.5, 0.3], quake: [0.5, 0.3], mortar: [0.5, 0.3], danger: [0.4, 0.6], turn: [0.6, 0.3],
};

/** Segundos sin tocar nada hasta que se duerme todo el audio, que también gasta batería. */
const REST = 120;

/** La música es fondo: a igual volumen elegido, bastante por debajo de los efectos. */
const BED = 0.55;

type Levels = Pick<Settings, 'sound' | 'volume' | 'music' | 'musicVolume'>;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private desk: Desk | null = null;
  private fx: GainNode | null = null;
  private band: GainNode | null = null;
  private kit: typeof import('./music') | null = null;
  private loading = false;
  private music: Music | null = null;
  private mood: Mood = MOOD;
  private st: Levels = { sound: true, volume: 0.7, music: true, musicVolume: 0.6 };
  /** Último toque o suceso, en ms: tras un buen rato sin nada, la música calla. */
  private touched = 0;
  /** Cuándo sonó cada efecto: dos iguales a la vez solo suman ruido. */
  private last = new Map<Sfx, number>();
  /** Cuántos efectos se han pedido (ver `listen`). */
  private asked = 0;

  private get on(): boolean {
    return this.st.sound || this.st.music;
  }

  /** Trae los instrumentos. Si falla (sin conexión y sin instalar), el juego sigue mudo y lo reintenta al siguiente toque. */
  load(): void {
    if (this.kit || this.loading || !this.on) return;
    this.loading = true;
    import('./music')
      .then((k) => {
        this.kit = k;
        this.wire();
      })
      .catch(() => undefined)
      .finally(() => (this.loading = false));
  }

  /**
   * Debe llamarse tras un gesto del usuario (requisito de los navegadores). `listen` lo hace en cada toque: además de crear
   * el contexto la primera vez, lo reanuda si el sistema lo pausó (en iOS queda «interrumpido» tras una llamada,
   * Siri o volver de segundo plano). Con todo apagado no crea nada, para no quitarle el audio a otra app.
   */
  unlock(): void {
    this.touched = performance.now();
    if (!this.on) return;
    this.load();
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      // Sonido «ambiente»: se mezcla con la música del jugador y respeta el interruptor de silencio (Safari 16.4+).
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
      this.ctx = new Ctor();
      this.wire();
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
  }

  /** Conecta la mesa en cuanto están el contexto y los instrumentos, y la deja como digan los ajustes. */
  private wire(): void {
    const { ctx, kit } = this;
    if (!ctx || !kit) return;
    if (!this.desk) {
      const master = kit.limiter(ctx);
      this.fx = ctx.createGain();
      this.band = ctx.createGain();
      this.fx.connect(master);
      this.band.connect(master);
      this.desk = { ctx, out: this.fx, noise: kit.noiseBuffer(ctx, 1.5) };
      const idle = () => (performance.now() - this.touched) / 1000;
      this.music = new kit.Music(ctx, this.band, idle);
      window.setInterval(() => ctx.state === 'running' && idle() > REST && this.sleep(), 5000);
    }
    this.fx!.gain.setTargetAtTime(this.st.sound ? this.st.volume : 0, ctx.currentTime, 0.01);
    this.band!.gain.setTargetAtTime(this.st.music ? this.st.musicVolume * BED : 0, ctx.currentTime, 0.05);
    if (this.st.music) {
      this.music!.start();
      this.music!.set(this.mood);
    } else this.music!.halt();
  }

  /** Aplica los ajustes. Con todo apagado se suspende el contexto y se libera la sesión de audio del sistema. */
  apply(st: Levels): void {
    this.st = { sound: st.sound, volume: st.volume, music: st.music, musicVolume: st.musicVolume };
    this.wire();
    if (!this.on) this.sleep();
    else if (this.ctx) this.unlock();
  }

  /** El juego no se ve o nadie lo toca: silencio de verdad, sin gastar batería. El siguiente toque lo despierta. */
  sleep(): void {
    // Sin mirar el estado: puede haber un `resume` en camino, y ganaría.
    void this.ctx?.suspend().catch(() => undefined);
  }

  /** Vuelve a verse el juego. Solo reanuda lo que ya sonaba: antes del primer toque no hay nada que despertar. */
  wake(): void {
    if (this.ctx) this.unlock();
  }

  /** Qué ambiente toca ahora. La música cambia de capas al empezar el compás siguiente. */
  feel(m: Partial<Mood>): void {
    this.mood = { ...this.mood, ...m };
    if (this.st.music) this.music?.set(this.mood);
  }

  /** Una muestra de música al cambiar su volumen. */
  encore(): void {
    if (this.st.music) this.music?.encore();
  }

  play(name: Sfx): void {
    this.asked++;
    this.touched = performance.now();
    if (!this.st.sound || !this.desk || !this.kit || document.hidden) return;
    if (this.touched - (this.last.get(name) ?? -1000) < 40) return;
    this.last.set(name, this.touched);
    if (this.ctx!.state === 'running') return this.fire(name);
    // Parado (una llamada, Siri, el reposo): suena al volver solo si es enseguida; si no, se juntarían todos de golpe.
    const t = this.touched;
    void this.ctx!.resume().then(() => performance.now() - t < 300 && this.fire(name)).catch(() => undefined);
  }

  private fire(name: Sfx): void {
    this.kit!.sfx(this.desk!, name, !this.st.music);
    const d = DUCK[name];
    if (d) this.music?.duck(...d);
  }

  /**
   * Cada toque despierta el audio antes de que nadie lo atienda, y un botón que no ha pedido ningún sonido suena a
   * «clic»: así ninguno se queda mudo. Con el dedo, apoyarlo no cuenta como gesto; levantarlo sí. Escape tampoco cuenta.
   */
  listen(): void {
    let before = 0;
    window.addEventListener('keydown', (e) => e.key !== 'Escape' && this.unlock(), true);
    window.addEventListener('click', () => {
      this.unlock();
      before = this.asked;
    }, true);
    window.addEventListener('click', (e) => {
      if (this.asked === before && e.target instanceof Element && e.target.closest('button, a')) this.play('click');
    });
  }
}

export const audio = new AudioEngine();

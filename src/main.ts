import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import './ui/styles.css';
import './ui/screens.css';
import './ui/game.css';
import './ui/puppets.css';
import './ui/world.css';

import { MAPS, FACTIONS, newGame } from './engine';
import { DIFFICULTIES } from './ai/levels';
import type { PlayerId } from './engine';
import { audio } from './ui/audio';
import { tooSoon } from './ui/dom';
import { GameView, type AppApi } from './ui/game';
import { guideGame } from './ui/guide';
import { confirmDialog, menuScreen, pickScreen, rulesScreen, settingsScreen, setupScreen, type SetupChoice } from './ui/screens';
import { watchVisibility } from './ui/world';
import {
  clearGame, getItem, loadGame, loadSettings, saveGame, saveSettings, setAsideGame, setItem, SAVE_VERSION, takeUnreadableNotice, type Mode, type SavedGame, type Settings,
} from './ui/storage';

/** Registro y racha sin pistas de una partida abierta. */
type Paused = Pick<GameView, 'log' | 'quiet' | 'hinted'>;

type ScreenName = 'menu' | 'pick' | 'setup' | 'rules' | 'settings' | 'game';

/** Las primeras partidas contra el rival son siempre en Aprendiz. */
const EASY_GAMES = 3;

class App implements AppApi {
  settings: Settings = loadSettings();
  private root = document.getElementById('app')!;
  private game: GameView | null = null;
  private lastSetup: Partial<SetupChoice> = {};
  /** Lo que la partida no guarda y espera mientras se leen las reglas; `null` si no hay ninguna a la que volver. */
  private paused: Paused | null = null;
  private screen: ScreenName = 'menu';
  /** El «atrás» en camino lo ha pedido `trap`, no el jugador. */
  private untrapping = false;
  private updateReady: (() => void) | null = null;
  /** Hay que avisar de una partida apartada: dura hasta que el jugador cambie de pantalla. */
  private unreadable = false;
  /** El último gesto fue una tecla: al cambiar de pantalla, el foco se lleva al botón principal. */
  private byKeyboard = false;
  /** Aún no se ha llevado el foco al botón principal de esta pantalla: solo se hace una vez, o Tab nunca pasaría de él. */
  private fresh = true;

  constructor() {
    audio.apply(this.settings);
    try {
      const raw = getItem('cristalia.setup.v1');
      const o = raw ? (JSON.parse(raw) as unknown) : null;
      if (o && typeof o === 'object') this.lastSetup = saneSetup(o as Record<string, unknown>);
    } catch {
      /* configuración ilegible: se ignora */
    }
  }

  saveSettings(): void {
    saveSettings(this.settings);
  }

  private show(el: HTMLElement, screen: ScreenName): void {
    if (this.game) {
      this.game.dispose();
      this.game = null;
    }
    // Avanzar entra por la derecha; volver, por la izquierda.
    const depth: Record<ScreenName, number> = { menu: 0, rules: 1, settings: 1, pick: 1, setup: 2, game: 3 };
    el.classList.add(depth[screen] >= depth[this.screen] ? 'fwd' : 'back');
    // La primera pantalla no se funde desde la nada (ver `.screen.boot`).
    if (this.root.querySelector('.splash')) el.classList.add('boot');
    this.root.replaceChildren(el);
    this.screen = screen;
    // La partida pone su propio ambiente; al mirar las reglas a medias, el suyo sigue de fondo.
    audio.feel(screen === 'game' ? { dim: false } : this.paused ? { dim: true } : { scene: 'menu', dim: false });
    if (screen !== 'menu') this.unreadable = false;
    this.trap();
    // Quien navega con el teclado sigue en el botón principal de la pantalla nueva.
    this.fresh = !this.byKeyboard;
    if (this.byKeyboard) this.primary()?.focus({ preventScroll: true });
  }

  /** El botón que toca ahora: el que late o, si no, el principal de la pantalla. */
  private primary(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>('.screen > :not(.overlay) [data-next], .screen > :not(.overlay) .btn.primary:not([disabled])');
  }

  /** Teclado fuera de la partida: Escape vuelve atrás y el primer Tab va al botón principal. */
  onKey = (e: KeyboardEvent): void => {
    this.byKeyboard = true;
    if (this.screen === 'game' || this.root.querySelector('.overlay')) return;
    if (e.key === 'Escape') {
      const back = this.root.querySelector<HTMLElement>('[data-act="back"]');
      if (!back) return;
      e.preventDefault();
      back.click();
    } else if (e.key === 'Tab' && !e.shiftKey && this.fresh && (document.activeElement === document.body || !document.activeElement)) {
      const p = this.primary();
      if (!p) return;
      this.fresh = false;
      e.preventDefault();
      p.focus();
    }
  };

  onPointer = (): void => {
    this.byKeyboard = false;
  };

  /**
   * Fuera del menú hay siempre una entrada de más en el historial, para que el botón «atrás» (Android, gesto, navegador)
   * vuelva dentro del juego. En el menú se quita: ahí «atrás» sale.
   */
  private trap(): void {
    const trapped = !!history.state?.cristalia;
    if (trapped === (this.screen !== 'menu') || this.untrapping) return;
    try {
      if (trapped) {
        this.untrapping = true;
        history.back();
      } else history.pushState({ cristalia: true }, '');
    } catch {
      /* historial no disponible (p. ej. un iframe restringido) */
    }
  }

  onBack = (): void => {
    if (this.untrapping) this.untrapping = false;
    else if (this.screen === 'game') this.game?.back();
    else {
      const dialog = this.root.querySelector('.overlay');
      if (dialog) dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      else this.root.querySelector<HTMLElement>('[data-act="back"]')?.click();
    }
    this.trap();
  };

  offerUpdate(apply: () => void): void {
    this.updateReady = apply;
    if (this.screen === 'menu') this.goMenu();
  }

  goMenu = (): void => {
    this.paused = null;
    const save = loadGame();
    if (takeUnreadableNotice()) this.unreadable = true;
    this.show(
      menuScreen({
        hasSave: !!save,
        first: !this.settings.guideDone,
        onUpdate: this.updateReady ?? undefined,
        notice: this.unreadable ? 'La partida guardada no se pudo abrir en esta versión y se ha apartado. Puedes empezar una nueva.' : undefined,
        onContinue: () => {
          audio.play('start');
          this.continueGame(true);
        },
        onPlay: () => this.pick('ai'),
        onLocal: () => this.pick('local'),
        onRules: () => this.openRules(),
        onSettings: () => this.openSettings(),
      }),
      'menu',
    );
  };

  /**
   * Elegir equipo: tocar a una capitana y «Empezar». Contra el rival, lo demás se elige solo;
   * con dos jugadores, después elige el equipo rojo.
   */
  private pick(mode: Mode, blue?: string): void {
    const team = blue ? 1 : 0;
    const last = this.lastSetup.factions?.[team];
    const shownAt = performance.now();
    this.show(
      pickScreen({
        team,
        first: mode === 'ai' && !this.settings.guideDone,
        next: mode === 'local' && !blue,
        initial: last && last !== 'random' && last !== blue ? last : FACTIONS.find((f) => f.id !== blue)!.id,
        onGo: (faction) => {
          // El «Empezar» de Rojo está donde el «Siguiente» de Azul: un doble toque elegiría por él.
          if (blue && tooSoon(shownAt)) return;
          if (mode === 'local' && !blue) return this.pick(mode, faction);
          const quick: SetupChoice = {
            mode,
            factions: blue ? [blue, faction] : [faction, 'random'],
            mapId: 'random',
            difficulty: this.settings.games < EASY_GAMES ? 'easy' : (this.lastSetup.difficulty ?? 'medium'),
            first: 'random',
          };
          void this.start(quick, 'pick');
        },
        onMore: (faction) => {
          this.lastSetup = { ...this.lastSetup, factions: blue ? [blue, faction] : [faction, this.lastSetup.factions?.[1] ?? 'random'] };
          this.setup(mode);
        },
        onBack: () => (blue ? this.pick(mode) : this.goMenu()),
      }),
      'pick',
    );
  }

  private setup(mode: Mode): void {
    this.show(
      setupScreen(
        mode,
        { ...this.lastSetup, mode },
        (c) => void this.start(c, 'setup'),
        () => this.pick(mode),
      ),
      'setup',
    );
  }

  private async start(c: SetupChoice, from: ScreenName): Promise<void> {
    if (loadGame()) {
      const ok = await confirmDialog(this.root, { title: '¿Empezar otra?', text: 'La partida guardada se borra.', ok: 'Empezar', cancel: 'Volver' });
      if (!ok || this.screen !== from) return;
    }
    // La elección rápida recuerda el equipo, pero no pisa el mapa ni el nivel elegidos en «más opciones».
    this.lastSetup = from === 'setup' ? c : { ...this.lastSetup, mode: c.mode, factions: [c.factions[0], this.lastSetup.factions?.[1] ?? 'random'] };
    setItem('cristalia.setup.v1', JSON.stringify(this.lastSetup));
    if (c.mode === 'ai') {
      this.settings.games++;
      this.saveSettings();
    }
    const pickFaction = (id: string, avoid?: string) => {
      if (id !== 'random') return id;
      const pool = FACTIONS.map((f) => f.id).filter((f) => f !== avoid);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    // La primera batalla es siempre la misma: equipo elegido, rival y tablero fijos, y tú empiezas.
    if (c.mode === 'ai' && !this.settings.guideDone && from === 'pick') {
      const state = guideGame(c.factions[0]);
      this.begin({ version: SAVE_VERSION, mode: 'ai', ai: [false, true], difficulty: 'easy', state, undo: [], revealed: false, savedAt: Date.now() });
      return;
    }
    const f0 = pickFaction(c.factions[0]);
    const f1 = pickFaction(c.factions[1], f0);
    const mapId = c.mapId === 'random' ? MAPS[Math.floor(Math.random() * MAPS.length)].id : c.mapId;
    const first: PlayerId = c.first === 'random' ? (Math.random() < 0.5 ? 0 : 1) : c.first;
    this.launch(c.mode, c.difficulty, [f0, f1], mapId, first);
  }

  private launch(mode: Mode, difficulty: SavedGame['difficulty'], factions: [string, string], mapId: string, first: PlayerId): void {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const state = newGame({ factions, mapId, seed, first, firstTurnAp: this.settings.firstTurnAp });
    this.begin({ version: SAVE_VERSION, mode, ai: mode === 'ai' ? [false, true] : [false, false], difficulty, state, undo: [], revealed: false, savedAt: Date.now() });
  }

  private begin(g: SavedGame): void {
    saveGame(g);
    audio.play('start');
    this.play(g, false);
  }

  private play(g: SavedGame, resumed: boolean, paused?: Paused): void {
    this.show(document.createElement('div'), 'game');
    this.root.replaceChildren();
    try {
      // Hasta terminar la primera batalla, la mano señala qué tocar.
      const view = new GameView(this, g, g.mode === 'ai' && !this.settings.guideDone);
      this.game = view;
      Object.assign(view, paused);
      view.mount(this.root);
    } catch (e) {
      // Una partida guardada que no se puede abrir no debe dejar la pantalla en blanco.
      console.error(e);
      this.game?.dispose();
      this.game = null;
      // Una partida empezada se aparta con aviso; una nueva no tiene nada que salvar y pisaría la copia anterior.
      if (resumed) setAsideGame();
      else clearGame();
      this.goMenu();
    }
  }

  /**
   * Reanuda la partida guardada. Desde el menú, en pasar-y-jugar, vuelve a mostrar la cortina: quien abre el juego
   * puede no ser el jugador del turno. Al volver de las reglas a mitad de turno no hace falta.
   */
  private continueGame(fromMenu: boolean, paused?: Paused): void {
    const g = loadGame();
    if (!g) return this.goMenu();
    if (fromMenu && g.mode === 'local') g.revealed = false;
    this.play(g, true, paused);
  }

  private leaveRules(): void {
    if (this.paused) this.continueGame(false, this.paused);
    else this.goMenu();
  }

  rematch = (prev: SavedGame): void => {
    const s = prev.state;
    this.launch(prev.mode, prev.difficulty, [s.players[0].faction, s.players[1].faction], s.mapId, Math.random() < 0.5 ? 0 : 1);
  };

  openRules = (): void => {
    this.paused = this.game && { log: this.game.log, quiet: this.game.quiet, hinted: this.game.hinted };
    this.show(rulesScreen(() => this.leaveRules()), 'rules');
  };

  private openSettings(): void {
    this.show(
      settingsScreen(
        this.settings,
        () => this.saveSettings(),
        loadGame() ? () => clearGame() : null,
        () => this.goMenu(),
      ),
      'settings',
    );
  }
}

/** La última preparación guardada solo se usa si sus valores siguen existiendo (una actualización puede quitarlos). */
function saneSetup(o: Record<string, unknown>): Partial<SetupChoice> {
  const out: Partial<SetupChoice> = {};
  const faction = (f: unknown) => f === 'random' || FACTIONS.some((x) => x.id === f);
  if (Array.isArray(o.factions) && o.factions.length === 2 && o.factions.every(faction)) out.factions = o.factions as [string, string];
  if (o.mapId === 'random' || MAPS.some((m) => m.id === o.mapId)) out.mapId = o.mapId as string;
  const diff = DIFFICULTIES.find((d) => d.id === o.difficulty);
  if (diff) out.difficulty = diff.id;
  if (o.first === 'random' || o.first === 0 || o.first === 1) out.first = o.first;
  return out;
}

const app = new App();
app.goMenu();
watchVisibility();
window.addEventListener('popstate', app.onBack);
window.addEventListener('keydown', app.onKey);
window.addEventListener('pointerdown', app.onPointer, { passive: true });

// Audio: se crea con el primer gesto y se reanuda en cada toque si el sistema lo pausó (llamadas, Siri, segundo plano).
// Con el dedo, el gesto que vale es levantarlo, no apoyarlo; y Escape no cuenta como gesto.
window.addEventListener('pointerup', () => audio.unlock(), { passive: true });
window.addEventListener('keydown', (e) => e.key !== 'Escape' && audio.unlock());
window.addEventListener('load', () => audio.load());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') audio.wake();
  else audio.sleep();
});
audio.fallback();
// Para `scripts/audit/sonido.mjs`: qué se oye en cada momento.
if (new URLSearchParams(location.search).has('e2e')) Object.assign(window, { __audio: audio });

// Service worker para jugar sin conexión (solo en la web de producción).
// Solo como página principal: dentro de un iframe (p. ej. un visor incrustado) no hay instalación ni service worker.
// En la app de tienda (build `native`) no hace falta: el juego va dentro de la app.
if ('serviceWorker' in navigator && import.meta.env.PROD && import.meta.env.MODE !== 'native' && window.self === window.top) {
  let reloadOnSwap = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloadOnSwap) return;
    reloadOnSwap = false;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        // Una versión nueva queda esperando: se ofrece en el menú y solo se activa si el jugador acepta
        // (la partida está guardada, así que recargar no pierde nada) o cuando vuelve a abrir el juego.
        const offer = (w: ServiceWorker | null) => {
          if (!w || !navigator.serviceWorker.controller) return;
          app.offerUpdate(() => {
            reloadOnSwap = true;
            w.postMessage('skip-waiting');
          });
        };
        offer(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w?.addEventListener('statechange', () => {
            if (w.state === 'installed') offer(w);
          });
        });
        // Una app instalada puede pasar días abierta: al volver a primer plano se buscan versiones nuevas.
        let lastCheck = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 30 * 60_000) return;
          lastCheck = Date.now();
          reg.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);
  });
}

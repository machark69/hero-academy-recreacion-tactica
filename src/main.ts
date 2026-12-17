import '@fontsource/cinzel/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './ui/styles.css';

import { MAPS, FACTIONS, newGame } from './engine';
import { DIFFICULTIES } from './ai/levels';
import type { PlayerId } from './engine';
import { audio } from './ui/audio';
import { GameView, type AppApi } from './ui/game';
import { confirmDialog, menuScreen, rulesScreen, settingsScreen, setupScreen, type SetupChoice } from './ui/screens';
import {
  clearGame, getItem, loadGame, loadSettings, saveGame, saveSettings, setItem, SAVE_VERSION, takeUnreadableNotice, type Mode, type SavedGame, type Settings,
} from './ui/storage';

type ScreenName = 'menu' | 'setup' | 'rules' | 'settings' | 'game';

class App implements AppApi {
  settings: Settings = loadSettings();
  private root = document.getElementById('app')!;
  private game: GameView | null = null;
  private lastSetup: Partial<SetupChoice> = {};
  private returnToGame = false;
  private screen: ScreenName = 'menu';
  /** Hay una entrada extra en el historial para atrapar el botón «atrás» del sistema fuera del menú. */
  private trapped = false;
  private updateReady: (() => void) | null = null;

  constructor() {
    audio.enabled = this.settings.sound;
    audio.setVolume(this.settings.volume);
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
    this.root.replaceChildren(el);
    this.screen = screen;
    if (screen !== 'menu') this.trap();
  }

  /** Deja una entrada en el historial: el botón «atrás» (Android, gesto, navegador) vuelve dentro del juego. */
  private trap(): void {
    if (this.trapped) return;
    try {
      history.pushState({ cristalia: true }, '');
      this.trapped = true;
    } catch {
      /* historial no disponible (p. ej. un iframe restringido) */
    }
  }

  onBack = (): void => {
    this.trapped = false;
    switch (this.screen) {
      case 'menu':
        return;
      case 'game':
        this.game?.back();
        break;
      case 'rules':
        this.leaveRules();
        break;
      default:
        this.goMenu();
    }
    // La acción anterior puede haber cambiado de pantalla (p. ej. de las reglas al menú).
    if ((this.screen as ScreenName) !== 'menu') this.trap();
  };

  offerUpdate(apply: () => void): void {
    this.updateReady = apply;
    if (this.screen === 'menu') this.goMenu();
  }

  goMenu = (): void => {
    this.returnToGame = false;
    const save = loadGame();
    const unreadable = takeUnreadableNotice();
    this.show(
      menuScreen({
        hasSave: !!save,
        onUpdate: this.updateReady ?? undefined,
        notice: unreadable ? 'La partida guardada no se pudo abrir en esta versión y se ha apartado. Puedes empezar una nueva.' : undefined,
        onContinue: () => this.continueGame(true),
        onAi: () => this.setup('ai'),
        onLocal: () => this.setup('local'),
        onRules: () => this.openRules(),
        onSettings: () => this.openSettings(),
      }),
      'menu',
    );
  };

  private setup(mode: Mode): void {
    this.show(
      setupScreen(
        mode,
        { ...this.lastSetup, mode },
        (c) => void this.start(c),
        () => this.goMenu(),
      ),
      'setup',
    );
  }

  private async start(c: SetupChoice): Promise<void> {
    if (loadGame()) {
      const ok = await confirmDialog(this.root, {
        title: 'Hay una partida guardada',
        text: 'Si empiezas una nueva, la partida en curso se perderá.',
        ok: 'Empezar una nueva',
        cancel: 'Volver',
        danger: true,
      });
      if (!ok || this.screen !== 'setup') return;
    }
    this.lastSetup = c;
    setItem('cristalia.setup.v1', JSON.stringify(c));
    const pickFaction = (id: string, avoid?: string) => {
      if (id !== 'random') return id;
      const pool = FACTIONS.map((f) => f.id).filter((f) => f !== avoid);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const f0 = pickFaction(c.factions[0]);
    const f1 = pickFaction(c.factions[1], f0);
    const mapId = c.mapId === 'random' ? MAPS[Math.floor(Math.random() * MAPS.length)].id : c.mapId;
    const first: PlayerId = c.first === 'random' ? (Math.random() < 0.5 ? 0 : 1) : c.first;
    this.launch(c.mode, c.difficulty, [f0, f1], mapId, first);
  }

  private launch(mode: Mode, difficulty: SavedGame['difficulty'], factions: [string, string], mapId: string, first: PlayerId): void {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const state = newGame({ factions, mapId, seed, first, firstTurnAp: this.settings.firstTurnAp });
    const g: SavedGame = { version: SAVE_VERSION, mode, ai: mode === 'ai' ? [false, true] : [false, false], difficulty, state, undo: [], revealed: false, savedAt: Date.now() };
    saveGame(g);
    this.play(g);
  }

  private play(g: SavedGame): void {
    this.show(document.createElement('div'), 'game');
    this.root.replaceChildren();
    try {
      const view = new GameView(this, g);
      this.game = view;
      view.mount(this.root);
    } catch (e) {
      // Una partida guardada que no se puede abrir no debe dejar la pantalla en blanco.
      console.error(e);
      this.game?.dispose();
      this.game = null;
      clearGame();
      this.goMenu();
    }
  }

  /**
   * Reanuda la partida guardada. Desde el menú, en pasar-y-jugar, vuelve a mostrar la cortina: quien abre el juego
   * puede no ser el jugador del turno. Al volver de las reglas a mitad de turno no hace falta.
   */
  private continueGame(fromMenu: boolean): void {
    const g = loadGame();
    if (!g) return this.goMenu();
    if (fromMenu && g.mode === 'local') g.revealed = false;
    this.play(g);
  }

  private leaveRules(): void {
    if (this.returnToGame) this.continueGame(false);
    else this.goMenu();
  }

  rematch = (prev: SavedGame): void => {
    const s = prev.state;
    this.launch(prev.mode, prev.difficulty, [s.players[0].faction, s.players[1].faction], s.mapId, Math.random() < 0.5 ? 0 : 1);
  };

  openRules = (): void => {
    this.returnToGame = !!this.game;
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
window.addEventListener('popstate', app.onBack);

// Audio: se crea con el primer gesto y se reanuda en cada toque si el sistema lo pausó (llamadas, Siri, segundo plano).
window.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') audio.unlock();
});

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

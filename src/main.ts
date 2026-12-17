import '@fontsource/cinzel/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './ui/styles.css';

import { MAPS, FACTIONS, newGame } from './engine';
import type { PlayerId } from './engine';
import { audio } from './ui/audio';
import { GameView, type AppApi } from './ui/game';
import { menuScreen, rulesScreen, settingsScreen, setupScreen, type SetupChoice } from './ui/screens';
import { clearGame, getItem, loadGame, loadSettings, saveGame, saveSettings, setItem, type Mode, type SavedGame, type Settings } from './ui/storage';

class App implements AppApi {
  settings: Settings = loadSettings();
  private root = document.getElementById('app')!;
  private game: GameView | null = null;
  private lastSetup: Partial<SetupChoice> = {};
  private returnToGame = false;

  constructor() {
    audio.enabled = this.settings.sound;
    audio.setVolume(this.settings.volume);
    try {
      const raw = getItem('cristalia.setup.v1');
      const o = raw ? (JSON.parse(raw) as unknown) : null;
      if (o && typeof o === 'object') this.lastSetup = o as Partial<SetupChoice>;
    } catch {
      /* configuración ilegible: se ignora */
    }
  }

  saveSettings(): void {
    saveSettings(this.settings);
  }

  private show(el: HTMLElement): void {
    if (this.game) {
      this.game.dispose();
      this.game = null;
    }
    this.root.replaceChildren(el);
  }

  goMenu = (): void => {
    this.returnToGame = false;
    const save = loadGame();
    this.show(
      menuScreen({
        hasSave: !!save,
        onContinue: () => this.continueGame(),
        onAi: () => this.setup('ai'),
        onLocal: () => this.setup('local'),
        onRules: () => this.openRules(),
        onSettings: () => this.openSettings(),
      }),
    );
  };

  private setup(mode: Mode): void {
    this.show(
      setupScreen(
        mode,
        { ...this.lastSetup, mode },
        (c) => this.start(c),
        () => this.goMenu(),
      ),
    );
  }

  private start(c: SetupChoice): void {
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
    const g: SavedGame = { version: 1, mode, ai: mode === 'ai' ? [false, true] : [false, false], difficulty, state, undo: [], revealed: false, savedAt: Date.now() };
    saveGame(g);
    this.play(g);
  }

  private play(g: SavedGame): void {
    this.show(document.createElement('div'));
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

  private continueGame(): void {
    const g = loadGame();
    if (g) this.play(g);
    else this.goMenu();
  }

  rematch = (prev: SavedGame): void => {
    const s = prev.state;
    this.launch(prev.mode, prev.difficulty, [s.players[0].faction, s.players[1].faction], s.mapId, Math.random() < 0.5 ? 0 : 1);
  };

  openRules = (): void => {
    this.returnToGame = !!this.game;
    this.show(rulesScreen(() => (this.returnToGame ? this.continueGame() : this.goMenu())));
  };

  private openSettings(): void {
    this.show(
      settingsScreen(
        this.settings,
        () => this.saveSettings(),
        loadGame() ? () => clearGame() : null,
        () => this.goMenu(),
      ),
    );
  }
}

const app = new App();
app.goMenu();

// Desbloquea el audio en el primer gesto.
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

// Service worker para jugar sin conexión (solo en producción).
// Solo como página principal: dentro de un iframe (p. ej. un visor incrustado) no hay instalación ni service worker.
if ('serviceWorker' in navigator && import.meta.env.PROD && window.self === window.top) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

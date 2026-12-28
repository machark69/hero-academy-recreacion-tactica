// Pantallas fuera de la partida: menú, elegir equipo, más opciones, álbum («cómo se juega») y ajustes.
// Regla de la casa: un solo botón principal por pantalla, y las palabras justas.
import { AP_PER_TURN, EROSION_STEP, EROSION_TURN, FACTIONS, factionDef, HAND_SIZE, itemDef, MAPS, parseMap, unitDef } from '../engine';
import type { PlayerId } from '../engine';
import { DIFFICULTIES, type Difficulty } from '../ai/levels';
import { audio, type Sfx } from './audio';
import { crystalSVG, IC, itemSVG, logoSVG, pedestalSVG, portraitSVG, ROLE_NAMES, TEAM_COLORS, TEAM_NAMES, TILE_INFO, tileIcon } from './art';
import { CAST, itemShort, leaderOf } from './cast';
import { h, tk } from './dom';
import { enliven } from './life';
import { puppetSVG } from './puppets';
import type { Mode, Settings } from './storage';
import { abilityBlock, itemBlock, unitStatsGrid } from './text';
import { skyHTML } from './world';

export interface SetupChoice {
  mode: Mode;
  factions: [string, string];
  mapId: string;
  difficulty: Difficulty;
  first: PlayerId | 'random';
}

type Click = () => void;

const tap = (fn: Click, sound: Sfx = 'click') => () => {
  audio.unlock();
  audio.play(sound);
  fn();
};

/** Botón con icono y una o dos palabras. `primary` solo puede haber uno por pantalla. */
export function button(kind: 'primary' | 'second' | 'danger', act: string, icon: string, label: string, onclick: Click, extra = ''): HTMLButtonElement {
  return h('button', { class: `btn ${kind}${extra ? ` ${extra}` : ''}`, 'data-act': act, onclick }, tk(icon, 'ic'), h('span', null, label));
}

/** Botón terciario: solo icono, con su nombre para el lector de pantalla. */
export function iconButton(act: string, icon: string, label: string, onclick: Click, extra = ''): HTMLButtonElement {
  return h('button', { class: `btn icon${extra ? ` ${extra}` : ''}`, 'data-act': act, 'aria-label': label, title: label, html: icon, onclick });
}

function topbar(title: string, onBack: Click, right: HTMLElement | null = null, sr = false): HTMLElement {
  return h('div', { class: 'topbar' }, iconButton('back', IC.back, 'Volver', tap(onBack, 'close')), h('h2', { class: sr ? 'sr' : '' }, title), right ?? h('span', { class: 'topbar-gap' }));
}

/** Figura grande sin pedestal, mirando a la derecha (o a la izquierda con `flip`). */
const hero = (id: string, cls = '') => h('span', { class: `hero ${cls}`, html: puppetSVG(id, 1) });

// ───────────── Diálogos ─────────────

/**
 * Ventana modal sobre la pantalla actual: el resto queda inerte, Escape cierra, el foco no sale de ella y vuelve
 * adonde estaba al cerrarla. Devuelve una función para cerrarla.
 */
function modal(host: HTMLElement, content: HTMLElement, onEscape: Click, kind = 'dialog'): () => void {
  const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const others = [...host.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
  for (const el of others) el.inert = true;
  const title = content.querySelector('h2');
  if (title) title.id = 'dlg-title';
  const ov = h('div', { class: 'overlay', 'data-kind': kind, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': title ? 'dlg-title' : null, tabindex: -1 }, content);
  ov.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
    }
  });
  host.append(ov);
  requestAnimationFrame(() => (ov.querySelector<HTMLElement>('[data-autofocus]') ?? ov.querySelector<HTMLElement>('button') ?? ov).focus({ preventScroll: true }));
  audio.play('open');
  return () => {
    audio.play('close');
    ov.remove();
    for (const el of others) el.inert = false;
    if (back?.isConnected) back.focus({ preventScroll: true });
  };
}

/** Pregunta de sí o no. El foco empieza en «volver», la opción segura, que es también el botón principal. */
export function confirmDialog(host: HTMLElement, o: { title: string; text: string; ok: string; cancel?: string }): Promise<boolean> {
  return new Promise((resolve) => {
    let close: Click = () => {};
    const done = (v: boolean) => {
      close();
      resolve(v);
    };
    const cancel = button('primary', 'dlg-cancel', IC.back, o.cancel ?? 'Volver', () => done(false));
    cancel.setAttribute('data-autofocus', '');
    close = modal(
      host,
      h('div', { class: 'modal' }, h('h2', null, o.title), h('p', null, o.text), cancel, h('div', { class: 'row' }, button('danger', 'dlg-ok', IC.check, o.ok, () => done(true), 'small'))),
      () => done(false),
      'confirm',
    );
  });
}

/** Ventana informativa con un botón para cerrarla. */
function infoDialog(host: HTMLElement, title: string, body: HTMLElement, kind: string, cls = ''): void {
  let close: Click = () => {};
  close = modal(host, h('div', { class: `modal dlg ${cls}` }, h('h2', null, title), body, h('div', { class: 'dlg-foot' }, button('primary', 'dlg-ok', IC.check, 'Listo', () => close()))), () => close(), kind);
}

const host = (el: HTMLElement) => document.getElementById('app') ?? el;

// ───────────── Menú ─────────────

export function menuScreen(o: {
  hasSave: boolean;
  onContinue: Click;
  onPlay: Click;
  onLocal: Click;
  onRules: Click;
  onSettings: Click;
  /** Hay una versión nueva descargada: al aceptarla se recarga el juego. */
  onUpdate?: Click;
  /** Aviso hasta cambiar de pantalla (p. ej. una partida guardada que no se pudo abrir). */
  notice?: string;
  /** Primera vez: el botón de jugar late para que se vea dónde tocar. */
  first?: boolean;
}): HTMLElement {
  // Las cuatro capitanas en la grada: las de la derecha miran hacia el centro.
  const hill = h('div', { class: 'hill', 'aria-hidden': 'true' });
  FACTIONS.forEach((f, i) => hill.append(hero(leaderOf(f.id), `h${i}${i > 1 ? ' flip' : ''}`)));
  enliven(hill, 900);
  const cta = h('div', { class: 'cta' });
  if (o.hasSave) cta.append(button('primary', 'continue', IC.play, 'Seguir', tap(o.onContinue), 'giant'), button('second', 'new', IC.spark, 'Nueva', tap(o.onPlay)));
  else cta.append(button('primary', 'play', IC.play, 'Jugar', tap(o.onPlay), 'giant'));
  if (o.first) cta.querySelector('.primary')?.setAttribute('data-next', '');
  cta.append(button('second', 'local', IC.two, '2 jugadores', tap(o.onLocal)));
  const root = h(
    'div',
    { class: 'screen menu', 'data-screen': 'menu' },
    h('div', { class: 'corner' }, iconButton('rules', IC.book, 'Cómo se juega', tap(o.onRules, 'open')), iconButton('settings', IC.gear, 'Ajustes', tap(o.onSettings, 'open'))),
    // De uno en uno, que comparten sitio: el de la partida apartada va primero y se va al cambiar de pantalla.
    o.onUpdate && !o.notice ? h('div', { class: 'notice update', role: 'status' }, h('span', null, 'Hay una versión nueva.'), button('second', 'update', IC.turn, 'Actualizar', tap(o.onUpdate), 'small')) : null,
    o.notice ? h('div', { class: 'notice', role: 'status' }, o.notice) : null,
    h('div', { class: 'logo' }, tk(logoSVG(), 'svgwrap'), h('h1', null, 'Cristalia')),
    hill,
    cta,
  );
  root.insertAdjacentHTML('afterbegin', skyHTML());
  return root;
}

// ───────────── Elegir equipo ─────────────

/**
 * Elegir equipo es tocar a una de las cuatro capitanas. La elegida sale al frente y dice su frase;
 * «Empezar» empieza. El resto de opciones queda detrás del icono de «más opciones».
 */
export function pickScreen(o: { team: 0 | 1; initial?: string; first?: boolean; /** Falta que elija el otro equipo. */ next?: boolean; onGo: (faction: string) => void; onMore: (faction: string) => void; onBack: Click }): HTMLElement {
  let cur = FACTIONS.some((f) => f.id === o.initial) ? o.initial! : FACTIONS[0].id;
  const stage = h('div', { class: 'pstage' });
  const picks = h('div', { class: 'picks', role: 'group', 'aria-label': `Equipo ${TEAM_NAMES[o.team].toLowerCase()}: elige capitana` });
  const render = (announce = false) => {
    const f = factionDef(cur);
    const lead = leaderOf(cur);
    const fig = hero(lead, `big${o.team === 1 ? ' flip' : ''}`);
    stage.replaceChildren(
      h('div', { class: 'bubble', 'aria-hidden': 'true' }, CAST[lead].phrase),
      h('div', { class: 'pfig', 'aria-hidden': 'true' }, h('span', { class: 'pped', html: pedestalSVG(o.team) }), fig),
      h('h2', { 'aria-live': announce ? 'polite' : 'off' }, f.name),
    );
    const hadFocus = picks.contains(document.activeElement);
    picks.replaceChildren(
      ...FACTIONS.map((x) =>
        h('button', {
          class: `pick${x.id === cur ? ' sel' : ''}`,
          'data-faction': x.id,
          'aria-label': x.name,
          'aria-pressed': String(x.id === cur),
          html: portraitSVG(leaderOf(x.id), o.team),
          onclick: () => {
            if (cur === x.id) return;
            audio.unlock();
            audio.play(`sign-${x.id}` as Sfx);
            cur = x.id;
            render(true);
          },
        }),
      ),
    );
    if (hadFocus) picks.querySelector<HTMLElement>('.sel')?.focus();
  };
  render();
  enliven(stage, 1100);
  const root = h(
    'div',
    { class: `screen pick p${o.team}`, 'data-screen': 'pick', style: { '--team': TEAM_COLORS[o.team] } },
    topbar(`Equipo ${TEAM_NAMES[o.team].toLowerCase()}`, o.onBack, iconButton('more', IC.sliders, 'Más opciones', tap(() => o.onMore(cur), 'open')), true),
    stage,
    picks,
    h('div', { class: 'cta' }, button('primary', 'go', IC.play, o.next ? 'Siguiente' : 'Empezar', tap(() => o.onGo(cur)), 'giant')),
  );
  if (o.first) root.querySelector('[data-act="go"]')?.setAttribute('data-next', '');
  root.insertAdjacentHTML('afterbegin', skyHTML());
  return root;
}

// ───────────── Más opciones ─────────────

function minimap(mapId: string): HTMLElement {
  const m = parseMap(mapId);
  const grid = h('div', { class: 'minimap', 'aria-hidden': 'true' });
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 9; x++) {
      const c = m.cells[y * 9 + x];
      const cry = m.crystals.find((k) => k.x === x && k.y === y);
      let cls = '';
      if (cry) cls = `cry${cry.owner}`;
      else if (c.kind === 'deploy') cls = `dep${c.owner}`;
      else if (c.kind !== 'plain') cls = c.kind;
      grid.append(h('i', { class: cls }));
    }
  }
  return grid;
}

const DICE = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="14" y="14" width="72" height="72" rx="10" fill="#eef0f2" stroke="#161c26" stroke-width="3"/><circle cx="36" cy="36" r="7" fill="#161c26"/><circle cx="64" cy="64" r="7" fill="#161c26"/><circle cx="64" cy="36" r="7" fill="#161c26"/><circle cx="36" cy="64" r="7" fill="#161c26"/><circle cx="50" cy="50" r="7" fill="#161c26"/></svg>`;

export function setupScreen(mode: Mode, last: Partial<SetupChoice>, onStart: (c: SetupChoice) => void, onBack: Click): HTMLElement {
  const choice: SetupChoice = {
    mode,
    factions: [last.factions?.[0] ?? 'alba', last.factions?.[1] ?? 'random'],
    mapId: last.mapId ?? 'random',
    difficulty: last.difficulty ?? 'medium',
    first: last.first ?? 'random',
  };
  if (choice.factions[0] === 'random') choice.factions[0] = 'alba';
  const ai = mode === 'ai';
  const root = h('div', { class: 'screen setup', 'data-screen': 'setup' });
  const inner = h('div', { class: 'screen-inner' });
  root.insertAdjacentHTML('afterbegin', skyHTML());
  root.append(inner);

  const factionRow = (p: 0 | 1, allowRandom: boolean) => {
    const row = h('div', { class: `frow p${p}`, role: 'group', 'aria-label': `Equipo ${TEAM_NAMES[p].toLowerCase()}` });
    const render = () => {
      const hadFocus = row.contains(document.activeElement);
      const opts = [...FACTIONS.map((f) => f.id), ...(allowRandom ? ['random'] : [])];
      row.replaceChildren(
        ...opts.map((id) => {
          const sel = choice.factions[p] === id;
          const name = id === 'random' ? 'Al azar' : factionDef(id).name;
          return h(
            'button',
            {
              class: `fopt${sel ? ' sel' : ''}`,
              'data-faction': `${p}:${id}`,
              'aria-pressed': String(sel),
              onclick: () => {
                audio.play('select');
                choice.factions[p] = id;
                render();
              },
            },
            tk(id === 'random' ? DICE : portraitSVG(leaderOf(id), p), 'tk'),
            h('b', null, name),
          );
        }),
      );
      if (hadFocus) row.querySelector<HTMLElement>('.sel')?.focus();
    };
    render();
    return row;
  };

  const chips = <T extends string | number>(items: { id: T; name: string; desc?: string }[], get: () => T, set: (v: T) => void, attr: string, label: string) => {
    const wrap = h('div', { class: 'chips', role: 'group', 'aria-label': label });
    const render = () => {
      const hadFocus = wrap.contains(document.activeElement);
      wrap.replaceChildren(
        ...items.map((it) =>
          h(
            'button',
            {
              class: `chip${get() === it.id ? ' sel' : ''}`,
              'aria-pressed': String(get() === it.id),
              title: it.desc,
              [`data-${attr}`]: String(it.id),
              onclick: () => {
                audio.play('select');
                set(it.id);
                render();
              },
            },
            it.name,
          ),
        ),
      );
      if (hadFocus) wrap.querySelector<HTMLElement>('.sel')?.focus();
    };
    render();
    return wrap;
  };

  const maps = h('div', { class: 'maps', role: 'group', 'aria-label': 'Mapa' });
  const renderMaps = () => {
    const hadFocus = maps.contains(document.activeElement);
    maps.replaceChildren(
      ...[...MAPS.map((m) => ({ id: m.id, name: m.name })), { id: 'random', name: 'Al azar' }].map((m) =>
        h(
          'button',
          {
            class: `mapcard m-${m.id}${choice.mapId === m.id ? ' sel' : ''}`,
            'data-map': m.id,
            'aria-pressed': String(choice.mapId === m.id),
            onclick: () => {
              audio.play('select');
              choice.mapId = m.id;
              renderMaps();
            },
          },
          m.id === 'random' ? tk(DICE, 'tk dice') : minimap(m.id),
          h('b', null, m.name),
        ),
      ),
    );
    if (hadFocus) maps.querySelector<HTMLElement>('.sel')?.focus();
  };
  renderMaps();

  const sec = (title: string, body: HTMLElement, cls = '') => h('section', { class: `opt ${cls}` }, h('h3', null, title), body);
  inner.append(topbar(ai ? 'Más opciones' : '2 jugadores', onBack), sec(ai ? 'Tú' : 'Azul', factionRow(0, false), 'p0'), sec(ai ? 'Rival' : 'Rojo', factionRow(1, true), 'p1'), sec('Mapa', maps));
  if (ai) inner.append(sec('Nivel', chips(DIFFICULTIES.map((d) => ({ id: d.id, name: d.name, desc: d.desc })), () => choice.difficulty, (v) => (choice.difficulty = v), 'diff', 'Nivel del rival')));
  inner.append(
    sec(
      'Empieza',
      chips(
        [
          { id: 'random', name: 'Al azar' },
          { id: '0', name: ai ? 'Yo' : 'Azul' },
          { id: '1', name: ai ? 'Rival' : 'Rojo' },
        ],
        () => String(choice.first),
        (v) => (choice.first = v === 'random' ? 'random' : (Number(v) as PlayerId)),
        'first',
        'Quién empieza',
      ),
    ),
    h('div', { class: 'startbar' }, button('primary', 'start', IC.play, 'Empezar', tap(() => onStart(choice)), 'giant')),
  );
  return root;
}

// ───────────── Cómo se juega: cinco tarjetas y el álbum ─────────────

/** Cinco tarjetas ilustradas: lo justo para jugar, con ocho palabras o menos cada una. */
function howCards(): HTMLElement {
  const arrow = h('span', { class: 'arr', html: IC.end });
  const fig = (id: string, team: 0 | 1) => tk(portraitSVG(id, team), 'tk');
  const card = (n: number, art: (Node | string)[], text: string) => h('li', { class: `how h${n}` }, h('div', { class: 'art', 'aria-hidden': 'true' }, ...art), h('p', null, text));
  const gems = h('span', { class: 'gems', html: IC.gem.repeat(AP_PER_TURN) });
  const tiles = h('span', { class: 'tiles' }, ...(['power', 'armor', 'ward', 'assault'] as const).map((k) => h('i', { class: `t-${k}`, html: tileIcon(k, null) })));
  return h(
    'ol',
    { class: 'hows' },
    card(1, [tk(crystalSVG(1, 1), 'tk cry'), arrow.cloneNode(true), tk(crystalSVG(1, 0.4), 'tk cry'), arrow.cloneNode(true), tk(crystalSVG(1, 0), 'tk cry')], 'Rompe los dos cristales rivales.'),
    card(2, [gems], 'Tienes cinco acciones por turno.'),
    card(3, [fig('alba_guardian', 0), arrow.cloneNode(true), h('i', { class: 't-deploy', html: tileIcon('deploy', 0) })], 'Saca figuras de tu mano.'),
    card(4, [fig('alba_ballestera', 0), h('span', { class: 'arr hit', html: IC.sword }), fig('espinas_bestia', 1)], 'Toca una figura para mover o atacar.'),
    card(5, [tiles], 'Las casillas con dibujo ayudan.'),
  );
}

/** Las reglas completas, para quien las quiera: frases de doce palabras o menos. */
function fullRules(): HTMLElement {
  const sec = (title: string, ...items: string[]) => h('section', null, h('h3', null, title), h('ul', null, ...items.map((i) => h('li', null, i))));
  const tiles = h('section', null, h('h3', null, 'Casillas'));
  for (const k of ['deploy', 'power', 'armor', 'ward', 'assault'] as const) {
    const info = TILE_INFO[k];
    tiles.append(h('div', { class: 'tilerow' }, h('span', { class: `tk tileicon t-${k}`, html: tileIcon(k, k === 'deploy' ? 0 : null) }), h('div', null, h('b', null, info.name), h('p', null, info.desc), ...info.more.split(/(?<=\.)\s+/).map((l) => h('p', { class: 'num' }, l)))));
  }
  return h(
    'div',
    { class: 'frules' },
    sec('Ganar', 'Rompe los dos cristales rivales.', 'O deja al rival sin figuras.'),
    sec(
      'Tu turno',
      `Tienes ${AP_PER_TURN} acciones por turno.`,
      'Quien empieza juega 3 en su primer turno.',
      'Desplegar, mover, atacar, curar, usar o devolver: 1 acción.',
      'Una misma figura puede actuar varias veces.',
      'Puedes deshacer hasta que termines el turno.',
    ),
    sec('Mano y bolsa', `Tu mano tiene ${HAND_SIZE} fichas: figuras y objetos.`, `Al terminar el turno robas hasta tener ${HAND_SIZE}.`, 'Devolver una ficha a la bolsa cuesta 1 acción.'),
    sec('Mover', 'Se cuenta en horizontal y vertical, sin diagonales.', 'Salta por encima de lo que haya en medio.'),
    sec(
      'Atacar',
      'Daño = poder × (1 − resistencia).',
      'Hay daño físico y mágico; cada figura resiste distinto.',
      'Los cristales no tienen resistencias.',
      'Antes de confirmar ves el daño exacto.',
    ),
    sec(
      'Línea de visión',
      'Los tiros no atraviesan rivales en pie ni cristales rivales.',
      'Aliados, caídos y cristales rotos no estorban.',
      'A una casilla de distancia siempre hay visión.',
      'Curar, los objetos y el mortero no la necesitan.',
    ),
    sec(
      'Caídos',
      'A 0 de vida, la figura cae pero ocupa su casilla.',
      'Un sanador o una poción la levantan con su equipo.',
      'Si alguien se mueve encima, la pisotea y desaparece.',
      'Los sanadores no pisotean a los suyos: los levantan.',
      'Nadie entra en el despliegue rival: ahí se remata atacando.',
      'Desplegar sobre un caído en tu casilla lo pisotea.',
      'Sin ayuda, desaparece al acabar el siguiente turno de su dueño.',
      'Los hechizos de área destruyen a los rivales caídos.',
      'Los caídos no cuentan para seguir en la partida.',
    ),
    tiles,
    sec(
      'Objetos',
      'Equipo: una pieza de cada tipo, para toda la partida.',
      'Poción: cura o levanta, a cualquier distancia.',
      'Hechizo de área: afecta a 9 casillas.',
      'Pergamino: triplica el siguiente ataque o cura.',
    ),
    sec('Erosión', `Desde el turno ${EROSION_TURN}, tus cristales pierden vida cada turno.`, `Empieza en ${EROSION_STEP} y va subiendo.`),
  );
}

function unitDialog(root: HTMLElement, id: string): void {
  const d = unitDef(id);
  const c = CAST[id];
  const body = h(
    'div',
    { class: 'sheet' },
    h('div', { class: 'sheet-top' }, h('span', { class: 'sheet-fig', 'aria-hidden': 'true', html: puppetSVG(id, 1) }), h('div', null, h('p', { class: 'epi' }, c.epithet), h('p', { class: 'does' }, c.does), h('div', { class: 'tags' }, ...c.traits.map((t) => h('span', null, t)), h('span', null, ROLE_NAMES[d.role]), h('span', null, `×${d.count}`)))),
    unitStatsGrid(d),
    abilityBlock(d),
  );
  infoDialog(host(root), d.name, body, 'unit', 'wide');
}

function itemDialog(root: HTMLElement, id: string): void {
  const it = itemDef(id);
  infoDialog(host(root), it.name, h('div', { class: 'sheet' }, h('div', { class: 'sheet-top' }, tk(itemSVG(id), 'tk item big'), h('div', null, h('p', { class: 'does' }, itemShort(it)), h('div', { class: 'tags' }, h('span', null, `×${it.count}`)))), itemBlock(it)), 'item');
}

/** Página del álbum de un equipo: cinco personajes con su epíteto y su frase; los números, al tocar. */
function albumPage(root: HTMLElement, fid: string): HTMLElement {
  const f = factionDef(fid);
  const cards = h('div', { class: 'album' });
  for (const id of f.units) {
    const d = unitDef(id);
    const c = CAST[id];
    cards.append(
      h(
        'button',
        { class: 'acard', 'data-unit': id, onclick: () => unitDialog(root, id) },
        h('span', { class: 'afig', 'aria-hidden': 'true', html: puppetSVG(id, 1) }),
        h('b', null, d.name),
        h('small', { class: 'sr' }, `${c.epithet}.`),
        h('q', null, c.phrase),
        h('span', { class: 'sr' }, 'Ver los números.'),
      ),
    );
  }
  const items = h('div', { class: 'aitems', role: 'group', 'aria-label': 'Objetos' });
  for (const id of f.items) items.append(h('button', { class: 'aitem', 'data-item': id, 'aria-label': `${itemDef(id).name}. Ver qué hace.`, title: itemDef(id).name, html: itemSVG(id), onclick: () => itemDialog(root, id) }));
  enliven(cards, 1000);
  return h('div', { class: 'apage', style: { '--fc': f.color } }, cards, items);
}

export function rulesScreen(onBack: Click): HTMLElement {
  const root = h('div', { class: 'screen rules', 'data-screen': 'rules' });
  const inner = h('div', { class: 'screen-inner' });
  const body = h('div', { class: 'rbody' });
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Secciones' });
  const ids = ['rules', ...FACTIONS.map((f) => f.id)];
  let cur = 'rules';
  const render = () => {
    const hadFocus = tabs.contains(document.activeElement);
    tabs.replaceChildren(
      ...ids.map((id) =>
        h(
          'button',
          {
            class: `tab${id === 'rules' ? '' : ' face'}${cur === id ? ' sel' : ''}`,
            'aria-pressed': String(cur === id),
            'aria-label': id === 'rules' ? 'Cómo se juega' : factionDef(id).name,
            'data-tab': id,
            html: id === 'rules' ? IC.book : portraitSVG(leaderOf(id), null, true),
            onclick: () => {
              if (cur === id) return;
              audio.play('page');
              cur = id;
              render();
              root.scrollTop = 0;
            },
          },
        ),
      ),
    );
    if (cur === 'rules') {
      const more = h('button', { class: 'btn second small', 'data-act': 'all-rules', onclick: () => infoDialog(host(root), 'Todas las reglas', fullRules(), 'rules', 'wide') }, tk(IC.list, 'ic'), h('span', null, 'Todas las reglas'));
      body.replaceChildren(howCards(), h('div', { class: 'row' }, more));
    } else body.replaceChildren(albumPage(root, cur));
    // Un solo título: el de la pantalla, que en el álbum es el nombre del equipo.
    title.textContent = cur === 'rules' ? 'Cómo se juega' : factionDef(cur).name;
    if (hadFocus) tabs.querySelector<HTMLElement>('.sel')?.focus();
  };
  const bar = topbar('Cómo se juega', onBack);
  const title = bar.querySelector('h2')!;
  render();
  root.insertAdjacentHTML('afterbegin', skyHTML());
  const foot = h('div', { class: 'startbar' }, button('primary', 'done', IC.check, 'Listo', tap(onBack, 'close')));
  // Mientras quede lista por debajo, se funde a oscuro sobre el pie.
  const more = () => foot.classList.toggle('more', root.scrollTop + root.clientHeight < root.scrollHeight - 8);
  root.addEventListener('scroll', more, { passive: true });
  const ro = new ResizeObserver(more);
  ro.observe(root);
  ro.observe(body);
  inner.append(bar, tabs, body, foot);
  root.append(inner);
  return root;
}

// ───────────── Ajustes ─────────────

export function settingsScreen(st: Settings, save: Click, onClearSave: Click | null, onBack: Click): HTMLElement {
  const toggle = (get: () => boolean, set: (v: boolean) => void, attr: string) => {
    const b = h('button', { class: `toggle ${get() ? 'on' : ''}`, role: 'switch', 'aria-checked': String(get()), 'data-setting': attr });
    b.onclick = () => {
      set(!get());
      save();
      b.classList.toggle('on', get());
      b.setAttribute('aria-checked', String(get()));
      audio.play(get() ? 'on' : 'off');
    };
    return b;
  };
  let rowId = 0;
  // El título da nombre al control; la explicación larga es su descripción accesible y no ocupa pantalla.
  const row = (icon: string, title: string, desc: string, ctl: HTMLElement) => {
    const id = `set-${++rowId}`;
    if (!ctl.hasAttribute('aria-label') && (ctl.getAttribute('role') === 'group' || !ctl.textContent?.trim())) ctl.setAttribute('aria-labelledby', `${id}-t`);
    if (desc) ctl.setAttribute('aria-describedby', `${id}-d`);
    return h('div', { class: 'setting' }, tk(icon, 'ic'), h('b', { id: `${id}-t` }, title), desc ? h('span', { class: 'sr', id: `${id}-d` }, desc) : null, ctl);
  };
  /** Volumen e interruptor de un canal, juntos. El tramo recorrido se pinta en el carril. */
  const channel = (on: 'sound' | 'music', level: 'volume' | 'musicVolume', label: string) => {
    const vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(st[level]), 'aria-label': `Volumen de ${label}` }) as HTMLInputElement;
    const fill = () => {
      vol.style.setProperty('--v', `${Math.round(st[level] * 100)}%`);
      vol.disabled = !st[on];
    };
    fill();
    vol.oninput = () => {
      st[level] = Number(vol.value);
      audio.apply(st);
      fill();
      save();
    };
    // Al soltar, una muestra de lo que se acaba de ajustar.
    vol.onchange = () => (on === 'sound' ? audio.play('hit') : audio.encore());
    const sw = toggle(() => st[on], (v) => { st[on] = v; audio.apply(st); audio.unlock(); fill(); }, on);
    sw.setAttribute('aria-label', on === 'sound' ? 'Sonido' : 'Música');
    return h('div', { class: 'channel', role: 'group' }, vol, sw);
  };
  const seg = h('div', { class: 'seg', role: 'group' });
  const renderSeg = () => {
    const hadFocus = seg.contains(document.activeElement);
    seg.replaceChildren(
      ...[3, 5].map((n) =>
        h(
          'button',
          {
            class: st.firstTurnAp === n ? 'on' : '',
            'aria-pressed': String(st.firstTurnAp === n),
            'aria-label': `${n} acciones`,
            onclick: () => {
              st.firstTurnAp = n;
              save();
              renderSeg();
              audio.play('select');
            },
          },
          String(n),
        ),
      ),
    );
    if (hadFocus) seg.querySelector<HTMLElement>('.on')?.focus();
  };
  renderSeg();
  const clearBtn: HTMLButtonElement | null = onClearSave
    ? iconButton('clear-save', IC.trash, 'Borrar la partida guardada', async () => {
        if (!(await confirmDialog(host(root), { title: '¿Borrar la partida?', text: 'No se puede recuperar.', ok: 'Borrar' }))) return;
        audio.play('discard');
        onClearSave();
        clearBtn?.closest('.setting')?.remove();
      }, 'danger-ic')
    : null;
  const root = h('div', { class: 'screen settings', 'data-screen': 'settings' });
  root.insertAdjacentHTML('afterbegin', skyHTML());
  root.append(
    h(
      'div',
      { class: 'screen-inner narrow' },
      topbar('Ajustes', onBack),
      h(
        'div',
        { class: 'card' },
        row(IC.sound, 'Sonido', '', channel('sound', 'volume', 'los sonidos')),
        row(IC.note, 'Música', '', channel('music', 'musicVolume', 'la música')),
        row(IC.bulb, 'Pistas', 'Si no tocas nada en un rato, una mano te sugiere una jugada.', toggle(() => st.hints, (v) => (st.hints = v), 'hints')),
        row(IC.fast, 'Rápido', 'Las animaciones duran la mitad.', toggle(() => st.fast, (v) => (st.fast = v), 'fast')),
        row(IC.eye, 'Ver peligro', 'Al tocar una figura rival se marcan las casillas que puede atacar.', toggle(() => st.showThreat, (v) => (st.showThreat = v), 'threat')),
        row(IC.turn, 'Girar tablero', 'Con dos jugadores, cada uno ve su lado más cerca en su turno.', toggle(() => st.flip, (v) => (st.flip = v), 'flip')),
        row(IC.gem, 'Primer turno', 'Acciones de quien empieza: 3, la regla original, o 5. Vale para partidas nuevas.', seg),
        clearBtn ? row(IC.trash, 'Partida guardada', '', clearBtn) : null,
      ),
      // Pie de una línea: versión, privacidad y licencias.
      h(
        'p',
        { class: 'about' },
        h('span', null, `Cristalia ${__APP_VERSION__}`),
        h('span', { class: 'sr' }, 'Juego original. No recoge datos.'),
        // En la app de tienda la política se abre dentro de la propia app (tiene enlace para volver al juego).
        h('a', { href: './privacidad.html', ...(import.meta.env.MODE === 'native' ? {} : { target: '_blank', rel: 'noopener' }) }, 'Privacidad'),
        h('button', { 'data-act': 'licenses', onclick: () => showLicenses(host(root)) }, 'Licencias'),
      ),
      h('div', { class: 'startbar' }, button('primary', 'done', IC.check, 'Listo', tap(onBack, 'close'))),
    ),
  );
  return root;
}

function showLicenses(target: HTMLElement): void {
  const pre = h('pre', { class: 'licenses', tabindex: 0 }, 'Cargando…');
  infoDialog(target, 'Licencias', pre, 'licenses', 'wide');
  fetch('./licencias.txt')
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((t) => (pre.textContent = t))
    .catch(() => (pre.textContent = 'Tipografía Nunito, con licencia SIL Open Font License 1.1.'));
}

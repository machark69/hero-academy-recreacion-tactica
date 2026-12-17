// Pantallas fuera de la partida: menú, preparación, reglas/enciclopedia y ajustes.
import {
  AP_PER_TURN, CRYSTAL_HP, EROSION_STEP, EROSION_TURN, FACTIONS, HAND_SIZE, itemDef, MAPS, parseMap, TILE_ASSAULT, unitDef,
} from '../engine';
import type { PlayerId } from '../engine';
import { DIFFICULTIES, type Difficulty } from '../ai/levels';
import { audio } from './audio';
import { crystalSVG, itemSVG, logoSVG, ROLE_NAMES, TEAM_COLORS, TILE_INFO, tileIcon, unitSVG } from './art';
import { h, svgEl, tk } from './dom';
import type { Mode, Settings } from './storage';
import { abilityBlock, itemKindName, unitStatsGrid } from './text';

export interface SetupChoice {
  mode: Mode;
  factions: [string, string];
  mapId: string;
  difficulty: Difficulty;
  first: PlayerId | 'random';
}

const BACK = '<svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function topbar(title: string, onBack: () => void): HTMLElement {
  return h(
    'div',
    { class: 'topbar' },
    h('button', { class: 'btn ghost icon', 'aria-label': 'Volver', 'data-act': 'back', html: BACK, onclick: () => { audio.play('click'); onBack(); } }),
    h('h2', null, title),
  );
}

// ───────────── Diálogos ─────────────

/**
 * Ventana modal sobre la pantalla actual: el resto queda inerte, Escape cierra, el foco no sale de ella y vuelve
 * adonde estaba al cerrarla. Devuelve una función para cerrarla.
 */
function modal(host: HTMLElement, content: HTMLElement, onEscape: () => void): () => void {
  const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const others = [...host.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
  for (const el of others) el.inert = true;
  const title = content.querySelector('h2');
  if (title) title.id = 'dlg-title';
  const ov = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': title ? 'dlg-title' : null, tabindex: -1 }, content);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
    }
  };
  ov.addEventListener('keydown', onKey);
  host.append(ov);
  requestAnimationFrame(() => (ov.querySelector<HTMLElement>('[data-autofocus]') ?? ov.querySelector<HTMLElement>('button') ?? ov).focus({ preventScroll: true }));
  return () => {
    ov.remove();
    for (const el of others) el.inert = false;
    if (back?.isConnected) back.focus({ preventScroll: true });
  };
}

/** Pregunta de sí o no. El foco empieza en «cancelar», la opción segura. */
export function confirmDialog(host: HTMLElement, o: { title: string; text: string; ok: string; cancel?: string; danger?: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    let close = () => {};
    const done = (v: boolean) => {
      close();
      resolve(v);
    };
    close = modal(
      host,
      h(
        'div',
        { class: 'modal' },
        h('h2', null, o.title),
        h('p', null, o.text),
        h(
          'div',
          { class: 'col' },
          h('button', { class: `btn ${o.danger ? 'danger' : 'primary'}`, 'data-act': 'dlg-ok', onclick: () => done(true) }, o.ok),
          h('button', { class: 'btn ghost', 'data-act': 'dlg-cancel', 'data-autofocus': '', onclick: () => done(false) }, o.cancel ?? 'Cancelar'),
        ),
      ),
      () => done(false),
    );
  });
}

/** Ventana informativa con un botón para cerrarla. */
function infoDialog(host: HTMLElement, title: string, body: HTMLElement): void {
  let close = () => {};
  close = modal(
    host,
    h('div', { class: 'modal wide' }, h('h2', null, title), body, h('button', { class: 'btn primary', 'data-act': 'dlg-ok', onclick: () => close() }, 'Cerrar')),
    () => close(),
  );
}

// ───────────── Menú ─────────────

export function menuScreen(o: {
  hasSave: boolean;
  onContinue: () => void;
  onAi: () => void;
  onLocal: () => void;
  onRules: () => void;
  onSettings: () => void;
  /** Hay una versión nueva descargada: al aceptarla se recarga el juego. */
  onUpdate?: () => void;
  /** Aviso de una sola vez (p. ej. una partida guardada que no se pudo abrir). */
  notice?: string;
}): HTMLElement {
  const parade = h('div', { class: 'parade' });
  FACTIONS.forEach((f, i) => parade.append(h('span', { class: 'tk', html: unitSVG(f.units[4], (i % 2) as 0 | 1, { badge: false }) })));
  const click = (fn: () => void) => () => {
    audio.unlock();
    audio.play('click');
    fn();
  };
  return h(
    'div',
    { class: 'screen menu', 'data-screen': 'menu' },
    o.onUpdate
      ? h('div', { class: 'notice update', role: 'status' }, h('span', null, 'Hay una versión nueva de Cristalia.'), h('button', { class: 'btn primary small', 'data-act': 'update', onclick: click(o.onUpdate) }, 'Actualizar'))
      : null,
    o.notice ? h('div', { class: 'notice', role: 'status' }, o.notice) : null,
    h('div', { class: 'logo' }, svgEl(logoSVG()), h('h1', null, 'CRISTALIA'), h('div', { class: 'tag' }, 'Duelo táctico por turnos · 5 acciones · 2 cristales')),
    h(
      'div',
      { class: 'buttons' },
      o.hasSave ? h('button', { class: 'btn primary', 'data-act': 'continue', onclick: click(o.onContinue) }, 'Continuar partida') : null,
      h('button', { class: `btn ${o.hasSave ? '' : 'primary'}`, 'data-act': 'vs-ai', onclick: click(o.onAi) }, 'Jugar contra la IA'),
      h('button', { class: 'btn', 'data-act': 'local', onclick: click(o.onLocal) }, 'Dos jugadores (mismo dispositivo)'),
      h('button', { class: 'btn ghost', 'data-act': 'rules', onclick: click(o.onRules) }, 'Cómo se juega · Facciones'),
      h('button', { class: 'btn ghost', 'data-act': 'settings', onclick: click(o.onSettings) }, 'Ajustes'),
    ),
    parade,
    h('div', { class: 'foot' }, 'Juego original · arte y sonido generados por código · funciona sin conexión'),
  );
}

// ───────────── Preparación ─────────────

function minimap(mapId: string): HTMLElement {
  const m = parseMap(mapId);
  const grid = h('div', { class: 'minimap' });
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

export function setupScreen(mode: Mode, last: Partial<SetupChoice>, onStart: (c: SetupChoice) => void, onBack: () => void): HTMLElement {
  const choice: SetupChoice = {
    mode,
    factions: [last.factions?.[0] ?? 'alba', last.factions?.[1] ?? 'random'],
    mapId: last.mapId ?? 'random',
    difficulty: last.difficulty ?? 'medium',
    first: last.first ?? 'random',
  };
  const ai = mode === 'ai';
  const root = h('div', { class: 'screen', 'data-screen': 'setup' });
  const inner = h('div', { class: 'screen-inner' });
  root.append(inner);

  const factionGrid = (p: 0 | 1, allowRandom: boolean) => {
    const grid = h('div', { class: 'factions' });
    const render = () => {
      grid.replaceChildren();
      const opts = [...FACTIONS.map((f) => f.id), ...(allowRandom ? ['random'] : [])];
      for (const id of opts) {
        const sel = choice.factions[p] === id;
        if (id === 'random') {
          grid.append(
            h(
              'button',
              { class: `fcard ${sel ? 'sel' : ''}`, 'data-faction': `${p}:random`, 'data-badge': 'Elegida', style: { '--accent': TEAM_COLORS[p] } as unknown as Record<string, string>, onclick: () => pick('random') },
              h('span', { class: 'tk', html: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#262b4d" stroke="#141018" stroke-width="3"/><text x="50" y="66" text-anchor="middle" font-size="48" font-weight="900" fill="#ffcf5a" font-family="Nunito, sans-serif">?</text></svg>' }),
              h('b', null, 'Aleatoria'),
              h('small', null, 'Sorpresa al empezar'),
            ),
          );
          continue;
        }
        const f = FACTIONS.find((k) => k.id === id)!;
        const roster = h('div', { class: 'roster' });
        for (const u of f.units) roster.append(h('span', { class: 'tk', title: unitDef(u).name, html: unitSVG(u, p, { badge: false }) }));
        const card = h(
          'button',
          { class: `fcard ${sel ? 'sel' : ''}`, 'data-faction': `${p}:${id}`, 'data-badge': 'Elegida', onclick: () => pick(id) },
          h('span', { class: 'tk', html: unitSVG(f.units[4], p, { badge: false }) }),
          h('b', { style: { color: f.color } }, f.name),
          h('small', null, `${f.style}. «${f.motto}»`),
          roster,
        );
        card.style.setProperty('--accent', TEAM_COLORS[p]);
        grid.append(card);
      }
    };
    const pick = (id: string) => {
      audio.play('select');
      choice.factions[p] = id;
      render();
    };
    render();
    return grid;
  };

  const chips = <T extends string | number>(items: { id: T; name: string; desc?: string }[], get: () => T, set: (v: T) => void, attr: string) => {
    const wrap = h('div', { class: `chips ${items.some((it) => it.desc) ? 'rich' : ''}` });
    const render = () => {
      const hadFocus = wrap.contains(document.activeElement);
      wrap.replaceChildren(
        ...items.map((it) =>
          h(
            'button',
            {
              class: `chip ${get() === it.id ? 'sel' : ''}`,
              'aria-pressed': String(get() === it.id),
              [`data-${attr}`]: String(it.id),
              onclick: () => {
                audio.play('select');
                set(it.id);
                render();
              },
            },
            it.name,
            it.desc ? h('small', null, it.desc) : null,
          ),
        ),
      );
      if (hadFocus) wrap.querySelector<HTMLElement>('.sel')?.focus();
    };
    render();
    return wrap;
  };

  const maps = h('div', { class: 'maps' });
  const renderMaps = () => {
    maps.replaceChildren(
      ...[...MAPS.map((m) => ({ id: m.id, name: m.name, desc: m.desc })), { id: 'random', name: 'Aleatorio', desc: 'Cualquiera de los tres campos.' }].map((m) =>
        h(
          'button',
          {
            class: `mapcard ${choice.mapId === m.id ? 'sel' : ''}`,
            'data-map': m.id,
            onclick: () => {
              audio.play('select');
              choice.mapId = m.id;
              renderMaps();
            },
          },
          m.id === 'random' ? h('div', { class: 'minimap random' }, ...Array.from({ length: 45 }, () => h('i'))) : minimap(m.id),
          h('b', null, m.name),
          h('small', null, m.desc),
        ),
      ),
    );
  };
  renderMaps();

  inner.append(
    topbar(ai ? 'Partida contra la IA' : 'Dos jugadores', onBack),
    h('h3', { class: 'section' }, ai ? 'Tu facción (azul)' : 'Facción del jugador Azul'),
    factionGrid(0, false),
    h('h3', { class: 'section' }, ai ? 'Facción de la IA (roja)' : 'Facción del jugador Rojo'),
    factionGrid(1, true),
    h('h3', { class: 'section' }, 'Campo de batalla'),
    maps,
  );
  if (ai) {
    inner.append(
      h('h3', { class: 'section' }, 'Dificultad'),
      chips(DIFFICULTIES.map((d) => ({ id: d.id, name: d.name, desc: d.desc })), () => choice.difficulty, (v) => (choice.difficulty = v), 'diff'),
    );
  }
  inner.append(
    h('h3', { class: 'section' }, 'Quién empieza'),
    chips(
      [
        { id: 'random', name: 'Al azar' },
        { id: '0', name: ai ? 'Yo' : 'Azul' },
        { id: '1', name: ai ? 'La IA' : 'Rojo' },
      ],
      () => String(choice.first),
      (v) => (choice.first = v === 'random' ? 'random' : (Number(v) as PlayerId)),
      'first',
    ),
    h('div', { class: 'startbar' }, h('button', { class: 'btn primary', 'data-act': 'start', onclick: () => { audio.unlock(); audio.play('turn'); onStart(choice); } }, '¡A la batalla!')),
  );
  return root;
}

// ───────────── Reglas y enciclopedia ─────────────

function rulesTab(): HTMLElement {
  const card = (title: string, ...body: (Node | string)[]) => h('div', { class: 'card' }, h('h3', { class: 'section', style: { marginTop: '0' } }, title), ...body);
  const p = (html: string) => h('p', { html });
  const ul = (...items: string[]) => h('ul', null, ...items.map((i) => h('li', { html: i })));
  const tileRow = (kind: 'deploy' | 'power' | 'armor' | 'ward' | 'assault', extra = '') => {
    const info = TILE_INFO[kind];
    return h(
      'div',
      { class: 'tilerow' },
      h('span', { class: 'tileicon', style: { background: `${info.color}22`, boxShadow: `inset 0 0 0 2px ${info.color}88` }, html: tileIcon(kind, kind === 'deploy' ? 0 : null) }),
      h('div', { html: `<b>${info.name}.</b> ${info.desc}${extra}` }),
    );
  };
  return h(
    'div',
    { class: 'rules' },
    card(
      'Objetivo',
      h('div', { class: 'ill' }, tk(crystalSVG(0, 1)), tk(crystalSVG(1, 0.5)), tk(crystalSVG(1, 0))),
      p(`Cada jugador protege <b>dos cristales</b> de ${CRYSTAL_HP} de vida. Ganas si <b>destruyes los dos cristales rivales</b> o si el rival <b>se queda sin unidades</b> en pie en el tablero, en su mano y en su bolsa.`),
    ),
    card(
      `Tu turno: ${AP_PER_TURN} acciones`,
      p(`Cada turno tienes <b>${AP_PER_TURN} acciones</b>. Cada una de estas cuesta 1 y puedes repetirlas y combinarlas como quieras (la misma unidad puede actuar varias veces):`),
      ul(
        '<b>Desplegar</b> una unidad de tu mano en una de tus casillas de despliegue.',
        '<b>Mover</b> una unidad a cualquier casilla libre a su distancia de movimiento (contando en horizontal y vertical, sin diagonales). Salta por encima de lo que haya en medio.',
        '<b>Atacar</b> a un enemigo o cristal dentro del alcance. Los ataques a distancia necesitan <b>línea de visión</b>.',
        '<b>Curar o revivir</b> a un aliado (solo sanadores).',
        '<b>Usar un objeto</b> de la mano: equipo, poción o hechizo.',
        '<b>Devolver una ficha a la bolsa</b> para cambiarla por otra en el próximo robo.',
      ),
      p('Quien empieza la partida solo tiene <b>3 acciones</b> en su primer turno (se puede cambiar en Ajustes).'),
    ),
    card(
      'Mano y bolsa',
      p(`Tienes una mano de <b>${HAND_SIZE} fichas</b> (unidades y objetos) sacadas de la bolsa de tu facción; la primera trae al menos 3 unidades. Al terminar el turno robas hasta volver a tener ${HAND_SIZE}. Cuando la bolsa se vacía, juegas con lo que te quede.`),
    ),
    card(
      'Casillas especiales',
      tileRow('deploy', ' Cada bando tiene dos, en su columna trasera; solo despliegas en las de tu color.'),
      tileRow('power', ''),
      tileRow('armor', ''),
      tileRow('ward', ''),
      tileRow('assault', ''),
      p(`Fuerza, Bastión y Égida benefician a la unidad mientras esté encima. El Asedio (+${TILE_ASSAULT} por unidad) beneficia a todo tu bando.`),
    ),
    card(
      'Línea de visión',
      p('Un ataque a distancia no puede atravesar <b>unidades enemigas en pie</b> ni <b>cristales enemigos</b>: tus aliados, los cuerpos derribados y los cristales rotos no estorban. La línea va del centro de una casilla al del objetivo y basta con que roce una casilla ocupada para cortarse.'),
      p('A distancia 1 y en la diagonal inmediata siempre hay visión. Curar y usar objetos no la necesitan, y el tiro en parábola de la Morterista tampoco.'),
    ),
    card(
      'Combate',
      p('Daño = <b>poder × (1 − resistencia)</b>. Hay daño <b>físico</b> y <b>mágico</b>, y cada unidad tiene resistencia a cada tipo (máximo 90 %). Los cristales no tienen resistencias.'),
      p('Antes de confirmar un ataque, curación u objeto verás una <b>vista previa exacta</b>: el daño, la curación y si alguien caerá. En el móvil, toca el objetivo y después <b>Confirmar</b> (o tócalo otra vez); con ratón, pasa por encima para ver la vista previa y haz clic.'),
      p('Puedes <b>deshacer</b> cualquier acción del turno en curso. Al terminar el turno ya no hay vuelta atrás.'),
    ),
    card(
      'Derribos, revivir y pisotear',
      h('div', { class: 'ill' }, tk(unitSVG('alba_guardian', 0)), h('span', { style: { fontSize: '1.6rem' } }, '→'), h('span', { class: 'tk', style: { filter: 'grayscale(1) brightness(.65)', transform: 'rotate(-14deg)' }, html: unitSVG('alba_guardian', 0) })),
      ul(
        'Una unidad a 0 de vida queda <b>derribada (KO)</b>: no actúa ni tapa la visión, pero ocupa la casilla.',
        'Un <b>sanador</b> o una <b>poción</b> (desde cualquier parte) puede revivirla. Conserva su equipo.',
        'Si cualquier unidad <b>se mueve encima</b> del cuerpo, lo <b>pisotea</b> y la elimina para siempre. Los sanadores no pisotean a los suyos: los reviven.',
        'Nadie puede entrar en una casilla de despliegue rival, ni para pisotear: un cuerpo enemigo que esté ahí se destruye <b>atacándolo desde una casilla vecina</b>. Si despliegas en una casilla propia con un cuerpo encima, lo pisoteas.',
        'Si nadie la revive, desaparece <b>al final del siguiente turno de su dueño</b>.',
        'Los hechizos de área destruyen los cuerpos enemigos que ya estaban en el suelo.',
        'Las unidades derribadas <b>no cuentan</b> para seguir en la partida: si un jugador no tiene unidades en pie ni en su mano o su bolsa, pierde.',
      ),
    ),
    card(
      'Objetos',
      ul(
        '<b>Equipo</b>: arma (+poder), armadura (+res. física), talismán (+res. mágica y vida) y otros. Se aplica a un aliado vivo, una pieza de cada tipo, para toda la partida.',
        '<b>Pociones</b>: curan 1000 o reviven con 100, a cualquier distancia.',
        '<b>Hechizos de área</b>: afectan a las 9 casillas alrededor del objetivo.',
        '<b>Pergamino</b>: el siguiente ataque o curación de la unidad se triplica.',
      ),
    ),
    card(
      'Erosión (regla anti-bloqueo)',
      p(`Desde el <b>turno ${EROSION_TURN}</b>, al empezar cada turno los cristales del jugador activo pierden vida: ${EROSION_STEP}, ${EROSION_STEP}, ${EROSION_STEP * 2}, ${EROSION_STEP * 2}, ${EROSION_STEP * 3}… Así ninguna partida se eterniza.`),
    ),
    card(
      'Consejos',
      ul(
        'Pon una unidad en una casilla de Asedio antes de atacar cristales; protege los tuyos con tanques.',
        'Tus tanques tapan la línea de visión de los tiradores rivales: úsalos de escudo.',
        'Un sanador detrás de la línea vale oro: revivir cuesta 1 acción y devuelve una unidad entera.',
        'Pisotea los cuerpos enemigos antes de que los revivan.',
        'Toca una unidad rival para ver su alcance de amenaza (casillas rojas tenues).',
      ),
    ),
  );
}

function factionTab(fid: string): HTMLElement {
  const f = FACTIONS.find((k) => k.id === fid)!;
  const units = h('div', { class: 'card' });
  for (const u of f.units) {
    const d = unitDef(u);
    units.append(
      h(
        'div',
        { class: 'unitrow' },
        h('span', { class: 'tk', html: unitSVG(u, 0) }),
        h('div', { class: 'uhead' }, h('b', null, d.name), h('small', null, `${ROLE_NAMES[d.role]} · ×${d.count} en la bolsa`)),
        unitStatsGrid(d),
        h('div', null, abilityBlock(d), h('div', { class: 'ability', style: { color: 'var(--muted)', fontStyle: 'italic', marginTop: '2px' } }, d.blurb)),
      ),
    );
  }
  const items = h('div', { class: 'card' });
  for (const i of f.items) {
    const it = itemDef(i);
    items.append(
      h(
        'div',
        { class: 'unitrow' },
        h('span', { class: 'itm', html: itemSVG(i) }),
        h('div', { class: 'uhead' }, h('b', null, it.name), h('small', null, `${itemKindName(it)} · ×${it.count}`)),
        h('div', { class: 'ability' }, it.desc),
      ),
    );
  }
  const total = f.units.reduce((t, u) => t + unitDef(u).count, 0) + f.items.reduce((t, i) => t + itemDef(i).count, 0);
  return h(
    'div',
    { class: 'rules' },
    h('div', { class: 'card' }, h('b', { style: { color: f.color, fontFamily: 'var(--display)', fontSize: '1.2rem' } }, f.name), h('p', { style: { color: 'var(--muted)', margin: '4px 0 0' } }, `«${f.motto}» · ${f.style} · Bolsa de ${total} fichas.`)),
    h('h3', { class: 'section' }, 'Unidades'),
    units,
    h('h3', { class: 'section' }, 'Objetos'),
    items,
  );
}

export function rulesScreen(onBack: () => void): HTMLElement {
  const root = h('div', { class: 'screen', 'data-screen': 'rules' });
  const inner = h('div', { class: 'screen-inner' });
  const body = h('div');
  const tabs = h('div', { class: 'tabs' });
  const ids = ['rules', ...FACTIONS.map((f) => f.id)];
  let cur = 'rules';
  const render = () => {
    const hadFocus = tabs.contains(document.activeElement);
    tabs.replaceChildren(
      ...ids.map((id) =>
        h(
          'button',
          {
            class: `chip ${cur === id ? 'sel' : ''}`,
            'aria-pressed': String(cur === id),
            'data-tab': id,
            onclick: () => {
              audio.play('click');
              cur = id;
              render();
              root.scrollTop = 0;
            },
          },
          id === 'rules' ? 'Reglas' : FACTIONS.find((f) => f.id === id)!.name,
        ),
      ),
    );
    body.replaceChildren(cur === 'rules' ? rulesTab() : factionTab(cur));
    if (hadFocus) tabs.querySelector<HTMLElement>('.sel')?.focus();
  };
  render();
  inner.append(topbar('Cómo se juega', onBack), tabs, body);
  root.append(inner);
  return root;
}

// ───────────── Ajustes ─────────────

export function settingsScreen(st: Settings, save: () => void, onClearSave: (() => void) | null, onBack: () => void): HTMLElement {
  const toggle = (get: () => boolean, set: (v: boolean) => void, attr: string) => {
    const b = h('button', { class: `toggle ${get() ? 'on' : ''}`, role: 'switch', 'aria-checked': String(get()), 'data-setting': attr });
    b.onclick = () => {
      set(!get());
      save();
      b.classList.toggle('on', get());
      b.setAttribute('aria-checked', String(get()));
      audio.play('click');
    };
    return b;
  };
  let rowId = 0;
  // El título y la descripción de cada fila dan nombre y descripción accesibles a su control.
  const row = (title: string, desc: string, ctl: HTMLElement) => {
    const id = `set-${++rowId}`;
    // Solo los controles sin texto propio (interruptores, grupos) toman el título como nombre.
    if (!ctl.hasAttribute('aria-label') && (ctl.getAttribute('role') === 'group' || !ctl.textContent?.trim())) ctl.setAttribute('aria-labelledby', `${id}-t`);
    if (desc) ctl.setAttribute('aria-describedby', `${id}-d`);
    return h('div', { class: 'setting' }, h('div', null, h('b', { id: `${id}-t` }, title), h('small', { id: `${id}-d` }, desc)), ctl);
  };
  const vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(st.volume), 'aria-label': 'Volumen' }) as HTMLInputElement;
  vol.oninput = () => {
    st.volume = Number(vol.value);
    audio.setVolume(st.volume);
    save();
  };
  vol.onchange = () => audio.play('hit');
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
              audio.play('click');
            },
          },
          String(n),
        ),
      ),
    );
    if (hadFocus) seg.querySelector<HTMLElement>('.on')?.focus();
  };
  renderSeg();
  const clearBtn = onClearSave ? h('button', { class: 'btn danger small', onclick: () => { onClearSave(); clearBtn!.remove(); } }, 'Borrar') : null;
  const root = h('div', { class: 'screen', 'data-screen': 'settings' });
  root.append(
    h(
      'div',
      { class: 'screen-inner', style: { maxWidth: '640px' } },
      topbar('Ajustes', onBack),
      h(
        'div',
        { class: 'card' },
        row('Sonido', 'Efectos sintetizados en el navegador.', toggle(() => st.sound, (v) => { st.sound = v; audio.setEnabled(v); }, 'sound')),
        row('Volumen', '', vol),
        row('Animaciones rápidas', 'Reduce a la mitad la duración de los efectos.', toggle(() => st.fast, (v) => (st.fast = v), 'fast')),
        row('Acciones del primer turno', 'Quien empieza juega su primer turno con 3 acciones (regla original) o con 5. Se aplica a partidas nuevas.', seg),
        row('Mostrar amenaza rival', 'Al tocar una unidad enemiga, sombrea las casillas que podría atacar.', toggle(() => st.showThreat, (v) => (st.showThreat = v), 'threat')),
        row('Girar tablero (2 jugadores)', 'Cada jugador ve su lado del tablero más cerca en su turno.', toggle(() => st.flip, (v) => (st.flip = v), 'flip')),
        clearBtn ? row('Partida guardada', 'Elimina la partida en curso.', clearBtn) : null,
      ),
      h(
        'div',
        { class: 'card about' },
        h('h3', null, 'Acerca de'),
        h('p', null, `Cristalia ${__APP_VERSION__} · juego original: código, arte, textos y sonido propios.`),
        h('p', null, 'No recoge datos: la partida en curso y los ajustes se guardan solo en este dispositivo.'),
        h(
          'div',
          { class: 'links' },
          // En la app de tienda la política se abre dentro de la propia app (tiene enlace para volver al juego).
          h('a', { class: 'btn ghost small', href: './privacidad.html', ...(import.meta.env.MODE === 'native' ? {} : { target: '_blank', rel: 'noopener' }) }, 'Privacidad'),
          h('button', { class: 'btn ghost small', 'data-act': 'licenses', onclick: () => showLicenses(document.getElementById('app') ?? root) }, 'Licencias'),
        ),
      ),
    ),
  );
  return root;
}

function showLicenses(host: HTMLElement): void {
  const pre = h('pre', { class: 'licenses', tabindex: 0 }, 'Cargando…');
  infoDialog(host, 'Licencias', pre);
  fetch('./licencias.txt')
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((t) => (pre.textContent = t))
    .catch(() => (pre.textContent = 'Tipografías Cinzel y Nunito, con licencia SIL Open Font License 1.1.'));
}

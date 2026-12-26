// El mundo: cada mapa es un lugar. Escenario en capas (fondo, objetos en los bordes y detalles vivos).
// Los detalles se animan en world.css solo con transform y opacity, y se paran con la pestaña oculta.
import { INK } from './puppets';

const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w: number, h: number, inner: string) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`;

const PROPS = {
  tree: (a: string, b: string) =>
    svg(120, 130, `<ellipse cx="60" cy="120" rx="34" ry="8" fill="${INK}" opacity="0.18"/><rect x="53" y="84" width="14" height="34" rx="5" fill="#8a5730" ${O}/><circle cx="38" cy="62" r="28" fill="${b}" ${O}/><circle cx="82" cy="62" r="28" fill="${b}" ${O}/><circle cx="60" cy="40" r="32" fill="${a}" ${O}/><path d="M40 34 Q50 18 66 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.45"/>`),
  reeds: svg(80, 120, `<path d="M20 118 Q18 70 26 36 M40 118 Q40 60 38 22 M58 118 Q62 76 54 44" fill="none" stroke="#3f8a4a" stroke-width="5" stroke-linecap="round"/><rect x="20" y="24" width="11" height="26" rx="5.5" fill="#8a5730" ${O}/><rect x="32" y="8" width="11" height="28" rx="5.5" fill="#8a5730" ${O}/><rect x="49" y="32" width="11" height="24" rx="5.5" fill="#8a5730" ${O}/><path d="M30 118 Q8 96 6 70 Q22 88 34 118 Z M50 118 Q70 100 76 78 Q58 92 46 118 Z" fill="#5fae4a" ${O}/>`),
  rock: (c: string, d: string) => svg(100, 70, `<path d="M8 58 Q4 30 28 20 Q46 6 66 18 Q94 26 92 58 Q50 70 8 58 Z" fill="${c}" ${O}/><path d="M56 22 Q84 30 86 56 Q70 60 60 58 Q72 40 56 22 Z" fill="${d}" opacity="0.7"/><path d="M26 30 Q36 20 48 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>`),
  lily: svg(90, 60, `<path d="M45 6 Q86 8 84 32 Q80 54 45 54 Q10 54 6 32 Q6 14 30 8 L42 30 Z" fill="#4fb968" ${O}/><path d="M56 26 q-10 -14 2 -18 q10 6 -2 18 Z M56 26 q14 -8 18 2 q-6 10 -18 -2 Z M56 26 q-2 14 -12 12 q-4 -10 12 -12 Z" fill="#ff9ec4" ${O}/><circle cx="57" cy="26" r="4" fill="#ffd23f"/>`),
  lighthouse: svg(90, 190, `<path d="M8 184 Q6 160 30 156 L62 156 Q84 160 82 184 Z" fill="#6b6f8a" ${O}/><path d="M30 160 L36 62 H54 L60 160 Z" fill="#fff4d9" ${O}/><path d="M34.5 86 H55.5 L57 110 H33 Z M32 132 H58 L59.5 156 H30.5 Z" fill="#ff6258"/><path d="M30 160 L36 62 H54 L60 160 Z" fill="none" ${O}/><rect x="30" y="54" width="30" height="10" rx="3" fill="#3d4a6b" ${O}/><rect x="34" y="30" width="22" height="26" rx="4" fill="#ffe27a" ${O}/><path d="M45 30 V56" stroke="${INK}" stroke-width="2.4"/><path d="M30 32 L45 10 L60 32 Z" fill="#ff6258" ${O}/><circle cx="45" cy="9" r="4" fill="#ffc83d" ${O}/>`),
  post: svg(60, 110, `<rect x="20" y="20" width="20" height="84" rx="6" fill="#a8703f" ${O}/><path d="M22 34 H38 M22 46 H38" stroke="#fff4d9" stroke-width="5"/><ellipse cx="30" cy="20" rx="12" ry="6" fill="#c98f58" ${O}/><path d="M6 104 q12 -8 24 0 t24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`),
  column: svg(80, 150, `<ellipse cx="40" cy="140" rx="34" ry="8" fill="${INK}" opacity="0.18"/><rect x="12" y="122" width="56" height="18" rx="5" fill="#cfd6c4" ${O}/><path d="M20 122 V44 L30 34 L44 42 L60 30 V122 Z" fill="#e4ead8" ${O}/><path d="M32 122 V44 M48 122 V42" stroke="#aab59a" stroke-width="3"/><path d="M18 70 Q30 62 34 76 Q46 66 52 80 Q60 72 62 86 L62 60 Q40 50 18 58 Z" fill="#5fae4a" ${O}/>`),
  fern: svg(120, 110, `<path d="M60 108 Q40 60 8 46 Q34 74 50 108 Z M60 108 Q56 50 34 12 Q50 56 56 108 Z M60 108 Q70 50 96 14 Q72 58 66 108 Z M62 108 Q84 66 114 54 Q88 78 72 108 Z" fill="#3f9a5a" ${O}/><path d="M60 108 Q56 60 60 28 Q66 62 64 108 Z" fill="#6fcf6a" ${O}/>`),
  bush: svg(120, 90, `<path d="M8 82 Q2 56 22 48 Q24 26 48 30 Q58 12 80 26 Q104 22 106 48 Q122 60 112 82 Z" fill="#4fae5a" ${O}/><circle cx="34" cy="52" r="7" fill="#ff9ec4" ${O}/><circle cx="66" cy="40" r="7" fill="#fff" ${O}/><circle cx="90" cy="58" r="7" fill="#ffc83d" ${O}/><circle cx="54" cy="66" r="6" fill="#b06cff" ${O}/>`),
};

type Prop = [svg: string, css: string];

/**
 * En vertical los objetos asoman por los bordes, a los lados del tablero. En apaisado (`land`) ese sitio no existe:
 * se agrupan enteros en la columna de la derecha, sobre el panel.
 */
type SideProp = [svg: string, cls: 'big' | 'low', css: string];

const SCENES: Record<string, { props: Prop[]; land: SideProp[]; amb: string }> = {
  vado: {
    props: [
      [PROPS.tree('#ffb347', '#f08a3c'), 'left:-7vmin;top:9%;width:26vmin'],
      [PROPS.tree('#ffcf5a', '#f6a23c'), 'right:-8vmin;top:30%;width:24vmin'],
      [PROPS.reeds, 'left:-2vmin;top:46%;width:13vmin'],
      [PROPS.rock('#b9a7a0', '#8f7d80'), 'right:-3vmin;top:62%;width:17vmin'],
      [PROPS.lily, 'left:1vmin;top:70%;width:13vmin'],
      [PROPS.reeds, 'right:1vmin;top:10%;width:11vmin'],
      [PROPS.rock('#c9b8a8', '#9a8a86'), 'left:-4vmin;top:86%;width:20vmin'],
      [PROPS.tree('#ff9f4a', '#e0782e'), 'right:-9vmin;top:80%;width:28vmin'],
    ],
    land: [
      [PROPS.tree('#ffcf5a', '#f6a23c'), 'big', 'right:3%'],
      [PROPS.reeds, 'low', 'left:3%;width:25%;margin-bottom:1.25rem'],
      [PROPS.rock('#b9a7a0', '#8f7d80'), 'low', 'left:20%;width:42%'],
      [PROPS.lily, 'low', 'right:2%;width:31%'],
    ],
    amb:
      [8, 22, 37, 55, 71, 88].map((y, i) => `<i class="amb a-glint" style="top:${y}%;left:${[6, 84, 3, 90, 10, 80][i]}%;animation-delay:${-i * 1.3}s"></i>`).join('') +
      [0, 1, 2].map((i) => `<i class="amb a-leaf" style="top:${[12, 48, 76][i]}%;animation-delay:${-i * 5}s;animation-duration:${15 + i * 3}s"></i>`).join(''),
  },
  faro: {
    props: [
      [PROPS.lighthouse, 'right:1vmin;top:4%;width:15vmin'],
      [PROPS.rock('#7f86a6', '#565c7d'), 'left:-5vmin;top:20%;width:22vmin'],
      [PROPS.post, 'left:1vmin;top:50%;width:9vmin'],
      [PROPS.post, 'right:2vmin;top:60%;width:9vmin'],
      [PROPS.rock('#8d93b3', '#5e6488'), 'right:-6vmin;top:82%;width:24vmin'],
      [PROPS.rock('#7f86a6', '#565c7d'), 'left:-4vmin;top:80%;width:18vmin'],
    ],
    land: [
      [PROPS.lighthouse, 'big', 'right:14%'],
      [PROPS.rock('#8d93b3', '#5e6488'), 'low', 'left:4%;width:46%'],
      [PROPS.post, 'low', 'right:8%;width:19%'],
    ],
    amb:
      `<i class="amb a-beam"></i>` +
      [26, 40, 56, 70, 86, 94].map((y, i) => `<i class="amb a-wave" style="top:${y}%;left:${[4, 78, 10, 84, 2, 60][i]}%;animation-delay:${-i * 1.1}s"></i>`).join('') +
      [0, 1, 2, 3, 4].map((i) => `<i class="amb a-star" style="top:${[3, 7, 2, 10, 5][i]}%;left:${[12, 30, 52, 66, 44][i]}%;animation-delay:${-i * 0.9}s"></i>`).join(''),
  },
  jardin: {
    props: [
      [PROPS.column, 'left:-2vmin;top:8%;width:14vmin'],
      [PROPS.fern, 'right:-6vmin;top:20%;width:24vmin'],
      [PROPS.bush, 'left:-7vmin;top:42%;width:24vmin'],
      [PROPS.column, 'right:-1vmin;top:52%;width:13vmin'],
      [PROPS.lily, 'left:2vmin;top:74%;width:13vmin'],
      [PROPS.fern, 'left:-8vmin;top:84%;width:26vmin'],
      [PROPS.bush, 'right:-8vmin;top:84%;width:26vmin'],
    ],
    land: [
      [PROPS.column, 'big', 'right:16%'],
      [PROPS.fern, 'low', 'left:0;width:52%'],
      [PROPS.bush, 'low', 'right:0;width:47%'],
    ],
    amb:
      `<i class="amb a-shaft" style="left:8%"></i><i class="amb a-shaft" style="left:58%;animation-delay:-4s"></i>` +
      [0, 1, 2, 3, 4, 5, 6].map((i) => `<i class="amb a-fly" style="top:${[14, 30, 46, 60, 74, 88, 22][i]}%;left:${[8, 88, 4, 92, 12, 84, 50][i]}%;animation-delay:${-i * 1.7}s"></i>`).join('') +
      [0, 1, 2].map((i) => `<i class="amb a-petal" style="left:${[10, 86, 4][i]}%;animation-delay:${-i * 4}s"></i>`).join(''),
  },
};

/** Escenario de un mapa. */
export function sceneHTML(mapId: string): string {
  const sc = SCENES[mapId] ?? SCENES.vado;
  const props = sc.props.map(([s, css]) => `<span class="sc-prop pt" style="${css}">${s}</span>`).join('');
  return `<div class="scene sc-${SCENES[mapId] ? mapId : 'vado'}" aria-hidden="true">${props}${sc.amb}</div>`;
}

/**
 * Decorado de la columna derecha en apaisado: un objeto alto arriba (`big`) y los bajos (`low`) apoyados justo
 * encima de la tarjeta de información.
 */
export function sideSceneHTML(mapId: string): string {
  const sc = SCENES[mapId] ?? SCENES.vado;
  return sc.land.map(([s, cls, css]) => `<span class="sc-side ${cls}" style="${css}">${s}</span>`).join('');
}

/** Fondo del menú: cielo de tarde, sol y nubes. */
export function skyHTML(): string {
  const cloud = svg(140, 60, `<path d="M18 52 Q2 50 6 36 Q10 24 26 28 Q30 10 50 12 Q66 2 82 16 Q104 10 110 30 Q134 30 132 44 Q130 54 116 52 Z" fill="#fff" opacity="0.92"/>`);
  return (
    `<div class="scene sc-sky" aria-hidden="true"><i class="sky-sun"></i>` +
    [0, 1, 2].map((i) => `<span class="amb a-cloud" style="top:${[7, 20, 31][i]}%;width:${[34, 24, 28][i]}vmin;animation-delay:${[-10, -42, -70][i]}s;animation-duration:${[90, 120, 105][i]}s">${cloud}</span>`).join('') +
    `</div>`
  );
}

/**
 * Pausa los detalles vivos cuando la pestaña no se ve y los reanuda al volver.
 *
 * Se paran los bucles (ambiente, latidos, respiración) y lo que mueve el código (gestos, efectos). Las
 * animaciones de entrada de la hoja de estilos terminan siempre: si se congelaran, una pantalla que arranca
 * oculta se quedaría invisible, a medio aparecer.
 */
export function watchVisibility(): void {
  const held = new Set<Animation>();
  let timer = 0;
  const pauseLoops = () => {
    for (const a of document.getAnimations()) {
      if (a.playState !== 'running') continue;
      if (!(a instanceof CSSAnimation) || a.effect?.getComputedTiming().iterations === Infinity) {
        a.pause();
        held.add(a);
      }
    }
  };
  const set = () => {
    clearInterval(timer);
    if (document.visibilityState !== 'visible') {
      pauseLoops();
      // Lo que empiece a moverse mientras sigue oculta (otra pantalla, el turno del rival) también se para.
      timer = window.setInterval(pauseLoops, 1000);
    } else {
      for (const a of held) if (a.playState === 'paused') a.play();
      held.clear();
    }
  };
  document.addEventListener('visibilitychange', set);
  set();
}

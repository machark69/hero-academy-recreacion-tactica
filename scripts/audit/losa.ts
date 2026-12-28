// Una figura sobre su losa y su peana, con las medidas de la casilla del juego: la usan la lámina y la prueba de siluetas.
import { readFileSync } from 'node:fs';
import { UNITS } from '../../src/engine/index';
import { pedestalSVG } from '../../src/ui/art';
import { puppetSVG } from '../../src/ui/puppets';

export type Unit = (typeof UNITS)[number];

export const LOSA_CSS = `${readFileSync(new URL('../../src/ui/puppets.css', import.meta.url), 'utf8')}
  .c{position:relative;width:var(--w);height:var(--w);background:#c9d0d8;border-radius:12%}
  .ped{position:absolute;left:12%;width:76%;bottom:10%}
  .ped svg{display:block;width:100%;height:auto}
  .fg{position:absolute;left:6%;width:88%;top:-19.5%;height:102%}
  .t1 .fg{transform:scaleX(-1)}
  .gray{filter:grayscale(1)}
  .st-cheer .pup .p-fig{animation:none}`;

export const cell = (u: Unit, px: number, lod: 0 | 1, o: { team?: 0 | 1; cls?: string } = {}): string =>
  `<div class="c ${o.cls ?? ''} t${o.team ?? 0}" style="--w:${px}px"><div class="ped">${pedestalSVG(o.team ?? 0)}</div><div class="fg">${puppetSVG(u.id, u.faction, { lod })}</div></div>`;

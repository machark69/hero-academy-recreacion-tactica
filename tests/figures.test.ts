// Dibujo de las figuras del kit: poses completas, dos proporciones de verdad y degradados que no chocan entre copias.
import { describe, expect, it } from 'vitest';
import { unitDef } from '../src/engine';
import { FIGS, puppetSVG } from '../src/ui/puppets';

const LODS = [0, 1] as const;
const draw = (id: string, lod: 0 | 1) => puppetSVG(id, unitDef(id).faction, { lod });
const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
/** Contenido del grupo `<g class="…">`, contando los grupos anidados. */
function group(svg: string, cls: string): string {
  const from = svg.search(new RegExp(`<g class="${cls}[ "]`));
  let depth = 0;
  for (const m of svg.slice(from).matchAll(/<(\/?)g[ >]/g)) {
    depth += m[1] ? -1 : 1;
    if (!depth) return svg.slice(from, from + m.index);
  }
  return '';
}

describe.each(Object.keys(FIGS))('Figura %s', (id) => {
  it.each(LODS)('tiene todas las piezas y expresiones (lod %i)', (lod) => {
    const svg = draw(id, lod);
    for (const cls of ['p-fig', 'p-body', 'p-head', 'p-eyes', 'e-open', 'e-joy', 'e-hurt', 'e-ko']) expect(group(svg, cls), cls).not.toBe('');
    expect(group(svg, 'e-open')).not.toMatch(/<(circle|ellipse)/);
  });

  it('la compacta no es la esbelta encogida: el cuerpo es otro dibujo', () => {
    const body = (lod: 0 | 1) => group(draw(id, lod), 'p-body').replace(/url\(#\w+\)/g, '');
    expect(body(0)).not.toBe(body(1));
  });

  it.each(LODS)('cada copia trae sus propios degradados (lod %i)', (lod) => {
    const [a, b] = [draw(id, lod), draw(id, lod)];
    expect(new Set([...ids(a), ...ids(b)]).size).toBe(ids(a).length + ids(b).length);
    for (const [, ref] of a.matchAll(/url\(#([^)]+)\)/g)) expect(ids(a)).toContain(ref);
  });

  it('el contorno de la compacta es siempre la línea de dibujo', () => {
    const svg = draw(id, 0);
    expect(svg).not.toContain('#2b1a3d');
    for (const [tag] of svg.matchAll(/<(path|circle)[^>]*stroke="[^>]*>/g)) if (!tag.includes('fill="none"')) expect(tag).toContain('stroke="#161c26"');
  });
});

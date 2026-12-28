// Las piernas: toda figura sabe andar, y sus cortes caen dentro de su imagen y por debajo de la cadera.
import { expect, it } from 'vitest';
import { UNITS } from '../src/engine';
import { GAITS } from '../src/ui/legs';
import { puppetSVG } from '../src/ui/puppets';

it('hay andares para cada unidad y ninguno de más', () => {
  expect(Object.keys(GAITS).sort()).toEqual(UNITS.map((u) => u.id).sort());
});

it.each(UNITS.map((u) => u.id))('%s: contornos cerrados, dentro de la imagen y colgados de su cadera', (id) => {
  const svg = puppetSVG(id);
  const [w, h] = ['width', 'height'].map((k) => Number(new RegExp(` ${k}="([\\d.]+)"`).exec(svg.slice(svg.indexOf('<image')))![1]));
  const wide = (w / h) * 360;
  const { legs, back } = GAITS[id];
  for (const [hx, hy, outline] of legs) {
    const v = outline.split(' ').map(Number);
    const xs = v.filter((_, i) => !(i % 2));
    const ys = v.filter((_, i) => i % 2);
    expect(v.length % 2).toBe(0);
    expect(v.length).toBeGreaterThanOrEqual(6);
    expect(v.every(Number.isFinite)).toBe(true);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-4);
    expect(Math.max(...xs)).toBeLessThanOrEqual(wide + 4);
    // Llega al suelo (las patas de atrás del jabalí, por la perspectiva, algo antes).
    expect(Math.max(...ys)).toBeGreaterThan(340);
    expect(hx).toBeGreaterThan(Math.min(...xs));
    expect(hx).toBeLessThan(Math.max(...xs));
    expect(hy).toBeLessThan(Math.min(...ys) + 30);
  }
  if (back) expect(back[1].split(' ').length % 2).toBe(0);
});

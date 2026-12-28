// Las figuras: cada unidad tiene su imagen, con las medidas que dice el código, y sale entera en la casilla y en el retrato.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPS, UNITS } from '../src/engine';
import { portraitSVG } from '../src/ui/art';
import { puppetSVG, wound } from '../src/ui/puppets';

const DIR = new URL('../src/ui/arte/', import.meta.url);

/** Ancho y alto de un WebP con transparencia (cabecera VP8X). */
const size = (b: Buffer): [number, number] => {
  expect(b.toString('latin1', 12, 16)).toBe('VP8X');
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
};
const num = (svg: string, k: string) => Number(new RegExp(` ${k}="([-\\d.]+)"`).exec(svg.slice(svg.indexOf('<image')))![1]);

it('hay una imagen por unidad y un escenario por mapa, y ninguna de más', () => {
  expect(readdirSync(DIR).sort()).toEqual([...UNITS.map((u) => `${u.id}.webp`), ...MAPS.map((m) => `fondo-${m.id}.webp`)].sort());
});

it('el castigo se nota en el cuerpo con los mismos cortes que la barra de vida', () => {
  expect([1, 0.9, 0.61, 0.6, 0.31, 0.3, 0].map(wound)).toEqual(['', 'w0', 'w0', 'w1', 'w1', 'w2', 'w2']);
  // Cada copia recorta sus heridas con su propia silueta: dos figuras iguales no comparten máscara.
  const ids = [puppetSVG('alba_heraldo'), puppetSVG('alba_heraldo')].map((s) => /mask id="(\w+)"[\s\S]*mask="url\(#\1\)"/.exec(s)?.[1]);
  expect(ids[0]).toBeTruthy();
  expect(ids[0]).not.toBe(ids[1]);
});

describe.each(UNITS.map((u) => u.id))('Figura %s', (id) => {
  const file = readFileSync(new URL(`${id}.webp`, DIR));

  it('la imagen mide lo que dice el código y pesa poco', () => {
    const [w, h] = size(file);
    const svg = puppetSVG(id);
    expect(h).toBe(360);
    expect(num(svg, 'width') / num(svg, 'height')).toBeCloseTo(w / h, 2);
    expect(file.length).toBeLessThan(20 * 1024);
  });

  it('pisa el suelo de su lienzo y su cuerpo queda dentro', () => {
    const svg = puppetSVG(id);
    expect(svg).toContain('translate(50 104)');
    expect(Math.abs(num(svg, 'y') + num(svg, 'height'))).toBeLessThan(1);
    // Astas y capas pueden asomar un poco por los lados, nunca hasta la casilla de al lado.
    expect(num(svg, 'x')).toBeGreaterThan(-66);
    expect(num(svg, 'x') + num(svg, 'width')).toBeLessThan(66);
  });

  it('su retrato usa la misma imagen, recortada por su marco', () => {
    const p = portraitSVG(id, 1);
    expect(p).toContain(`${id}`);
    expect(p).toContain('scale(-1 1)');
    expect(p).toMatch(/clip-path="url\(#pf\d+\)"/);
  });
});

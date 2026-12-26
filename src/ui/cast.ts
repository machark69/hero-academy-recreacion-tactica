// El elenco: carácter de cada unidad y textos cortos de la interfaz. Las reglas y las cifras viven en el motor.
import { factionDef } from '../engine';
import type { ItemDef } from '../engine';

export interface Persona {
  /** Epíteto de dos o tres palabras. */
  epithet: string;
  traits: [string, string, string];
  /** Frase de cinco palabras o menos. */
  phrase: string;
  /** Lo que hace en el juego, en una línea. */
  does: string;
}

export const CAST: Record<string, Persona> = {
  alba_guardian: { epithet: 'Muro con bigote', traits: ['terco', 'protector', 'dormilón'], phrase: '¡De aquí no pasa nadie!', does: 'Empuja al enemigo una casilla.' },
  alba_ballestera: { epithet: 'Ojo de halcón', traits: ['precisa', 'burlona', 'impaciente'], phrase: 'Uno… y diana.', does: 'De lejos pega fuerte; de cerca, la mitad.' },
  alba_clariga: { epithet: 'Luz que abraza', traits: ['dulce', 'valiente', 'despistada'], phrase: 'Arriba, que yo te curo.', does: 'Cura mucho y levanta a los caídos.' },
  alba_heraldo: { epithet: 'Trompeta del trueno', traits: ['presumido', 'ruidoso', 'leal'], phrase: '¡Atención, que truena!', does: 'Su rayo salta a dos enemigos más.' },
  alba_paladina: { epithet: 'Corazón del Alba', traits: ['noble', 'serena', 'incansable'], phrase: 'Juntos no caemos.', does: 'Cada turno cura a los aliados de al lado.' },
  marea_coloso: { epithet: 'Arrecife con patas', traits: ['lento', 'tierno', 'inamovible'], phrase: 'Mmm… aquí estoy bien.', does: 'Se cura un poco cada turno.' },
  marea_arponera: { epithet: 'Pescadora de problemas', traits: ['atrevida', 'risueña', 'cabezota'], phrase: '¡Ven aquí, pececito!', does: 'Su arpón arrastra al enemigo hacia ella.' },
  marea_sirena: { epithet: 'Voz de la marea', traits: ['coqueta', 'cariñosa', 'dramática'], phrase: 'La, la, la… ¡duerme!', does: 'Cura a los suyos; su canto debilita al rival.' },
  marea_hechicera: { epithet: 'Farol del fondo', traits: ['misteriosa', 'golosa', 'tímida'], phrase: 'Tu fuerza… ¡qué rica!', does: 'Roba vida: se cura al hacer daño.' },
  marea_leviatan: { epithet: 'Hambre con aletas', traits: ['glotón', 'juguetón', 'bruto'], phrase: '¿Eso se come?', does: 'Se come a los caídos y crece.' },
  forja_automata: { epithet: 'Lata con corazón', traits: ['obediente', 'curioso', 'torpe'], phrase: 'Bip. Rompo cristal. Bop.', does: 'Golpea más fuerte a los cristales.' },
  forja_mosquetera: { epithet: 'Pólvora y pluma', traits: ['chula', 'certera', 'bromista'], phrase: 'Dos pájaros, un tiro.', does: 'Su bala atraviesa y da al de detrás.' },
  forja_mecanica: { epithet: 'Manos de tuerca', traits: ['apañada', 'optimista', 'manchada'], phrase: '¡Esto lo arreglo yo!', does: 'Repara aliados… y también tu cristal.' },
  forja_morterista: { epithet: 'Trueno de bolsillo', traits: ['gruñón', 'calculador', 'sordo'], phrase: '¿Eh? ¡Fuego va!', does: 'Dispara por encima de todos y salpica.' },
  forja_coloso: { epithet: 'Caldera con puños', traits: ['enorme', 'bonachón', 'ruidoso'], phrase: '¡PUM! …Perdón.', does: 'Golpea el suelo: daña y empuja alrededor.' },
  espinas_bestia: { epithet: 'Abrazo que pincha', traits: ['gruñona', 'mimosa', 'cosquillosa'], phrase: '¡Sin abrazos, que pincho!', does: 'Quien la golpea de cerca se pincha.' },
  espinas_cazadora: { epithet: 'Sombra con arco', traits: ['sigilosa', 'competitiva', 'orgullosa'], phrase: 'Ya te he olido.', does: 'Remata a los heridos y corre mucho.' },
  espinas_druida: { epithet: 'Abuelo del bosque', traits: ['paciente', 'sabio', 'lento'], phrase: 'Despacito crece el roble.', does: 'Cura a un aliado y a quienes lo rodean.' },
  espinas_micomante: { epithet: 'Seta con secretos', traits: ['tímido', 'rarito', 'risueño'], phrase: 'Achís… ¡ups, esporas!', does: 'Sus esporas envenenan dos turnos.' },
  espinas_fiera: { epithet: 'Colmillo veloz', traits: ['fiera', 'leal', 'inquieta'], phrase: '¡Grrr… a correr!', does: 'Si derriba a alguien, ganas una acción.' },
};

/** La élite de cada facción hace de capitana: es su cara en el menú y en el marcador. */
export const leaderOf = (faction: string): string => factionDef(faction).units[4];

/** Lo que hace un objeto, en una línea. */
export function itemShort(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
      return { armor: 'Aguanta más los golpes.', weapon: 'Pega más fuerte.', ward: 'Aguanta más la magia.', boots: 'Se mueve una casilla más.', charm: 'Se cura un poco cada turno.' }[it.slot!];
    case 'potion':
      return 'Cura a un aliado o lo levanta.';
    case 'aoe':
      return 'Daña todo en un cuadrado de 3 × 3.';
    case 'scroll':
      return 'Su próximo golpe o cura vale mucho más.';
    case 'shell':
      return 'El próximo golpe le hace la mitad.';
  }
}

/** Rival fijo de la primera batalla guiada. */
export const GUIDE_RIVAL: Record<string, string> = { alba: 'espinas', marea: 'forja', forja: 'marea', espinas: 'alba' };

// ───────────── Textos de las hojas de detalle: frases cortas, nunca un párrafo ─────────────

/**
 * Parte la habilidad escrita en el motor en frases cortas: «Nombre: efecto. Otra frase.» pasa a ser
 * un título y una línea por frase.
 */
export function abilityLines(text: string): { title?: string; lines: string[] } {
  const out: { title?: string; lines: string[] } = { lines: [] };
  for (const sentence of text.split(/(?<=\.)\s+/)) {
    const m = /^([^:.]{2,24}):\s+(.*)$/.exec(sentence);
    if (m && !out.title && !out.lines.length) {
      out.title = m[1];
      out.lines.push(m[2].charAt(0).toUpperCase() + m[2].slice(1));
    } else if (m) out.lines.push(`${m[1]}.`, m[2].charAt(0).toUpperCase() + m[2].slice(1));
    else out.lines.push(sentence);
  }
  return out;
}

const pc = (v: number) => `${Math.round(v * 100)} %`;

/** Lo que hace un objeto, en cifras: una línea corta por efecto, sacada de sus datos. */
export function itemFacts(it: ItemDef): string[] {
  const f: string[] = [];
  if (it.powerPct) f.push(`+${pc(it.powerPct)} de poder.`);
  if (it.physRes) f.push(`+${pc(it.physRes)} de resistencia física.`);
  if (it.magRes) f.push(`+${pc(it.magRes)} de resistencia mágica.`);
  if (it.hpPct) f.push(`+${pc(it.hpPct)} de vida máxima.`);
  if (it.move) f.push(`+${it.move} de movimiento.`);
  if (it.regen) f.push(`Recupera ${it.regen} de vida cada turno.`);
  if (it.heal) f.push(`Cura ${it.heal} de vida.`);
  if (it.revive) f.push(`O levanta a un caído con ${it.revive}.`);
  if (it.kind === 'potion') f.push('Llega a cualquier casilla.');
  if (it.aoe) {
    f.push(`${it.aoe.dmg} de daño ${it.aoe.dmgType === 'mag' ? 'mágico' : 'físico'} en 3 × 3.`);
    if (it.aoe.crystalMult) f.push(`+${pc(it.aoe.crystalMult - 1)} contra cristales.`);
    if (it.aoe.allyHeal) f.push(`Cura ${it.aoe.allyHeal} a tus aliados.`);
    if (it.aoe.poison) f.push(`Envenena: ${it.aoe.poison.dmg} durante ${it.aoe.poison.turns} turnos.`);
    f.push('Destruye los cuerpos rivales.');
  }
  if (it.scrollMult) f.push(`Su próximo ataque o cura vale ×${it.scrollMult}.`);
  if (it.kind === 'shell') f.push('El próximo golpe le hace la mitad.');
  if (it.kind === 'equip') f.push('Una pieza de cada tipo por figura.');
  return f;
}

/** Sobre quién se usa un objeto. */
export function itemTarget(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
    case 'scroll':
    case 'shell':
      return 'Para un aliado en pie.';
    case 'potion':
      return 'Para un aliado herido o caído.';
    case 'aoe':
      return 'Apunta donde haya rivales.';
  }
}

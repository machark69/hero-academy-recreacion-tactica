// El elenco: carácter de cada unidad y textos cortos de la interfaz. Las reglas y las cifras viven en el motor.
import { factionDef } from '../engine';
import type { ItemDef } from '../engine';
import { pct } from './dom';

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
  alba_guardian: { epithet: 'Muro del Alba', traits: ['terco', 'protector', 'veterano'], phrase: 'Por aquí no se pasa.', does: 'Empuja al enemigo una casilla.' },
  alba_ballestera: { epithet: 'Ojo de halcón', traits: ['precisa', 'fría', 'impaciente'], phrase: 'Un disparo, una baja.', does: 'De lejos pega fuerte; de cerca, la mitad.' },
  alba_clariga: { epithet: 'Luz de guardia', traits: ['sobria', 'valiente', 'tenaz'], phrase: 'Arriba. Queda batalla.', does: 'Cura mucho y levanta a los caídos.' },
  alba_heraldo: { epithet: 'Trompeta del trueno', traits: ['altivo', 'estricto', 'leal'], phrase: 'El trueno me obedece.', does: 'Su rayo salta a dos enemigos más.' },
  alba_paladina: { epithet: 'Estandarte del Alba', traits: ['noble', 'serena', 'incansable'], phrase: 'Juntos no caemos.', does: 'Cada turno cura a los aliados de al lado.' },
  marea_coloso: { epithet: 'Arrecife en marcha', traits: ['lento', 'paciente', 'inamovible'], phrase: 'La marea espera. Yo también.', does: 'Se cura un poco cada turno.' },
  marea_arponera: { epithet: 'Arpón de altura', traits: ['atrevida', 'certera', 'cabezota'], phrase: 'Lo que engancho, vuelve.', does: 'Su arpón arrastra al enemigo hacia ella.' },
  marea_sirena: { epithet: 'Voz del oleaje', traits: ['hipnótica', 'orgullosa', 'implacable'], phrase: 'Escucha y baja el arma.', does: 'Cura a los suyos; su canto debilita al rival.' },
  marea_hechicera: { epithet: 'Farol del fondo', traits: ['misteriosa', 'calculadora', 'reservada'], phrase: 'Tu fuerza cambia de dueña.', does: 'Roba vida: se cura al hacer daño.' },
  marea_leviatan: { epithet: 'Hambre del abismo', traits: ['voraz', 'brutal', 'incansable'], phrase: 'Los caídos me alimentan.', does: 'Devora a los caídos y crece.' },
  forja_automata: { epithet: 'Ariete de bronce', traits: ['obediente', 'exacto', 'incansable'], phrase: 'Objetivo: cristal. Avanzo.', does: 'Golpea más fuerte a los cristales.' },
  forja_mosquetera: { epithet: 'Pólvora y pulso', traits: ['audaz', 'certera', 'disciplinada'], phrase: 'Dos blancos, un disparo.', does: 'Su bala atraviesa y da al de detrás.' },
  forja_mecanica: { epithet: 'Manos de tuerca', traits: ['ingeniosa', 'práctica', 'metódica'], phrase: 'Lo roto vuelve a servir.', does: 'Repara aliados y también tu cristal.' },
  forja_morterista: { epithet: 'Fuego de mortero', traits: ['gruñón', 'calculador', 'veterano'], phrase: 'Distancia medida. Fuego.', does: 'Dispara por encima de todos y salpica.' },
  forja_coloso: { epithet: 'Caldera de asedio', traits: ['enorme', 'implacable', 'ruidoso'], phrase: 'Apartaos o caed.', does: 'Golpea el suelo: daña y empuja alrededor.' },
  espinas_bestia: { epithet: 'Coraza de zarzas', traits: ['huraña', 'resistente', 'territorial'], phrase: 'Cada golpe te costará.', does: 'Quien la golpea de cerca recibe daño.' },
  espinas_cazadora: { epithet: 'Sombra con arco', traits: ['sigilosa', 'competitiva', 'orgullosa'], phrase: 'Tu rastro termina aquí.', does: 'Remata a los heridos y corre mucho.' },
  espinas_druida: { epithet: 'Raíz del bosque', traits: ['paciente', 'sabio', 'firme'], phrase: 'El roble crece sin prisa.', does: 'Cura a un aliado y a quienes lo rodean.' },
  espinas_micomante: { epithet: 'Señor de esporas', traits: ['callado', 'metódico', 'venenoso'], phrase: 'Respira hondo. Ya es tarde.', does: 'Sus esporas envenenan dos turnos.' },
  espinas_fiera: { epithet: 'Colmillo veloz', traits: ['salvaje', 'leal', 'inquieta'], phrase: 'Una presa lleva a otra.', does: 'Si derriba a alguien, ganas una acción.' },
  teatro_forzudo: { epithet: 'Peso del telón', traits: ['imponente', 'callado', 'leal'], phrase: 'Conmigo se cierra el telón.', does: 'Su mazazo debilita el próximo golpe rival.' },
  teatro_cuchillera: { epithet: 'Filo sin red', traits: ['precisa', 'temeraria', 'sarcástica'], phrase: 'No te muevas. Nunca fallo.', does: 'Lanza por encima de todos.' },
  teatro_titiritera: { epithet: 'Hilos de ultratumba', traits: ['paciente', 'inquietante', 'meticulosa'], phrase: 'Arriba. Aún hay función.', does: 'Cura y levanta a los caídos con mucha vida.' },
  teatro_ilusionista: { epithet: 'Truco sin salida', traits: ['elegante', 'astuto', 'vanidoso'], phrase: 'Mira bien. Ya no estoy.', does: 'Hiere al rival y cambia de sitio con él.' },
  teatro_arlequin: { epithet: 'Último acto', traits: ['burlón', 'cruel', 'imprevisible'], phrase: 'La función termina contigo.', does: 'Pega más fuerte por cada caído.' },
};

/** La élite de cada facción hace de capitana: es su cara en el menú y en el marcador. */
export const leaderOf = (faction: string): string => factionDef(faction).units[4];

/** Lo que hace un objeto, en una línea. */
export function itemShort(it: ItemDef): string {
  switch (it.kind) {
    case 'equip':
      return { armor: 'Aguanta más los golpes.', weapon: 'Pega más fuerte.', ward: 'Aguanta más la magia.', boots: 'Se mueve una casilla más.', charm: it.regen ? 'Se cura un poco cada turno.' : 'Pega más y aguanta más.' }[it.slot!];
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
export const GUIDE_RIVAL: Record<string, string> = { alba: 'espinas', marea: 'forja', forja: 'marea', espinas: 'alba', teatro: 'alba' };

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

/** Lo que hace un objeto, en cifras: una línea corta por efecto, sacada de sus datos. */
export function itemFacts(it: ItemDef): string[] {
  const f: string[] = [];
  if (it.powerPct) f.push(`+${pct(it.powerPct)} de poder.`);
  if (it.physRes) f.push(`+${pct(it.physRes)} de resistencia física.`);
  if (it.magRes) f.push(`+${pct(it.magRes)} de resistencia mágica.`);
  if (it.hpPct) f.push(`+${pct(it.hpPct)} de vida máxima.`);
  if (it.move) f.push(`+${it.move} de movimiento.`);
  if (it.regen) f.push(`Recupera ${it.regen} de vida cada turno.`);
  if (it.heal) f.push(`Cura ${it.heal} de vida.`);
  if (it.revive) f.push(`O levanta a un caído con ${it.revive}.`);
  if (it.kind === 'potion') f.push('Llega a cualquier casilla.');
  if (it.aoe) {
    f.push(`${it.aoe.dmg} de daño ${it.aoe.dmgType === 'mag' ? 'mágico' : 'físico'} en 3 × 3.`);
    if (it.aoe.crystalMult) f.push(`+${pct(it.aoe.crystalMult - 1)} contra cristales.`);
    if (it.aoe.allyHeal) f.push(`Cura ${it.aoe.allyHeal} a tus aliados.`);
    if (it.aoe.poison) f.push(`Envenena: ${it.aoe.poison.dmg} durante ${it.aoe.poison.turns} turnos.`);
    if (it.aoe.weaken) f.push('Debilita: su próximo golpe hace la mitad.');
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

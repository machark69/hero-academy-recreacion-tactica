// Página de escucha: toda la música y todos los sonidos del juego, para que una persona diga cuáles están bien.
//
//   node scripts/escucha.mjs [salida=escucha.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const MUSIC = [
  ['Menú', 'El tema. Suena dos veces y calla.', { scene: 'menu' }],
  ['Vado en calma', 'Empieza la partida, nadie herido. Orden del Alba.', {}],
  ['Vado en combate', 'Ya hay heridos: entra el tambor.', { heat: 1 }],
  ['Faro de noche', 'Marea Abisal, combate.', { map: 'faro', team: 'marea', heat: 1 }],
  ['Jardín', 'Círculo de Espinas, combate.', { map: 'jardin', team: 'espinas', heat: 1 }],
  ['Teatro de Máscaras', 'El organillo, en combate.', { map: 'faro', team: 'teatro', heat: 1 }],
  ['Cristal caído', 'Forja de Bronce. Entra la figura rítmica.', { team: 'forja', heat: 2 }],
  ['Tu cristal, casi roto', 'Latido grave. Tiene que inquietar sin agobiar.', { heat: 2, threat: true }],
  ['El suyo, casi roto', 'La figura sube: estás a punto.', { heat: 2, edge: true }],
  ['Turno del rival', 'La melodía se retira.', { heat: 1, hush: true }],
  ['Victoria', 'Dura unos diez segundos.', { scene: 'win' }],
  ['Derrota', 'Dura unos quince segundos.', { scene: 'lose', team: 'marea' }],
];
const SOUNDS = {
  'Botones y ventanas': { click: 'Tocar un botón', select: 'Elegir figura o ficha', deny: 'No se puede', undo: 'Deshacer', open: 'Abrir', close: 'Cerrar', page: 'Pasar página', on: 'Encender', off: 'Apagar', sure: '¿Seguro?', hint: 'La mano te sugiere' },
  Equipos: { 'sign-alba': 'Orden del Alba', 'sign-marea': 'Marea Abisal', 'sign-forja': 'Forja de Bronce', 'sign-espinas': 'Círculo de Espinas', 'sign-teatro': 'Teatro de Máscaras' },
  Turno: { start: 'Empieza la partida', turn: 'Te toca', rival: 'Le toca al rival', intent: 'El rival elige', spent: 'Sin acciones', danger: 'Tu cristal peligra', draw: 'Robar fichas', discard: 'Descartar', refund: 'Acción devuelta' },
  Figuras: { deploy: 'Desplegar', step: 'Paso', push: 'Empujón', rune: 'Casilla especial', equip: 'Equipar', stomp: 'Pisotear', ko: 'Caer', expire: 'Desvanecerse', heal: 'Curar', revive: 'Revivir' },
  Golpes: { slash: 'Tajo', bite: 'Mordisco', knife: 'Cuchillos', arrow: 'Flecha', bullet: 'Disparo', harpoon: 'Arpón', mortar: 'Mortero', bolt: 'Rayo', chain: 'Rayo en cadena', spore: 'Esporas', wave: 'Ola', quake: 'Terremoto', aoe: 'Explosión', hit: 'Impacto', sting: 'Veneno que duele' },
  Estados: { 'status-weak': 'Debilitado', 'status-poison': 'Envenenado', 'status-shell': 'Coraza', 'status-scroll': 'Pergamino' },
  Cristales: { crystalHit: 'Golpe al cristal', crystalBreak: 'Cristal roto', erosion: 'Desgaste' },
  'Final sin música': { victory: 'Victoria', defeat: 'Derrota' },
};
const VOTES = ['Bien', 'Molesta', 'No lo entiendo'];

const kit = await build({ entryPoints: ['src/ui/music.ts'], bundle: true, write: false, minify: true, format: 'iife', globalName: 'kit' });
const vote = (id) => `<span class="v" role="group" aria-label="Tu opinión">${VOTES.map((t) => `<button data-id="${id}" data-v="${t}" aria-pressed="false">${t}</button>`).join('')}</span>`;
const row = (play, name, note, id) => `<div class="r"><button class="p" ${play}>Oír</button><div>${name}${note ? `<small>${note}</small>` : ''}</div>${vote(id)}</div>`;
const music = MUSIC.map(([n, d], i) => row(`data-m="${i}"`, n, d, `Música: ${n}`));
const sounds = Object.entries(SOUNDS).map(([g, l]) => [`<h2>${g}</h2>`, ...Object.entries(l).map(([k, n]) => row(`data-s="${k}"`, n, '', `${g}: ${n}`))].join('\n'));

const parts = { MUSICA: music.join('\n'), SONIDOS: sounds.join('\n'), KIT: kit.outputFiles[0].text, AMBIENTES: JSON.stringify(MUSIC.map((m) => m[2])), VOTOS: JSON.stringify(VOTES) };
const page = readFileSync(new URL('./escucha.html', import.meta.url), 'utf8').replace(/%%(\w+)%%/g, (_, k) => parts[k]);
writeFileSync(process.argv[2] ?? 'escucha.html', page);

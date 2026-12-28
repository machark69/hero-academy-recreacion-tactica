# Música, sonido y pendientes de lanzamiento

Decidido con el consejo de asesores el 28-12-2026. Rama `claude/ecstatic-brahmagupta-q69gs5`.

## Qué se hace y qué no

| Pendiente | Decisión | Por qué |
|---|---|---|
| Música y sonido en cada momento | **Hacer** | Lo pide el dueño |
| Un cambio solo de `index.html` no llega a quien ya instaló | **Hacer**, lo primero | Sin esto un arreglo puede no llegar |
| Colores y hueco de contacto en `privacidad.html` | **Hacer** lo que no depende del dueño | El hueco parece una estafa; el correo lo pone él |
| Segundo «Jugar» de elegir equipo | **Cambiar** a «Empezar» (y «Siguiente» con dos jugadores) | Parecía que el primero no había funcionado |
| Firefox y motor de Safari de escritorio | **Probar** | Hay versiones instalables aquí; no sustituyen a un móvil |
| README que nombra otro juego | **Neutralizar** | Es lo primero que ve un comprador |
| Vida y ataque en cifras, texto en los iconos | **Dejar como está** | Sin prueba con personas de que haga falta |
| Commits «Unverified» | **Descartar** | Es el precio de no publicar datos personales |
| Progresión, campaña, inglés | **Aplazar** | Primero hay que saber si engancha |
| Diez desconocidos, móviles reales, marca, licencia, nombre del repo | **Dueño** | No se puede hacer desde aquí |

## Principios del sonido

1. Un sonido contesta a algo: ¿me ha hecho caso?, ¿qué ha cambiado?, ¿a quién le toca?, ¿quién va ganando?
2. Todo suceso tiene sonido **o figura como mudo a propósito**. Una prueba lo exige.
3. Cuatro niveles: fuerte (golpe, caída, cristal, final), medio (ataque, cura, turno), bajo (elegir, robar),
   apenas (hojas y pantallas).
4. Nada importante va solo en sonido.
5. Efectos y música comparten notas (re-fa-sol-la-do), así que una jugada nunca desafina.

## Música

Un solo motivo, **re-la-sol-do**, en todo el juego. Un motor, no doce canciones.

| Momento | Qué suena |
|---|---|
| Menú y pantallas | El tema, dos veces, y calla |
| Elegir equipo | Firma corta con el instrumento del equipo: metal (Alba), agua (Marea), yunque (Forja), cuerda (Espinas) |
| Partida | Acordes largos y frases sueltas con huecos. El mapa pone escala, tempo y ambiente; el equipo, el instrumento |
| Ya hay heridos o caídos | Entra el tambor |
| Ha caído un cristal | Entra la figura rítmica de tres-tres-dos |
| Mi cristal, casi roto | Latido grave y roce de semitono |
| El del rival, casi roto | La figura sube de octava |
| Turno del rival | Se retira la melodía. Con dos jugadores cambia el instrumento |
| Pensar mucho rato | A los 25 s calla la melodía; a los 2 min, todo, y se deja descansar la batería |
| Romper un cristal | La música se aparta dos segundos |
| Victoria | El motivo resuelve en do mayor, con el instrumento del ganador |
| Derrota | El motivo, al revés y despacio |

## Entrega

1. Actualizaciones, privacidad, textos y README.
2. Motor de música aparte (no cuenta en la carga inicial), dos volúmenes y dos interruptores.
3. Mapa de sonidos completo.
4. `scripts/audit/sonido.mjs`: mide cada efecto y 15 minutos de música por mapa; recorre una partida y exige sonido.
5. Página de escucha para que el dueño marque «bien / molesta». **Medir detecta averías, no si gusta.**

`src/engine`, `src/ai` y el formato de la partida guardada no cambian. Sin dependencias ni archivos de audio.

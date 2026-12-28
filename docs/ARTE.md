# Cristalia — Dirección de arte

**Norte:** una arena de piedra. Piezas de oficio sobre losas talladas, luz fría y un fondo que se aparta. Lo único vivo en color
son los dos bandos, los héroes y la acción principal.

**Vara de medir:** si una captura podría pasar por un juego para menores de diez años, no está terminada. Y sigue valiendo la de
siempre: quien no lee juega su primer turno sin ayuda.

El diseño aprobado y sus tres muestras están en
[`superpowers/specs/2026-12-28-arena-de-piedra-design.md`](superpowers/specs/2026-12-28-arena-de-piedra-design.md).

## Paleta

| Uso | Color |
|---|---|
| Texto | `#1c2330`; secundario `#5b6678` |
| Línea de dibujo | `#161c26` |
| Paneles | `#eef0f2` / `#d9dee5` |
| Botón principal | `#f2b33d`, canto `#a86e0c` |
| Azul (peana redonda) | `#2f8fe6` / `#155a9c` |
| Rojo (peana hexagonal) | `#e5483f` / `#96211c` |
| Losas | Vado `#a7b0bc`, Faro `#a2abbd`, Jardín `#a4afa8`: apagadas, para que manden las figuras |
| Bandeja del tablero | `#5a6677` / `#343d4b` |
| Fondo | degradado `#4a6079` → `#27364a` → `#141c28` |

Los colores con función (mover, atacar, curar, barras de vida, casillas especiales, gemas de acción) conservan su tono. Cada mapa
tiene su escenario pintado y tiñe apenas las losas: Vado, puente y agua oscura; Faro, torre y mar; Jardín, claustro con enredadera. Un
solo ambiente animado por mapa.

## La escena

El tablero se ve en perspectiva, desde una cámara alta y de frente: el suelo se inclina 26° y las piezas quedan de pie sobre él. Ancho en
horizontal, alto en vertical. **Mandan los personajes:** cada uno mide casi losa y media de alto y al menos 1,5 veces un cristal; el tablero va
apagado y sin brillos. Lo que está más cerca tapa a lo que está detrás, pero nunca una cara ni una barra de vida (`npm run audit:tablero`).

## Formas

Radio de 0,5 rem, borde de 0,09 rem, canto inferior duro de 0,2 rem y una sombra difusa. Sin contorno de pegatina. Un único botón
dorado por pantalla. Títulos y botones en Nunito 900; el resto, en Nunito.

## Figuras

- **Una imagen por personaje**, hecha con IA con una receta fija ([arte-ia.md](arte-ia.md)): tres cabezas de alto, línea azul marino, color
  plano con dos sombras de corte duro y un brillo en el metal. La misma sirve en la casilla, el panel, el álbum y el retrato.
- **Un color dominante, una silueta y un objeto** por personaje. Tiene que reconocerse a 36 px y en gris.
- **El bando va en la peana**, por color y por forma, nunca en la figura. Azul mira a la derecha y Rojo a la izquierda.
- **El castigo se ve en el cuerpo:** un rasguño por debajo del 90 % de vida; cortes y peso vencido por debajo del 60 % (abolladuras
  en metal y piedra); por debajo del 30 %, más cortes, doblada, apagada y con el aliento corto. Al curarla se endereza.

El elenco está en [PERSONAJES.md](PERSONAJES.md).

## Movimiento y sonido

- Tocar responde en 80–100 ms. Los cambios de pantalla duran 200–300 ms; las acciones, 250–450 ms.
- Andar: un paso por losa. Una pierna se adelanta en el aire, pisa y la otra la alcanza; el cuerpo se inclina y sube y baja con el paso, y
  la peana se desliza. El jabalí trota en diagonal, quien lleva túnica da pasos cortos y la sirena ondula la cola. Saltar: se agacha, vuela con
  las piernas abiertas y encaja el golpe al caer.
- Golpe: anticipación corta, impacto con pausa de 60–80 ms, retroceso y sacudida breve, con el rastro del filo o de las garras. Los
  disparos llevan fogonazo y culatazo; los conjuros se cargan en la mano y dan con su color; las curas suben en arco verde. El trueque
  es un segundo tiempo: uno salta por encima del otro.
- En reposo cada figura respira y se mece, cada una a su ritmo.
- Las piernas salen de la misma imagen: `src/ui/legs.ts` dice por dónde se cortan y sobre qué cadera giran, y solo se separan mientras la
  figura anda. Una figura nueva, o una imagen cambiada, necesita ahí sus contornos. Límite: no doblan la rodilla, y los brazos no se mueven aparte.
- Solo `transform` y `opacity`. Con la pestaña oculta los bucles se paran. Con «reducir movimiento», solo fundidos.
- Efectos sintetizados, graves, secos y de cola corta.

## Decisiones

- **Sin librería de animación.** Lo que hace falta cabe en unas decenas de líneas sobre Web Animations API.
- **Figuras y escenarios con IA; todo lo demás, por código (SVG).** Lo decidió el dueño: las figuras ganan detalle y carácter. Objetos,
  peanas, cristales, iconos y efectos siguen siendo SVG, que pesa poco y escala. El uso de IA se declara en las licencias y en la ficha.
- **Principios de fondo:** cada personaje se reconoce por su silueta; se ve lo que va a pasar antes de que pase; una sola cosa
  importante por pantalla; la primera batalla enseña jugando, una mecánica cada vez.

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
| Losas | `#c9d0d8` / `#b8c0ca`, canto `#8a94a3` |
| Bandeja del tablero | `#5a6677` / `#343d4b` |
| Fondo | degradado `#4a6079` → `#27364a` → `#141c28` |

Los colores con función (mover, atacar, curar, barras de vida, casillas especiales, gemas de acción) conservan su tono. Cada mapa
tiñe el fondo y apenas las losas: Vado, arcos y agua oscura; Faro, torre y haz; Jardín, columnas con enredadera. Un solo ambiente
animado por mapa.

## Formas

Radio de 0,5 rem, borde de 0,09 rem, canto inferior duro de 0,2 rem y una sombra difusa. Sin contorno de pegatina. Un único botón
dorado por pantalla. Títulos y botones en Nunito 900; el resto, en Nunito.

## Figuras

- **Dos proporciones.** Esbelta, de unas tres cabezas, en panel, álbum y retrato. Compacta en la casilla, con el cuerpo dibujado a
  propósito: hombros anchos, piernas a la vista, nunca la esbelta encogida.
- **Línea** de 1,4 en la esbelta y 2,0 en la compacta, sobre un lienzo de 100. El diseño pedía unas 2,3 en la casilla; la primera
  prueba de edad la señaló como trazo grueso infantil y se afinó.
- **Volumen** en dos tonos por pieza con un degradado radial de corte duro; un brillo en el metal.
- **Ojos** como rendijas o luces. Los humanos, abiertos y firmes: un filo de blanco, el iris oscuro pegado al párpado
  y la ceja casi recta. Sin pupilas redondas, mofletes ni flores.
- **Un color dominante, una silueta y un objeto** por personaje. Lo que solo se ve en grande (remaches, costuras) no sale en la casilla.
- **El bando va en la peana**, por color y por forma, nunca en la figura. Azul mira a la derecha y Rojo a la izquierda.

El elenco está en [PERSONAJES.md](PERSONAJES.md).

## Movimiento y sonido

- Tocar responde en 80–100 ms. Los cambios de pantalla duran 200–300 ms; las acciones, 250–450 ms.
- Golpe: anticipación corta, impacto con pausa de 60–80 ms, retroceso y sacudida breve. Ninguna curva se pasa de largo.
- En reposo cada figura respira, parpadea y hace su gesto, de una en una y nunca a la vez.
- Solo `transform` y `opacity`. Con la pestaña oculta los bucles se paran. Con «reducir movimiento», solo fundidos.
- Efectos sintetizados, graves, secos y de cola corta.

## Decisiones

- **Sin librería de animación.** Lo que hace falta cabe en unas decenas de líneas sobre Web Animations API.
- **Arte dibujado por código (SVG).** Pesa poco, escala a cualquier pantalla y no depende de licencias de terceros. No hay ninguna
  imagen generada dentro del juego.
- **Principios de fondo:** cada personaje se reconoce por su silueta; se ve lo que va a pasar antes de que pase; una sola cosa
  importante por pantalla; la primera batalla enseña jugando, una mecánica cada vez.

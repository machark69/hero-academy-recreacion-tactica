# Equilibrio de Cristalia

Simulaciones IA contra IA con `scripts/simulate.ts` (4 hilos). Cada lote recorre las 16
combinaciones ordenadas de facciones (incluidos espejos), rota los 3 mapas y alterna quién
empieza (con la regla de 3 acciones en el primer turno). Todas las acciones de la IA se validan
con el motor: una acción ilegal contaría como error.

Reproducir: `npm run simulate -- --games 512 --diff medium --maxTurns 200 --seed 3000`

## Resultado final (Veterano contra Veterano, 512 partidas)

Partidas: 512 · IA: medium vs medium · límite 200 turnos · 102.2 s
Errores: 0 · Sin terminar (límite de turnos): 0
Turnos por partida: media 51.3 · mediana 54 · máx 96
Victorias por cristales: 510 · por eliminación: 2
Gana quien empieza: 51.0 %
Máxima racha de turnos sin acciones: 31

| Facción | Partidas (sin espejo) | Victorias | % victorias |
|---|---|---|---|
| Orden del Alba | 192 | 89 | 46.4 % |
| Marea Abisal | 192 | 95 | 49.5 % |
| Forja de Bronce | 192 | 98 | 51.0 % |
| Círculo de Espinas | 192 | 102 | 53.1 % |

Enfrentamientos (fila contra columna, % de victorias de la fila):

| | Orden del Alba | Marea Abisal | Forja de Bronce | Círculo de Espinas |
|---|---|---|---|---|
| Orden del Alba | — | 52 % | 45 % | 42 % |
| Marea Abisal | 48 % | — | 56 % | 44 % |
| Forja de Bronce | 55 % | 44 % | — | 55 % |
| Círculo de Espinas | 58 % | 56 % | 45 % | — |

Criterio pedido: ninguna facción por encima del 60 % ni por debajo del 40 % → **cumplido**
(46,4 %–53,1 %; todos los enfrentamientos entre 42 % y 58 %).

**Partidas atascadas: ninguna.** Las 512 terminaron (máximo 96 turnos globales, unos 48 por
jugador). En 1 de las 512 (Círculo de Espinas contra Orden del Alba en *Vado de Ámbar*) ambos
bandos quedaron atrincherados junto a su último cristal y pasaron 31 turnos sin actuar: un
asedio mutuo real (tres Clérigas curaban todo lo que se dañaba). La regla de **Erosión** lo
resolvió en el turno 94. En las otras 511 partidas no hubo más de un turno seguido sin acciones.

## Escalera de dificultad (128 partidas por enfrentamiento)

| Enfrentamiento | Resultado |
|---|---|
| Maestro (J1) contra Veterano (J2) | 86.7 % de victorias del Maestro |
| Veterano (J1) contra Aprendiz (J2) | 92.2 % de victorias del Veterano |

Errores: 0 · Sin terminar (límite de turnos): 0 (Maestro/Veterano) · Errores: 0 · Sin terminar (límite de turnos): 0 (Veterano/Aprendiz).

El Maestro tarda unos 0,2–0,3 s por turno (mediana medida en Node); el Veterano, unos 20 ms.

## Historial de ajustes

| Ronda | Cambio | Alba | Marea | Forja | Espinas | Sin terminar |
|---|---|---|---|---|---|---|
| 1 | Valores iniciales (256 partidas) | 33,9 % | 49,0 % | 68,2 % | 49,0 % | varias |
| 2 | Primer reajuste de cifras (Alba al alza, Forja a la baja) | 47,9 % | 43,2 % | 61,5 % | 47,4 % | 37 |
| 3 | IA: el golpe parcial cuenta el movimiento necesario | 50,0 % | 46,9 % | 56,3 % | 46,9 % | 25 |
| 4 | Reparar cristal limitado a una vez por turno (bucle de curación infinita) | — | — | 71,4 % | 38,0 % | 1 |
| 5 | Reajuste de Forja (a la baja) y Espinas (al alza) | 45,8 % | 61,5 % | 41,7 % | 51,0 % | 0 |
| 6 | Sirena vuelve a 750 de vida (512 partidas) | 46,1 % | 48,4 % | 53,9 % | 51,6 % | 6 |
| 7 | IA: la «presión» nunca vale más que romper el cristal | 49,7 % | 52,6 % | 53,4 % | 44,3 % | 4 |
| 8 | Regla de **Erosión** desde el turno 80 | 48,4 % | 54,2 % | 53,1 % | 44,3 % | 0 |
| 9 | Cazadora: poder 275 → 285 (final) | 46,4 % | 49,5 % | 51,0 % | 53,1 % | 0 |

Las cifras exactas de cada unidad y objeto están en `docs/FACTIONS.md`.

# Equilibrio de Cristalia

Simulaciones IA contra IA con `scripts/simulate.ts` (en paralelo con *worker threads*). Cada lote
recorre las 16 combinaciones ordenadas de facciones (incluidos espejos), rota los 3 mapas y alterna
quién empieza (con la regla de 3 acciones en el primer turno). Todas las acciones de la IA se
validan con el motor: una acción ilegal contaría como error.

Reproducir: `npm run simulate -- --games 1024 --diff medium --maxTurns 240 --seed 3000`

## Resultado final (Veterano contra Veterano, 1024 partidas, reglas v2)

Partidas: 1024 · IA: medium vs medium · límite 240 turnos · 93.2 s
Errores: 0 · Sin terminar (límite de turnos): 0
Turnos por partida: media 34.9 · mediana 33 · máx 92
Victorias por cristales: 1023 · por eliminación: 1
Gana quien empieza: 55.3 %
Máxima racha de turnos sin acciones: 1

| Facción | Partidas (sin espejo) | Victorias | % victorias |
|---|---|---|---|
| Orden del Alba | 384 | 194 | 50.5 % |
| Marea Abisal | 384 | 200 | 52.1 % |
| Forja de Bronce | 384 | 183 | 47.7 % |
| Círculo de Espinas | 384 | 191 | 49.7 % |

Enfrentamientos (fila contra columna, % de victorias de la fila):

| | Orden del Alba | Marea Abisal | Forja de Bronce | Círculo de Espinas |
|---|---|---|---|---|
| Orden del Alba | — | 50 % | 50 % | 52 % |
| Marea Abisal | 50 % | — | 56 % | 50 % |
| Forja de Bronce | 50 % | 44 % | — | 49 % |
| Círculo de Espinas | 48 % | 50 % | 51 % | — |

Criterio pedido: ninguna facción por encima del 60 % ni por debajo del 40 % → **cumplido**
(47,7 %–52,1 %; todos los enfrentamientos entre 44 % y 56 %).

**Partidas atascadas: ninguna.** Las 1024 terminaron (máximo 92 turnos globales, unos 46 por
jugador) y nunca hubo más de un turno seguido sin acciones. La regla de Erosión (turno 80) solo
llegó a actuar en las partidas más largas.

Segunda muestra independiente (1024 partidas, semilla 1000): Alba 53,9 %, Marea 48,4 %,
Forja 48,2 %, Espinas 49,5 %; enfrentamientos entre 45 % y 55 %; gana quien empieza el 48,7 %.
Con las dos muestras, la ventaja de empezar queda en torno al 52 %: la regla de 3 acciones en
el primer turno la compensa casi por completo.

## Escalera de dificultad (128 partidas por enfrentamiento)

| Enfrentamiento | Resultado |
|---|---|
| Maestro contra Veterano (semilla 5000) | 84.4 % de victorias del Maestro |
| Veterano contra Aprendiz (semilla 6000) | 91.4 % de victorias del Veterano |

Errores: 0 · Sin terminar (límite de turnos): 0 (Maestro/Veterano) · Errores: 0 · Sin terminar (límite de turnos): 0 (Veterano/Aprendiz).

Tiempo de la IA por turno, medido en Node sobre partidas completas (este equipo):

| Dificultad | Media | p95 | Máximo |
|---|---|---|---|
| Aprendiz | 17 ms | 35 ms | 64 ms |
| Veterano | 17 ms | 36 ms | 55 ms |
| Maestro | 128 ms | 254 ms | 359 ms |

Incluso un móvil ocho veces más lento queda muy por debajo del tiempo límite de 12 s del worker.

## Historial de ajustes

### Reglas v1 (antes de la auditoría)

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
| 9 | Cazadora: poder 275 → 285 | 46,4 % | 49,5 % | 51,0 % | 53,1 % | 0 |

### Reglas v2 (alineadas con el original: línea de visión, saltos, 2 despliegues, asedio global…)

| Ronda | Cambio | Alba | Marea | Forja | Espinas | Sin terminar |
|---|---|---|---|---|---|---|
| 10 | Reglas v2 con las cifras de la ronda 9 | — | — | — | 65,6 % | 0 |
| 11 | Cazadora: movimiento 3 → 2 | 58–61 % | — | — | ~42 % | 0 |
| 12 | Cazadora: movimiento 3, poder 265; Heraldo: poder 220 → 200 | — | — | — | 59,9 % | 0 |
| 13 | Cazadora: movimiento 2, poder 285 | — | — | — | 39,1 % | 0 |
| 14 | **Final**: Cazadora movimiento 3, poder 240; Heraldo 200; IA con asedio global | 50,5 % | 52,1 % | 47,7 % | 49,7 % | 0 |

(«—»: no se anotó; esas rondas se descartaron por la cifra de Espinas.)

Las cifras exactas de cada unidad y objeto están en `docs/FACTIONS.md`.

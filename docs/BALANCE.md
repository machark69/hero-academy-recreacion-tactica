# Equilibrio de Cristalia

Simulaciones IA contra IA con `scripts/simulate.ts` (en paralelo con *worker threads*). Cada lote
recorre las 25 combinaciones ordenadas de facciones (incluidos espejos), rota los 3 mapas y alterna
quién empieza (con la regla de 3 acciones en el primer turno). Todas las acciones de la IA se
validan con el motor: una acción ilegal contaría como error.

Reproducir: `npm run simulate -- --games 3200 --diff medium --maxTurns 240 --seed 9000`

## Resultado final (Veterano contra Veterano, 3200 partidas, cinco equipos)

Partidas: 3200 · IA: medium vs medium · límite 240 turnos · 381,5 s
Errores: 0 · Sin terminar (límite de turnos): 0
Turnos por partida: media 33,5 · mediana 32 · máx 95
Victorias por cristales: 3191 · por eliminación: 9
Gana quien empieza: 51,9 %

| Facción | % victorias (sin espejo) |
|---|---|
| Orden del Alba | 52,8 % |
| Marea Abisal | 46,1 % |
| Forja de Bronce | 49,6 % |
| Círculo de Espinas | 53,0 % |
| Teatro de Máscaras | 48,4 % |

Enfrentamientos (fila contra columna, % de victorias de la fila):

| | Alba | Marea | Forja | Espinas | Teatro |
|---|---|---|---|---|---|
| Orden del Alba | — | 52 % | 54 % | 50 % | 55 % |
| Marea Abisal | 48 % | — | 44 % | 48 % | 45 % |
| Forja de Bronce | 46 % | 56 % | — | 44 % | 52 % |
| Círculo de Espinas | 50 % | 52 % | 56 % | — | 54 % |
| Teatro de Máscaras | 45 % | 55 % | 48 % | 46 % | — |

Criterio pedido: cada facción entre el 45 y el 55 % y ningún enfrentamiento fuera del 40–60 % → **cumplido** (46,1–53,0 %; de 44 a 56 %).
La Marea es la más floja y las Espinas la más fuerte, a siete puntos.

**Segunda tanda, con otra semilla** (1600 partidas, semilla 21000, sin errores): Alba 56,6 %, Marea 46,7 %, Forja 47,7 %, Espinas 52,3 %,
Teatro 46,7 %. En esa tanda suelta el Alba se pasa del 55 % y su cruce con la Marea llega al 62 % (128 partidas por cruce: margen de unos nueve
puntos). Sumadas las 4800: Alba 54,1 %, Marea 46,3 %, Forja 49,0 %, Espinas 52,8 %, Teatro 47,8 %, con todos los cruces entre el
43 y el 57 %. Cumple, pero el Alba es la primera a la que mirar si se toca algo.

**Partidas atascadas: ninguna.** Las 3200 terminaron, con un máximo de 95 turnos globales, unos 48 por jugador.

Antes del Teatro, con cuatro facciones (1024 partidas, semilla 3000): Alba 50,5 %, Marea 52,1 %, Forja 47,7 %, Espinas 49,7 %.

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

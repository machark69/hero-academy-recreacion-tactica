# Escena en perspectiva, figuras con IA y quinto equipo — ruta de trabajo

Diseño y veredicto: [`../specs/2026-12-28-escena-y-quinto-equipo-design.md`](../specs/2026-12-28-escena-y-quinto-equipo-design.md).

La ruta coincide con la que cuentan quienes han hecho juegos con Claude y Higgsfield. Se conoce por resúmenes del buscador: las
páginas y los vídeos no se pudieron abrir desde aquí.

| Paso | Qué se hace | Estado |
|---|---|---|
| 1. Especificar | Qué se pide, quién juega, cámara, elenco, lo que no cambia; jurado y alcanzables | hecho |
| 2. Fijar el estilo | Una receta única y una prueba mirada en el tablero real antes de pedir las demás | hecho |
| 3. Generar por lotes | De dos en dos, con el encargo guardado; se queda el bueno y se repite el malo | hecho |
| 4. Integrar | Recortar, medir, colocar sobre el tablero inclinado; pruebas que atan cada imagen a su unidad | hecho |
| 5. Reglas | Teatro de Máscaras: trueque, remate, seis objetos, voz; simulación hasta cuadrar | hecho |
| 6. Repetir | La primera versión no es la buena: figuras más grandes, heridas en el cuerpo, andar y golpear con peso | hecho |
| 7. Juzgar | Pruebas a ciegas, revisión de código y un revisor que califica cada alcanzable | hecho cuando se apruebe |

Errores que avisan esos tutoriales, y cómo se evitan aquí: encargo vago (receta fija); el personaje cambia entre posturas (una imagen por
figura, el código la mueve); gastar sin mirar (una prueba antes de cada lote y saldo apuntado); dar por buena la primera versión (paso 6).

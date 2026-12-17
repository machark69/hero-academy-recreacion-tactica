// Niveles de dificultad (módulo ligero: la interfaz lo importa sin cargar la IA).

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: { id: Difficulty; name: string; desc: string }[] = [
  { id: 'easy', name: 'Aprendiz', desc: 'Comete errores y apenas mira tus amenazas.' },
  { id: 'medium', name: 'Veterano', desc: 'Elige la mejor acción paso a paso y vigila tus golpes.' },
  { id: 'hard', name: 'Maestro', desc: 'Planifica el turno entero y anticipa tu respuesta.' },
];

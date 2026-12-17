import type { MapDef } from '../types';

// Mapas originales de Cristalia. Simétricos respecto a la columna central (x = 4).
// Leyenda: D/d despliegue J1/J2 · C/c cristal J1/J2 · F Fuerza · B Bastión · E Égida · S Asedio · . llano

export const MAPS: MapDef[] = [
  {
    id: 'vado',
    name: 'Vado de Ámbar',
    desc: 'Clásico y equilibrado. Dos casillas de Asedio en el eje central.',
    rows: [
      'D...S...d',
      '.C.B.B.c.',
      '..F.E.F..',
      '.C.B.B.c.',
      'D...S...d',
    ],
  },
  {
    id: 'faro',
    name: 'Paso del Faro',
    desc: 'Cristales adelantados y un centro muy disputado.',
    rows: [
      '....S....',
      'D.C.F.c.d',
      '...BEB...',
      'D.C.F.c.d',
      '....S....',
    ],
  },
  {
    id: 'jardin',
    name: 'Jardín Hundido',
    desc: 'Una sola casilla de Asedio, entre los cristales del norte; el sur premia la defensa.',
    rows: [
      'D..E.E..d',
      '.C..S..c.',
      '..F...F..',
      '.C.B.B.c.',
      'D...E...d',
    ],
  },
];

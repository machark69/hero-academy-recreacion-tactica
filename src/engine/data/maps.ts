import type { MapDef } from '../types';

// Mapas originales de Cristalia. Simétricos respecto a la columna central (x = 4).
// Leyenda: D/d despliegue J1/J2 · C/c cristal J1/J2 · F Fuerza · B Bastión · E Égida · S Asedio · . llano

export const MAPS: MapDef[] = [
  {
    id: 'vado',
    name: 'Vado de Ámbar',
    desc: 'Clásico y equilibrado. Las casillas de Asedio vigilan los cristales.',
    rows: [
      'D...F...d',
      '.C.B.B.c.',
      'D.S.E.S.d',
      '.C.B.B.c.',
      'D...F...d',
    ],
  },
  {
    id: 'faro',
    name: 'Paso del Faro',
    desc: 'Cristales adelantados y un centro muy disputado.',
    rows: [
      '....S....',
      'D.C.F.c.d',
      '.D.BEB.d.',
      'D.C.F.c.d',
      '....S....',
    ],
  },
  {
    id: 'jardin',
    name: 'Jardín Hundido',
    desc: 'Asedio cerca de los cristales del norte; el sur premia la defensa.',
    rows: [
      'D..E.E..d',
      '.C.S.S.c.',
      'D.F...F.d',
      '.C.B.B.c.',
      'D...E...d',
    ],
  },
];

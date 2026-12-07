import { describe, expect, it } from '@jest/globals';
import {
  convertirFechaHoraLaPazAUTC,
  obtenerFechaHoraLaPazDesdeUtc,
  obtenerRangoUtcDiaLaPaz,
} from '../../../src/common/utils/fechas.util';

describe('Prueba no funcional de localizacion - RNF-48/RNF-49/RNF-50/RNF-51 fechas America/La_Paz', () => {
  it('RNF-49 / HU-18-HU-36: debe calcular el dia operativo Bolivia de 00:00 a 23:59 en UTC equivalente', () => {
    const rango = obtenerRangoUtcDiaLaPaz('2026-05-14');

    expect(rango).toEqual({
      inicio: '2026-05-14T04:00:00.000Z',
      fin: '2026-05-15T03:59:00.000Z',
    });
  });

  it('RNF-50 / HU-15-HU-44: debe convertir fecha y hora La Paz a UTC sin depender del timezone local', () => {
    expect(convertirFechaHoraLaPazAUTC('2026-05-14', '16:30')).toBe(
      '2026-05-14T20:30:00.000Z',
    );
  });

  it('RNF-48/RNF-50 / HU-15-HU-18-HU-36: debe mostrar una fecha UTC segun America/La_Paz cuando corresponda', () => {
    expect(obtenerFechaHoraLaPazDesdeUtc('2026-05-15T03:30:00.000Z')).toEqual({
      fecha: '2026-05-14',
      hora: '23:30',
    });
  });
});

import { describe, expect, it } from '@jest/globals';
import { paginarColeccion } from '../../../src/common/utils/paginacion.util';
import { crearColeccionLiviana } from '../../soporte/mediciones-prueba';

describe('Prueba no funcional de volumen - RNF-33/RNF-34/RNF-38 / HU-20-HU-38 paginacion', () => {
  it('RNF-33/RNF-34/RNF-38 / HU-20-HU-38: debe paginar muchos registros simulados sin devolver toda la coleccion', () => {
    const registros = crearColeccionLiviana(1200);
    const registrosActivos = registros.filter(
      (registro) => registro.estado === 'activo',
    );

    const respuesta = paginarColeccion(registrosActivos, {
      pagina: 2,
      limite: 100,
    });

    expect(registrosActivos.length).toBeGreaterThan(500);
    expect(respuesta.registros).toHaveLength(50);
    expect(respuesta.paginacion).toMatchObject({
      pagina: 2,
      limite: 50,
      total: registrosActivos.length,
      tieneAnterior: true,
      tieneSiguiente: true,
    });
  });
});

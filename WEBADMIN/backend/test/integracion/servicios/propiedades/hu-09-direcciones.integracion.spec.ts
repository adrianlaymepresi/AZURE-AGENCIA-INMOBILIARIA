import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { DireccionesService } from '../../../../src/modules/direcciones/direcciones.service';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';

describe('Prueba de integracion - HU-09. DireccionesService + repository + reglas de mapa', () => {
  let direccionesRepository: Record<string, any>;
  let direccionesService: DireccionesService;

  beforeEach(() => {
    direccionesRepository = {
      buscarDireccionSimilar: jest.fn(),
      buscarPorCoordenadas: jest.fn(),
      crear: jest.fn(),
    };
    direccionesService = new DireccionesService(
      direccionesRepository as never,
      {} as never,
    );
  });

  it('HU-09-CA-01: debe registrar direccion valida con coordenadas manuales', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(null);
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue(null);
    direccionesRepository.crear.mockImplementation(
      (datos: Record<string, unknown>) =>
        Promise.resolve({ id_direccion: 'direccion-1', ...datos }),
    );

    const respuesta = await direccionesService.crear({
      departamento_direccion: 'CHUQUISACA',
      ciudad_direccion: 'Sucre',
      zona_direccion: 'Centro',
      calle_direccion: 'Calle Ravelo 100',
      latitud_direccion: -19.047300001,
      longitud_direccion: -65.259200001,
    });

    expect(respuesta.datos).toMatchObject({
      latitud_direccion: -19.0473,
      longitud_direccion: -65.2592,
    });
  });

  it('HU-09-CA-03: debe bloquear direccion textual duplicada', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue({
      id_direccion: 'direccion-duplicada',
    });

    await esperarFalloApi(
      direccionesService.crear({
        departamento_direccion: 'CHUQUISACA',
        ciudad_direccion: 'Sucre',
        zona_direccion: 'Centro',
        calle_direccion: 'Calle Ravelo 100',
        latitud_direccion: -19.0473,
        longitud_direccion: -65.2592,
      }),
      409,
      'Ya existe una direccion registrada con esos mismos datos',
    );
  });

  it('HU-09-CA-04: debe bloquear coordenadas duplicadas', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(null);
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue({
      id_direccion: 'direccion-mapa-duplicada',
    });

    await esperarFalloApi(
      direccionesService.crear({
        departamento_direccion: 'CHUQUISACA',
        ciudad_direccion: 'Sucre',
        zona_direccion: 'Norte',
        calle_direccion: 'Calle Destino 10',
        latitud_direccion: -19.04,
        longitud_direccion: -65.25,
      }),
      409,
      'Ya existe una direccion registrada en esa ubicacion del mapa',
    );
  });
});

import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { DireccionesService } from '../../../src/modules/direcciones/direcciones.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

describe('Prueba unitaria - HU-09. Gestion de direcciones inmobiliarias', () => {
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

  it('HU-09-CA-03 / RF-19: debe bloquear una direccion textual duplicada', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue({
      id_direccion: 'direccion-duplicada',
    });

    await esperarFalloApi(
      direccionesService.crear({
        departamento_direccion: 'CHUQUISACA',
        ciudad_direccion: 'Sucre',
        zona_direccion: 'Centro',
        calle_direccion: 'Calle Junin 10',
        latitud_direccion: -19.0473,
        longitud_direccion: -65.2592,
      }),
      409,
      'Ya existe una direccion registrada con esos mismos datos',
    );
    expect(direccionesRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-09-CA-04 / RF-19: debe bloquear coordenadas exactas duplicadas', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(null);
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue({
      id_direccion: 'coordenadas-duplicadas',
    });

    await esperarFalloApi(
      direccionesService.crear({
        departamento_direccion: 'CHUQUISACA',
        ciudad_direccion: 'Sucre',
        zona_direccion: 'Centro',
        calle_direccion: 'Calle Bolivar 20',
        latitud_direccion: -19.047300001,
        longitud_direccion: -65.259200001,
      }),
      409,
      'Ya existe una direccion registrada en esa ubicacion del mapa',
    );
    expect(direccionesRepository.buscarPorCoordenadas).toHaveBeenCalledWith(
      -19.0473,
      -65.2592,
      undefined,
    );
  });
});

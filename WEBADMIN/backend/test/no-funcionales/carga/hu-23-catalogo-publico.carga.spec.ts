import { beforeEach, describe, expect, it } from '@jest/globals';
import { PublicoService } from '../../../src/modules/publico/publico.service';
import { crearPropiedadesPublicasPrueba } from '../../soporte/datos-publicos-prueba';
import {
  crearMockConfiguracionesRepository,
  crearMockPublicoRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba no funcional de carga - RNF-36/RNF-37 / HU-23-HU-24 catalogo publico', () => {
  let service: PublicoService;
  let publicoRepository: ReturnType<typeof crearMockPublicoRepository>;
  let configuracionesRepository: ReturnType<
    typeof crearMockConfiguracionesRepository
  >;

  beforeEach(() => {
    publicoRepository = crearMockPublicoRepository();
    configuracionesRepository = crearMockConfiguracionesRepository();
    service = new PublicoService(
      publicoRepository as never,
      configuracionesRepository as never,
    );

    publicoRepository.listarPropiedadesPublicas.mockResolvedValue(
      crearPropiedadesPublicasPrueba(250),
    );
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue({
      tipo_cambio_usd_bob: 7,
      updated_at: '2026-05-26T00:00:00.000Z',
    });
  });

  it('RNF-36/RNF-37 / HU-23-HU-24: debe mantener respuestas consistentes ante 30 consultas concurrentes simuladas', async () => {
    const solicitudes = Array.from({ length: 30 }, (_, indice) =>
      service.listarPropiedades({
        pagina: (indice % 3) + 1,
        limite: 12,
        departamento: indice % 2 === 0 ? 'CHUQUISACA' : 'LA PAZ',
      }),
    );

    const respuestas = await Promise.all(solicitudes);

    expect(respuestas).toHaveLength(30);
    respuestas.forEach((respuesta) => {
      expect(respuesta.registros.length).toBeLessThanOrEqual(12);
      expect(respuesta.paginacion.total).toBeGreaterThan(0);
      expect(respuesta.tipo_cambio.valor).toBe(7);
    });
  });
});

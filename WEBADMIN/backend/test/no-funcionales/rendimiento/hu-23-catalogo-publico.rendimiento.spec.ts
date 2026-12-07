import { beforeEach, describe, expect, it } from '@jest/globals';
import { PublicoService } from '../../../src/modules/publico/publico.service';
import { crearPropiedadesPublicasPrueba } from '../../soporte/datos-publicos-prueba';
import { medirMilisegundos } from '../../soporte/mediciones-prueba';
import {
  crearMockConfiguracionesRepository,
  crearMockPublicoRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba no funcional de rendimiento - RNF-33/RNF-36 / HU-23-HU-24 catalogo publico', () => {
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
      crearPropiedadesPublicasPrueba(400),
    );
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue({
      tipo_cambio_usd_bob: 7,
      updated_at: '2026-05-26T00:00:00.000Z',
    });
  });

  it('RNF-33/RNF-36 / HU-23-HU-24: debe responder el catalogo filtrado dentro del umbral controlado y con paginacion', async () => {
    const { resultado, duracionMs } = await medirMilisegundos(() =>
      service.listarPropiedades({
        pagina: 1,
        limite: 12,
        tipoOperacion: 'venta',
        ciudad: 'Sucre',
      }),
    );

    expect(duracionMs).toBeLessThan(250);
    expect(resultado.registros.length).toBeLessThanOrEqual(12);
    expect(resultado.paginacion).toMatchObject({
      pagina: 1,
      limite: 12,
    });
    expect(
      resultado.registros.every(
        (propiedad) => propiedad.tipo_operacion_propiedad === 'venta',
      ),
    ).toBe(true);
  });
});

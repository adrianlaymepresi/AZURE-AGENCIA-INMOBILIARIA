import { beforeEach, describe, expect, it } from '@jest/globals';
import { VisitasService } from '../../../src/modules/visitas/visitas.service';
import {
  idsPrueba,
  usuarioJwtPrueba,
  visitaPrueba,
} from '../../soporte/datos-prueba';
import {
  crearMockClientesRepository,
  crearMockPropiedadesRepository,
  crearMockVisitasRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba no funcional de estres - RNF-37/RNF-38 / HU-38 agenda movil', () => {
  let service: VisitasService;
  let visitasRepository: ReturnType<typeof crearMockVisitasRepository>;

  beforeEach(() => {
    visitasRepository = crearMockVisitasRepository();
    service = new VisitasService(
      visitasRepository as never,
      crearMockPropiedadesRepository() as never,
      crearMockClientesRepository() as never,
    );

    visitasRepository.listarConfirmadasVencidasAsesorColocadorAntesDe.mockResolvedValue(
      [],
    );
    visitasRepository.listarVisitasAsesorColocador.mockResolvedValue(
      Array.from({ length: 600 }, (_, indice) =>
        visitaPrueba({
          id_cita: `${String(indice + 1).padStart(8, '0')}-cccc-4ccc-8ccc-cccccccccccc`,
          id_usuario_asesor: idsPrueba.usuarioAsesor,
        }),
      ),
    );
  });

  it('RNF-37/RNF-38 / HU-38: debe responder de forma controlada ante 60 consultas simultaneas de agenda movil', async () => {
    const resultados = await Promise.allSettled(
      Array.from({ length: 60 }, (_, indice) =>
        service.listarVisitasMovil(usuarioJwtPrueba('ASESOR'), {
          pagina: (indice % 10) + 1,
          limite: 5,
          busqueda_propiedad: 'VENTA',
        }),
      ),
    );

    expect(
      resultados.every((resultado) => resultado.status === 'fulfilled'),
    ).toBe(true);

    resultados.forEach((resultado) => {
      if (resultado.status === 'fulfilled') {
        expect(resultado.value.registros.length).toBeLessThanOrEqual(5);
        expect(resultado.value.paginacion.total).toBe(600);
      }
    });
  });
});

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { idsPrueba, visitaPrueba } from '../../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-18. Dashboard de visitas con fechas Bolivia', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-18T12:00:00.000Z'));
    contexto = crearVisitasServiceUnitario();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('HU-18-CA-01: debe mostrar visitas del dia operativo actual', async () => {
    contexto.visitasRepository.listarVisitasDashboardDia.mockResolvedValue([
      visitaPrueba({ id_cita: idsPrueba.cita }),
    ]);
    contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
      [],
    );

    const respuesta = await contexto.visitasService.obtenerResumenDashboard();

    expect(respuesta.fecha_operativa).toBe('2026-05-18');
    expect(respuesta.visitas_hoy).toHaveLength(1);
    expect(
      contexto.visitasRepository.listarVisitasDashboardDia,
    ).toHaveBeenCalledWith(expect.any(String), expect.any(String));
  });

  it('HU-18-CA-02: debe devolver estado vacio cuando no hay visitas del dia', async () => {
    contexto.visitasRepository.listarVisitasDashboardDia.mockResolvedValue([]);
    contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
      [],
    );

    const respuesta = await contexto.visitasService.obtenerResumenDashboard();

    expect(respuesta.visitas_hoy).toEqual([]);
    expect(respuesta.citas_confirmadas_vencidas).toEqual([]);
  });

  it('HU-18-CA-03: debe identificar confirmadas de dias anteriores no cerradas', async () => {
    contexto.visitasRepository.listarVisitasDashboardDia.mockResolvedValue([]);
    contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
      [
        visitaPrueba({
          id_cita: idsPrueba.cita,
          estado_cita: 'confirmada',
          fecha_inicio_cita: '2026-05-17T14:00:00.000Z',
        }),
      ],
    );

    const respuesta = await contexto.visitasService.obtenerResumenDashboard();

    expect(respuesta.citas_confirmadas_vencidas).toHaveLength(1);
    expect(
      contexto.visitasRepository.listarConfirmadasVencidasAntesDe,
    ).toHaveBeenCalledWith(expect.any(String));
  });
});

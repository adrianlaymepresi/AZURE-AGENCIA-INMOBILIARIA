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

describe('Prueba de integracion - HU-17. Estados de visitas con VisitasService + repository', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-16T20:00:00.000Z'));
    contexto = crearVisitasServiceUnitario();
    contexto.visitasRepository.actualizar.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('HU-17-CA-01: debe confirmar visita pendiente antes de iniciar', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ estado_cita: 'pendiente', es_activo_cita: true }),
    );

    await contexto.visitasService.confirmar(idsPrueba.cita);

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'confirmada' }),
    );
  });

  it('HU-17-CA-02: debe cancelar visita pendiente o confirmada con motivo operativo', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ estado_cita: 'confirmada', es_activo_cita: true }),
    );

    await contexto.visitasService.cancelar(idsPrueba.cita);

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({
        estado_cita: 'cancelada',
        es_activo_cita: false,
        motivo_cancelacion_cita: 'Cancelada desde la web administrativa',
      }),
    );
  });

  it('HU-17-CA-03: debe cerrar visita como realizada cuando ya inicio', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'confirmada',
        es_activo_cita: true,
        fecha_inicio_cita: '2026-05-16T19:00:00.000Z',
      }),
    );

    await contexto.visitasService.marcarRealizada(idsPrueba.cita);

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'realizada' }),
    );
  });

  it('HU-17-CA-04: debe registrar inasistencia segun regla operativa', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'confirmada',
        es_activo_cita: true,
        fecha_inicio_cita: '2026-05-16T19:00:00.000Z',
      }),
    );

    await contexto.visitasService.marcarNoAsistioAsesor(idsPrueba.cita);

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'no_asistio_asesor' }),
    );
  });
});

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  asesorDisponiblePrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
  visitaPrueba,
} from '../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-16. Anticipacion y horario de visita administrativa', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-16T20:00:00.000Z'));
    contexto = crearVisitasServiceUnitario();
    contexto.visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    contexto.visitasRepository.crear.mockResolvedValue({
      id_cita: idsPrueba.cita,
    });
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba(),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('HU-16-CA-01 / RF-42: debe registrar visita con mas de 24 horas de anticipacion y horario valido', async () => {
    await contexto.visitasService.crear({
      id_propiedad: idsPrueba.propiedad,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      id_cliente: null,
      fecha_cita: '2026-05-18',
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      estado_cita: 'pendiente',
    } as never);

    expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        estado_cita: 'pendiente',
        duracion_minutos_cita: 180,
      }),
    );
  });

  it('HU-16-CA-03 / RF-42: debe rechazar visita con menos de 24 horas de anticipacion', async () => {
    await esperarFalloApi(
      contexto.visitasService.crear({
        id_propiedad: idsPrueba.propiedad,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        id_cliente: null,
        fecha_cita: '2026-05-17',
        hora_inicio_cita: '15:30',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
        estado_cita: 'pendiente',
      } as never),
      400,
      'La cita debe programarse con al menos 24 horas de anticipacion',
    );
  });
});

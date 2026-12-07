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
  cruceVisitaPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-16/HU-40. Cruce de agenda de visitas', () => {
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
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('HU-16-CA-05 / RF-43: debe bloquear cruce de agenda del asesor y de la propiedad', async () => {
    contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    await esperarFalloApi(
      contexto.visitasService.crear({
        id_propiedad: idsPrueba.propiedad,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        id_cliente: null,
        fecha_cita: '2026-05-18',
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
        estado_cita: 'pendiente',
      } as never),
      409,
      'Ya existe una cita programada en ese horario',
    );
    expect(contexto.visitasRepository.crear).not.toHaveBeenCalled();
  });
});

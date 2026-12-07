import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  asesorDisponiblePrueba,
  clienteActivoPrueba,
  cruceVisitaPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
  visitaPrueba,
} from '../../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-16. VisitasService + asesor + propiedad + cliente + agenda', () => {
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

  it('HU-16-CA-01: debe crear visita administrativa valida con cliente registrado', async () => {
    contexto.clientesRepository.obtenerPorId.mockResolvedValue(
      clienteActivoPrueba(),
    );

    const respuesta = await contexto.visitasService.crear({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_cita: '2026-05-18',
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      estado_cita: 'pendiente',
    } as never);

    expect(contexto.clientesRepository.obtenerPorId).toHaveBeenCalledWith(
      idsPrueba.cliente,
    );
    expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_cliente: idsPrueba.cliente,
        estado_cita: 'pendiente',
      }),
    );
    expect(respuesta.datos.id_cita).toBe(idsPrueba.cita);
  });

  it('HU-16-CA-02: debe permitir visita con cliente anonimo', async () => {
    await contexto.visitasService.crear({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: null,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_cita: '2026-05-18',
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      estado_cita: 'pendiente',
    } as never);

    expect(contexto.clientesRepository.obtenerPorId).not.toHaveBeenCalled();
    expect(contexto.visitasRepository.crear.mock.calls[0][0]).toMatchObject({
      id_cliente: null,
    });
  });

  it('HU-16-CA-04: debe bloquear propiedad no disponible o no vinculada al asesor', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ estado_propiedad: 'vendida' }),
    );

    await esperarFalloApi(
      contexto.visitasService.crear({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: null,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        fecha_cita: '2026-05-18',
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
        estado_cita: 'pendiente',
      } as never),
      400,
      'La propiedad seleccionada no esta disponible para nuevas visitas',
    );
  });

  it('HU-16-CA-05: debe bloquear cruce de asesor o propiedad', async () => {
    contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    await esperarFalloApi(
      contexto.visitasService.crear({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: null,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        fecha_cita: '2026-05-18',
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
        estado_cita: 'pendiente',
      } as never),
      409,
      'Ya existe una cita programada en ese horario',
    );
  });
});

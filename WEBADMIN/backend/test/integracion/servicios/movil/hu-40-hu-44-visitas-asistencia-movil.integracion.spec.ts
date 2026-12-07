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
  usuarioJwtPrueba,
  visitaPrueba,
} from '../../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-40/HU-44. Visitas moviles + propiedad + agenda + geolocalizacion', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-16T20:00:00.000Z'));
    contexto = crearVisitasServiceUnitario();
    contexto.visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        id_usuario_colocador: idsPrueba.usuarioAsesor,
      }),
    );
    contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    contexto.visitasRepository.crear.mockResolvedValue({
      id_cita: idsPrueba.cita,
    });
    contexto.visitasRepository.actualizar.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('HU-40-CA-01: debe crear visita movil pendiente sobre propiedad asignada', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ estado_cita: 'pendiente' }),
    );

    const respuesta = await contexto.visitasService.crearMovil(
      usuarioJwtPrueba('ASESOR'),
      {
        id_propiedad: idsPrueba.propiedad,
        id_cliente: null,
        fecha_cita: '2026-05-16',
        hora_inicio_cita: '17:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion',
      } as never,
    );

    expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        estado_cita: 'pendiente',
      }),
    );
    expect(respuesta.datos.estado_cita).toBe('pendiente');
  });

  it('HU-40-CA-02: debe crear visita movil con cliente registrado activo', async () => {
    contexto.clientesRepository.obtenerPorId.mockResolvedValue(
      clienteActivoPrueba(),
    );
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ id_cliente: idsPrueba.cliente }),
    );

    await contexto.visitasService.crearMovil(usuarioJwtPrueba('ASESOR'), {
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      fecha_cita: '2026-05-16',
      hora_inicio_cita: '17:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion',
    } as never);

    expect(contexto.clientesRepository.obtenerPorId).toHaveBeenCalledWith(
      idsPrueba.cliente,
    );
    expect(contexto.visitasRepository.crear.mock.calls[0][0]).toMatchObject({
      id_cliente: idsPrueba.cliente,
    });
  });

  it('HU-40-CA-04: debe bloquear propiedad no disponible o no asignada al asesor', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        estado_propiedad: 'vendida',
        id_usuario_colocador: idsPrueba.usuarioAsesor,
      }),
    );

    await esperarFalloApi(
      contexto.visitasService.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        id_cliente: null,
        fecha_cita: '2026-05-16',
        hora_inicio_cita: '17:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion',
      } as never),
      400,
      'La propiedad seleccionada no esta disponible para nuevas visitas',
    );
  });

  it('HU-40-CA-05: debe bloquear cruce de agenda movil', async () => {
    contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    await esperarFalloApi(
      contexto.visitasService.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        id_cliente: null,
        fecha_cita: '2026-05-16',
        hora_inicio_cita: '17:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion',
      } as never),
      409,
      'Ya existe una cita programada en ese horario',
    );
  });

  function visitaConfirmadaDentroVentana() {
    return visitaPrueba({
      estado_cita: 'confirmada',
      es_activo_cita: true,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_inicio_cita: '2026-05-16T19:45:00.000Z',
      fecha_fin_cita: '2026-05-16T22:45:00.000Z',
      propiedad: propiedadDisponiblePrueba({
        id_usuario_colocador: idsPrueba.usuarioAsesor,
      }),
    });
  }

  it('HU-44-CA-01: debe marcar asistencia dentro del radio y ventana horaria', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaConfirmadaDentroVentana(),
    );

    await contexto.visitasService.marcarAsistenciaMovil(
      usuarioJwtPrueba('ASESOR'),
      idsPrueba.cita,
      {
        latitud_usuario: -19.0473,
        longitud_usuario: -65.2592,
      },
    );

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'realizada' }),
    );
  });

  it('HU-44-CA-02: debe rechazar asistencia fuera del radio permitido', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaConfirmadaDentroVentana(),
    );

    await esperarFalloApi(
      contexto.visitasService.marcarAsistenciaMovil(
        usuarioJwtPrueba('ASESOR'),
        idsPrueba.cita,
        {
          latitud_usuario: -19.0473,
          longitud_usuario: -66.2592,
        },
      ),
      400,
      'Aun no estas dentro de la zona permitida para marcar asistencia',
    );
  });
});

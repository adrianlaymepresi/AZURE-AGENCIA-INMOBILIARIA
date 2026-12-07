import { HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { VisitasService } from '../../../src/modules/visitas/visitas.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  asesorDisponiblePrueba,
  clienteActivoPrueba,
  cruceVisitaPrueba,
  fechaLaPazDesdeAhora,
  idsPrueba,
  propiedadDisponiblePrueba,
  usuarioJwtPrueba,
  visitaPrueba,
} from '../../soporte/datos-prueba';
import {
  crearMockClientesRepository,
  crearMockPropiedadesRepository,
  crearMockVisitasRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba funcional de aceptacion - HU-40 creacion de visitas desde movil', () => {
  let service: VisitasService;
  let visitasRepository: ReturnType<typeof crearMockVisitasRepository>;
  let propiedadesRepository: ReturnType<typeof crearMockPropiedadesRepository>;
  let clientesRepository: ReturnType<typeof crearMockClientesRepository>;

  beforeEach(() => {
    visitasRepository = crearMockVisitasRepository();
    propiedadesRepository = crearMockPropiedadesRepository();
    clientesRepository = crearMockClientesRepository();

    service = new VisitasService(
      visitasRepository as never,
      propiedadesRepository as never,
      clientesRepository as never,
    );

    visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        id_usuario_colocador: idsPrueba.usuarioAsesor,
      }),
    );
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    visitasRepository.crear.mockResolvedValue({
      id_cita: idsPrueba.cita,
    });
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'pendiente',
      }),
    );
  });

  it('HU-40-CA-01: debe registrar cita pendiente cuando la propiedad disponible pertenece al asesor colocador', async () => {
    const respuesta = await service.crearMovil(usuarioJwtPrueba('ASESOR'), {
      id_propiedad: idsPrueba.propiedad,
      fecha_cita: fechaLaPazDesdeAhora(2),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      nota_cita: 'Visita creada desde movil',
    });

    expect(respuesta.mensaje).toContain('Cita creada como pendiente');
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        estado_cita: 'pendiente',
        es_activo_cita: true,
      }),
    );
  });

  it('HU-40-CA-02: debe asociar cliente registrado activo cuando el asesor lo selecciona', async () => {
    await service.crearMovil(usuarioJwtPrueba('ASESOR'), {
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      fecha_cita: fechaLaPazDesdeAhora(2),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
    });

    expect(clientesRepository.obtenerPorId).toHaveBeenCalledWith(
      idsPrueba.cliente,
    );
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_cliente: idsPrueba.cliente,
      }),
    );
  });

  it('HU-40-CA-03: debe permitir crear visita movil con cliente anonimo', async () => {
    await service.crearMovil(usuarioJwtPrueba('ASESOR'), {
      id_propiedad: idsPrueba.propiedad,
      fecha_cita: fechaLaPazDesdeAhora(2),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
    });

    expect(clientesRepository.obtenerPorId).not.toHaveBeenCalled();
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_cliente: null,
      }),
    );
  });

  it('HU-40-CA-04: debe rechazar propiedad no disponible o no asignada al asesor como colocador', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValueOnce(
      propiedadDisponiblePrueba({
        estado_propiedad: 'vendida',
      }),
    );

    await esperarFalloApi(
      service.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        fecha_cita: fechaLaPazDesdeAhora(2),
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
      }),
      HttpStatus.BAD_REQUEST,
      'La propiedad seleccionada no esta disponible para nuevas visitas',
    );

    propiedadesRepository.obtenerCompletaPorId.mockResolvedValueOnce(
      propiedadDisponiblePrueba({
        id_usuario_colocador: idsPrueba.usuarioOtroAsesor,
      }),
    );

    await esperarFalloApi(
      service.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        fecha_cita: fechaLaPazDesdeAhora(2),
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
      }),
      HttpStatus.BAD_REQUEST,
      'La propiedad seleccionada no esta asignada a tu usuario colocador',
    );
  });

  it('HU-40-CA-05: debe bloquear la programacion cuando existe cruce de agenda del asesor o propiedad', async () => {
    visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    await esperarFalloApi(
      service.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        fecha_cita: fechaLaPazDesdeAhora(2),
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
      }),
      HttpStatus.CONFLICT,
      'Ya existe una cita programada en ese horario',
    );
  });

  it('HU-40-CA-06: debe rechazar fecha u horario movil que incumple reglas de negocio', async () => {
    await esperarFalloApi(
      service.crearMovil(usuarioJwtPrueba('ASESOR'), {
        id_propiedad: idsPrueba.propiedad,
        fecha_cita: fechaLaPazDesdeAhora(2),
        hora_inicio_cita: '20:30',
        duracion_minutos_cita: 240,
        lugar_encuentro_cita: 'Recepcion principal',
      }),
      HttpStatus.BAD_REQUEST,
      'La cita debe quedar dentro del horario permitido',
    );
  });
});

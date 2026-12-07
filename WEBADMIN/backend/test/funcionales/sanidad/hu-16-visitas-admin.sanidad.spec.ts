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
  visitaPrueba,
} from '../../soporte/datos-prueba';
import {
  crearMockClientesRepository,
  crearMockPropiedadesRepository,
  crearMockVisitasRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba funcional de sanidad - HU-16 programacion de visitas administrativas', () => {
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
      propiedadDisponiblePrueba(),
    );
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    visitasRepository.crear.mockResolvedValue({
      id_cita: idsPrueba.cita,
    });
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(visitaPrueba());
  });

  it('HU-16-CA-01: debe registrar una visita valida asociada a asesor, propiedad y cliente', async () => {
    const respuesta = await service.crear({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_cita: fechaLaPazDesdeAhora(3),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      estado_cita: 'pendiente',
      nota_cita: 'Cliente interesado en visita completa',
    });

    expect(respuesta.mensaje).toBe('Cita creada correctamente');
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: idsPrueba.cliente,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        estado_cita: 'pendiente',
        es_activo_cita: true,
      }),
    );
  });

  it('HU-16-CA-02: debe permitir programar una visita administrativa con cliente anonimo', async () => {
    await service.crear({
      id_propiedad: idsPrueba.propiedad,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_cita: fechaLaPazDesdeAhora(3),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: 'Recepcion principal',
      estado_cita: 'pendiente',
    });

    expect(clientesRepository.obtenerPorId).not.toHaveBeenCalled();
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_cliente: null,
      }),
    );
  });

  it('HU-16-CA-03: debe bloquear una visita administrativa cuando el asesor tiene cruce de agenda', async () => {
    visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    await esperarFalloApi(
      service.crear({
        id_propiedad: idsPrueba.propiedad,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        fecha_cita: fechaLaPazDesdeAhora(3),
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 180,
        lugar_encuentro_cita: 'Recepcion principal',
        estado_cita: 'pendiente',
      }),
      HttpStatus.CONFLICT,
      'Ya existe una cita programada en ese horario',
    );
  });
});

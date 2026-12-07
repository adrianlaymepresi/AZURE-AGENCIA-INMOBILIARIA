import type { INestApplication } from '@nestjs/common';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import request from 'supertest';
import { ClientesRepository } from '../../../../src/modules/clientes/clientes.repository';
import { PropiedadesRepository } from '../../../../src/modules/propiedades/propiedades.repository';
import { VisitasController } from '../../../../src/modules/visitas/visitas.controller';
import { VisitasRepository } from '../../../../src/modules/visitas/visitas.repository';
import { VisitasService } from '../../../../src/modules/visitas/visitas.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearTokenAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  asesorDisponiblePrueba,
  clienteActivoPrueba,
  cruceVisitaPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
  visitaPrueba,
} from '../../../soporte/datos-prueba';
import {
  crearMockE2E,
  crearVisitaMovilPayloadE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-40/HU-44. Visitas y asistencia movil', () => {
  let app: INestApplication;
  let visitasRepository: ReturnType<typeof crearMockE2E>;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;
  let clientesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-16T20:00:00.000Z'));
    visitasRepository = crearMockE2E([
      'obtenerAsesorPorId',
      'buscarCrucesActivos',
      'crear',
      'actualizar',
      'eliminarFisico',
      'obtenerCompletaPorId',
      'buscarDisponibilidadDia',
      'buscarAsesores',
      'buscarClientes',
      'buscarPropiedadesAsesor',
      'buscarPropiedadesColocadorMovil',
      'listarVisitasDashboardDia',
      'listarConfirmadasVencidasAntesDe',
      'listarVisitasAsesorColocador',
      'listarVisitasHoyAsesorColocador',
      'listarConfirmadasVencidasAsesorColocadorAntesDe',
      'marcarNoAsistioAsesorMasivo',
    ]);
    propiedadesRepository = crearMockE2E(['obtenerCompletaPorId']);
    clientesRepository = crearMockE2E(['obtenerPorId']);
    app = await crearAppE2EPrueba({
      controllers: [VisitasController],
      providers: [
        VisitasService,
        { provide: VisitasRepository, useValue: visitasRepository },
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        { provide: ClientesRepository, useValue: clientesRepository },
      ],
    });
  });

  afterEach(async () => {
    jest.useRealTimers();
    await cerrarAppE2E(app);
  });

  function prepararCreacionMovil() {
    visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    visitasRepository.crear.mockResolvedValue({ id_cita: idsPrueba.cita });
  }

  it('HU-40-CA-01: POST /visitas/movil debe crear visita pendiente sobre propiedad asignada al asesor', async () => {
    prepararCreacionMovil();
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ estado_cita: 'pendiente' }),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send(
        crearVisitaMovilPayloadE2E({
          id_cliente: null,
          fecha_cita: '2026-05-18',
        }),
      )
      .expect(201);

    expect(respuesta.body.datos.estado_cita).toBe('pendiente');
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ id_usuario_asesor: idsPrueba.usuarioAsesor }),
    );
  });

  it('HU-40-CA-02: POST /visitas/movil debe asociar cliente registrado activo', async () => {
    prepararCreacionMovil();
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(visitaPrueba());

    await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send(crearVisitaMovilPayloadE2E({ fecha_cita: '2026-05-18' }))
      .expect(201);

    expect(clientesRepository.obtenerPorId).toHaveBeenCalledWith(
      idsPrueba.cliente,
    );
  });

  it('HU-40-CA-03: POST /visitas/movil debe permitir cliente anonimo', async () => {
    prepararCreacionMovil();
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({ id_cliente: null, cliente: null }),
    );

    await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send(
        crearVisitaMovilPayloadE2E({
          id_cliente: null,
          fecha_cita: '2026-05-18',
        }),
      )
      .expect(201);

    expect(clientesRepository.obtenerPorId).not.toHaveBeenCalled();
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ id_cliente: null }),
    );
  });

  it('HU-40-CA-04: POST /visitas/movil debe bloquear propiedad no disponible o no asignada', async () => {
    visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ estado_propiedad: 'vendida' }),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send(
        crearVisitaMovilPayloadE2E({
          id_cliente: null,
          fecha_cita: '2026-05-18',
        }),
      )
      .expect(400);

    expect(respuesta.body.mensaje).toContain('disponible');
  });

  it('HU-40-CA-05: POST /visitas/movil debe bloquear cruce de agenda', async () => {
    prepararCreacionMovil();
    visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send(
        crearVisitaMovilPayloadE2E({
          id_cliente: null,
          fecha_cita: '2026-05-18',
        }),
      )
      .expect(409);

    expect(respuesta.body.mensaje).toContain('cita programada');
  });

  it('HU-44-CA-01: PATCH /visitas/movil/:idCita/asistencia debe marcar asistencia dentro de radio y ventana', async () => {
    const visitaConfirmada = visitaPrueba({
      estado_cita: 'confirmada',
      fecha_inicio_cita: '2026-05-16T19:45:00.000Z',
      fecha_fin_cita: '2026-05-16T22:45:00.000Z',
    });
    visitasRepository.obtenerCompletaPorId
      .mockResolvedValueOnce(visitaConfirmada)
      .mockResolvedValueOnce({ ...visitaConfirmada, estado_cita: 'realizada' });
    visitasRepository.actualizar.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(`/api/visitas/movil/${idsPrueba.cita}/asistencia`)
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send({ latitud_usuario: -19.0473, longitud_usuario: -65.2592 })
      .expect(200);

    expect(visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'realizada' }),
    );
  });

  it('HU-44-CA-02: PATCH /visitas/movil/:idCita/asistencia debe rechazar asistencia fuera de radio', async () => {
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'confirmada',
        fecha_inicio_cita: '2026-05-16T19:45:00.000Z',
        fecha_fin_cita: '2026-05-16T22:45:00.000Z',
      }),
    );

    const respuesta = await request(app.getHttpServer())
      .patch(`/api/visitas/movil/${idsPrueba.cita}/asistencia`)
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send({ latitud_usuario: 0, longitud_usuario: 0 })
      .expect(400);

    expect(respuesta.body.mensaje).toContain('zona permitida');
  });

  it('HU-44-CA-03: PATCH /visitas/movil/:idCita/asistencia debe rechazar asistencia fuera de ventana horaria', async () => {
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'confirmada',
        fecha_inicio_cita: '2026-05-17T19:45:00.000Z',
        fecha_fin_cita: '2026-05-17T22:45:00.000Z',
      }),
    );

    const respuesta = await request(app.getHttpServer())
      .patch(`/api/visitas/movil/${idsPrueba.cita}/asistencia`)
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .send({ latitud_usuario: -19.0473, longitud_usuario: -65.2592 })
      .expect(400);

    expect(respuesta.body.mensaje).toContain('aun no se puede marcar');
  });
});

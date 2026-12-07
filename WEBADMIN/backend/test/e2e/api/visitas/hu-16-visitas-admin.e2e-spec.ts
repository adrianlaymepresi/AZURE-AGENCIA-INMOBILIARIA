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
  crearCookieAccesoE2E,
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
  crearVisitaPayloadE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-16. Programacion de visitas administrativas', () => {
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

  function prepararVisitaValida() {
    visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    visitasRepository.crear.mockResolvedValue({ id_cita: idsPrueba.cita });
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(visitaPrueba());
  }

  it('HU-16-CA-01: POST /visitas debe crear visita valida con cliente registrado', async () => {
    prepararVisitaValida();
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearVisitaPayloadE2E({ fecha_cita: '2026-05-18' }))
      .expect(201);

    expect(respuesta.body.datos.id_cita).toBe(idsPrueba.cita);
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ id_cliente: idsPrueba.cliente }),
    );
  });

  it('HU-16-CA-02: POST /visitas debe permitir cliente anonimo', async () => {
    prepararVisitaValida();

    await request(app.getHttpServer())
      .post('/api/visitas')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(
        crearVisitaPayloadE2E({ id_cliente: null, fecha_cita: '2026-05-18' }),
      )
      .expect(201);

    expect(clientesRepository.obtenerPorId).not.toHaveBeenCalled();
    expect(visitasRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ id_cliente: null }),
    );
  });

  it('HU-16-CA-03: POST /visitas debe bloquear anticipacion menor a 24 horas', async () => {
    visitasRepository.obtenerAsesorPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(
        crearVisitaPayloadE2E({
          id_cliente: null,
          fecha_cita: '2026-05-16',
          hora_inicio_cita: '16:30',
        }),
      )
      .expect(400);

    expect(respuesta.body.mensaje).toContain('24 horas');
  });

  it('HU-16-CA-05: POST /visitas debe bloquear cruce de asesor o propiedad', async () => {
    prepararVisitaValida();
    visitasRepository.buscarCrucesActivos.mockResolvedValue([
      cruceVisitaPrueba(),
    ]);

    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(
        crearVisitaPayloadE2E({ id_cliente: null, fecha_cita: '2026-05-18' }),
      )
      .expect(409);

    expect(respuesta.body.mensaje).toContain('cita programada');
  });
});

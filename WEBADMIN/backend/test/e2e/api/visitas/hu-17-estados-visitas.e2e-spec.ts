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
import { idsPrueba, visitaPrueba } from '../../../soporte/datos-prueba';
import { crearMockE2E } from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-17. Gestion de estados de visitas', () => {
  let app: INestApplication;
  let visitasRepository: ReturnType<typeof crearMockE2E>;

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
    app = await crearAppE2EPrueba({
      controllers: [VisitasController],
      providers: [
        VisitasService,
        { provide: VisitasRepository, useValue: visitasRepository },
        {
          provide: PropiedadesRepository,
          useValue: crearMockE2E(['obtenerCompletaPorId']),
        },
        {
          provide: ClientesRepository,
          useValue: crearMockE2E(['obtenerPorId']),
        },
      ],
    });
  });

  afterEach(async () => {
    jest.useRealTimers();
    await cerrarAppE2E(app);
  });

  it('HU-17-CA-01: PATCH /visitas/:idCita/confirmar debe confirmar una visita pendiente', async () => {
    visitasRepository.obtenerCompletaPorId
      .mockResolvedValueOnce(visitaPrueba({ estado_cita: 'pendiente' }))
      .mockResolvedValueOnce(visitaPrueba({ estado_cita: 'confirmada' }));
    visitasRepository.actualizar.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(`/api/visitas/${idsPrueba.cita}/confirmar`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'confirmada' }),
    );
  });

  it('HU-17-CA-02: PATCH /visitas/:idCita/cancelar debe cancelar una visita antes de iniciar', async () => {
    visitasRepository.obtenerCompletaPorId
      .mockResolvedValueOnce(visitaPrueba({ estado_cita: 'confirmada' }))
      .mockResolvedValueOnce(visitaPrueba({ estado_cita: 'cancelada' }));
    visitasRepository.actualizar.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(`/api/visitas/${idsPrueba.cita}/cancelar`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({
        estado_cita: 'cancelada',
        es_activo_cita: false,
      }),
    );
  });

  it('HU-17-CA-03: PATCH /visitas/:idCita/realizar debe cerrar cita como realizada cuando corresponde', async () => {
    const visitaIniciada = visitaPrueba({
      estado_cita: 'confirmada',
      fecha_inicio_cita: '2026-05-16T19:00:00.000Z',
      fecha_fin_cita: '2026-05-16T22:00:00.000Z',
    });
    visitasRepository.obtenerCompletaPorId
      .mockResolvedValueOnce(visitaIniciada)
      .mockResolvedValueOnce({ ...visitaIniciada, estado_cita: 'realizada' });
    visitasRepository.actualizar.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(`/api/visitas/${idsPrueba.cita}/realizar`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'realizada' }),
    );
  });

  it('HU-17-CA-04: PATCH /visitas/:idCita/no-asistio-asesor debe registrar inasistencia operativa', async () => {
    const visitaIniciada = visitaPrueba({
      estado_cita: 'confirmada',
      fecha_inicio_cita: '2026-05-16T19:00:00.000Z',
      fecha_fin_cita: '2026-05-16T22:00:00.000Z',
    });
    visitasRepository.obtenerCompletaPorId
      .mockResolvedValueOnce(visitaIniciada)
      .mockResolvedValueOnce({
        ...visitaIniciada,
        estado_cita: 'no_asistio_asesor',
      });
    visitasRepository.actualizar.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(`/api/visitas/${idsPrueba.cita}/no-asistio-asesor`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({ estado_cita: 'no_asistio_asesor' }),
    );
  });
});

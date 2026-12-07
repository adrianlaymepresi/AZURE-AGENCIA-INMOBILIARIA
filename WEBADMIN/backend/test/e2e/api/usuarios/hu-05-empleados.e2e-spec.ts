import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { ReferenciasRepository } from '../../../../src/common/database/referencias.repository';
import { EmpleadosController } from '../../../../src/modules/empleados/empleados.controller';
import { EmpleadosRepository } from '../../../../src/modules/empleados/empleados.repository';
import { EmpleadosService } from '../../../../src/modules/empleados/empleados.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import { idsPrueba } from '../../../soporte/datos-prueba';
import {
  crearEmpleadoPayloadE2E,
  crearMockE2E,
  empleadoRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-05. Gestion de empleados', () => {
  let app: INestApplication;
  let empleadosRepository: ReturnType<typeof crearMockE2E>;
  let referenciasRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    empleadosRepository = crearMockE2E([
      'listarEmpleados',
      'obtenerPorId',
      'existeCi',
      'existeCorreo',
      'crear',
      'actualizar',
      'eliminarFisico',
    ]);
    referenciasRepository = crearMockE2E(['contarPorCampo']);
    app = await crearAppE2EPrueba({
      controllers: [EmpleadosController],
      providers: [
        EmpleadosService,
        { provide: EmpleadosRepository, useValue: empleadosRepository },
        { provide: ReferenciasRepository, useValue: referenciasRepository },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-05-CA-01: POST /empleados debe registrar un empleado valido', async () => {
    empleadosRepository.existeCi.mockResolvedValue(false);
    empleadosRepository.existeCorreo.mockResolvedValue(false);
    empleadosRepository.crear.mockResolvedValue(empleadoRegistroE2E());

    const respuesta = await request(app.getHttpServer())
      .post('/api/empleados')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearEmpleadoPayloadE2E())
      .expect(201);

    expect(respuesta.body.datos.ci_empleado).toBe('20202020');
  });

  it('HU-05-CA-02: POST /empleados debe bloquear duplicidad por CI o correo', async () => {
    empleadosRepository.existeCi.mockResolvedValue(true);

    const respuesta = await request(app.getHttpServer())
      .post('/api/empleados')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearEmpleadoPayloadE2E())
      .expect(409);

    expect(respuesta.body.mensaje).toContain('CI');
  });

  it('HU-05-CA-03: PATCH /empleados/:id/archivar y /reactivar deben cambiar estado operativo', async () => {
    empleadosRepository.obtenerPorId.mockResolvedValue(empleadoRegistroE2E());
    empleadosRepository.actualizar
      .mockResolvedValueOnce(empleadoRegistroE2E({ es_activo_empleado: false }))
      .mockResolvedValueOnce(empleadoRegistroE2E());

    await request(app.getHttpServer())
      .patch(`/api/empleados/${idsPrueba.empleadoAsesor}/archivar`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/empleados/${idsPrueba.empleadoAsesor}/reactivar`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);
  });

  it('HU-05-CA-04: POST /empleados debe rechazar payload invalido por DTO', async () => {
    await request(app.getHttpServer())
      .post('/api/empleados')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearEmpleadoPayloadE2E({ ci_empleado: 'ABC' }))
      .expect(400);
  });
});

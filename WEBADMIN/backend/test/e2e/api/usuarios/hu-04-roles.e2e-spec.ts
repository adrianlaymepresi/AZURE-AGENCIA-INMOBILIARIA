import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { RolesController } from '../../../../src/modules/roles/roles.controller';
import { RolesRepository } from '../../../../src/modules/roles/roles.repository';
import { RolesService } from '../../../../src/modules/roles/roles.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  crearMockE2E,
  rolRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-04. Administracion de roles operativos', () => {
  let app: INestApplication;
  let rolesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    rolesRepository = crearMockE2E([
      'listarRoles',
      'obtenerPorId',
      'buscarPorNombre',
      'crear',
      'actualizar',
    ]);
    app = await crearAppE2EPrueba({
      controllers: [RolesController],
      providers: [
        RolesService,
        { provide: RolesRepository, useValue: rolesRepository },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-04-CA-01: POST /roles debe crear un rol valido con usuario autorizado', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue(null);
    rolesRepository.crear.mockResolvedValue(rolRegistroE2E('ASESOR'));

    const respuesta = await request(app.getHttpServer())
      .post('/api/roles')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send({ nombre_rol: 'ASESOR', descripcion_rol: 'Asesor comercial' })
      .expect(201);

    expect(respuesta.body.exito).toBe(true);
    expect(respuesta.body.datos.nombre_rol).toBe('ASESOR');
  });

  it('HU-04-CA-02: POST /roles debe bloquear un nombre de rol duplicado', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue(rolRegistroE2E('ASESOR'));

    const respuesta = await request(app.getHttpServer())
      .post('/api/roles')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send({ nombre_rol: 'ASESOR' })
      .expect(409);

    expect(respuesta.body.mensaje).toContain('Ya existe un rol');
  });

  it('HU-04-CA-03: POST /roles debe bloquear acceso sin autenticacion', async () => {
    await request(app.getHttpServer())
      .post('/api/roles')
      .send({ nombre_rol: 'ASESOR' })
      .expect(401);
  });
});

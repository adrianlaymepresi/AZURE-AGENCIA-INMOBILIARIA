import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { ReferenciasRepository } from '../../../../src/common/database/referencias.repository';
import { EmpleadosRepository } from '../../../../src/modules/empleados/empleados.repository';
import { RolesRepository } from '../../../../src/modules/roles/roles.repository';
import { UsuariosController } from '../../../../src/modules/usuarios/usuarios.controller';
import { UsuariosRepository } from '../../../../src/modules/usuarios/usuarios.repository';
import { UsuariosService } from '../../../../src/modules/usuarios/usuarios.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  crearMockE2E,
  crearUsuarioPayloadE2E,
  empleadoRegistroE2E,
  rolRegistroE2E,
  usuarioRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';

describe('Prueba E2E - HU-06. Gestion de usuarios internos', () => {
  let app: INestApplication;
  let usuariosRepository: ReturnType<typeof crearMockE2E>;
  let empleadosRepository: ReturnType<typeof crearMockE2E>;
  let rolesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    usuariosRepository = crearMockE2E([
      'listarUsuarios',
      'obtenerPorId',
      'existeNombreUsuario',
      'existeUsuarioPorEmpleadoYRol',
      'crear',
      'actualizar',
      'eliminarFisico',
    ]);
    empleadosRepository = crearMockE2E(['buscarPorCi', 'obtenerPorId']);
    rolesRepository = crearMockE2E(['obtenerPorId']);
    app = await crearAppE2EPrueba({
      controllers: [UsuariosController],
      providers: [
        UsuariosService,
        { provide: UsuariosRepository, useValue: usuariosRepository },
        { provide: EmpleadosRepository, useValue: empleadosRepository },
        { provide: RolesRepository, useValue: rolesRepository },
        {
          provide: ReferenciasRepository,
          useValue: crearMockE2E(['contarPorCampo']),
        },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-06-CA-01: POST /usuarios debe crear usuario asociado a empleado y rol', async () => {
    empleadosRepository.buscarPorCi.mockResolvedValue(empleadoRegistroE2E());
    rolesRepository.obtenerPorId.mockResolvedValue(rolRegistroE2E('ASESOR'));
    usuariosRepository.existeUsuarioPorEmpleadoYRol.mockResolvedValue(false);
    usuariosRepository.existeNombreUsuario.mockResolvedValue(false);
    usuariosRepository.crear.mockResolvedValue(usuarioRegistroE2E());

    const respuesta = await request(app.getHttpServer())
      .post('/api/usuarios')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearUsuarioPayloadE2E())
      .expect(201);

    expect(respuesta.body.datos.nombre_usuario).toBe('ASESORPRUEBA20202020');
    expect(contieneDatoSensible(respuesta.body.datos)).toBe(false);
  });

  it('HU-06-CA-04: POST /usuarios debe bloquear nombre de usuario duplicado', async () => {
    empleadosRepository.buscarPorCi.mockResolvedValue(empleadoRegistroE2E());
    rolesRepository.obtenerPorId.mockResolvedValue(rolRegistroE2E('ASESOR'));
    usuariosRepository.existeUsuarioPorEmpleadoYRol.mockResolvedValue(false);
    usuariosRepository.existeNombreUsuario.mockResolvedValue(true);

    const respuesta = await request(app.getHttpServer())
      .post('/api/usuarios')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearUsuarioPayloadE2E())
      .expect(409);

    expect(respuesta.body.mensaje).toContain('usuario');
  });

  it('HU-06-CA-05: POST /usuarios debe rechazar empleado inexistente', async () => {
    empleadosRepository.buscarPorCi.mockResolvedValue(null);

    const respuesta = await request(app.getHttpServer())
      .post('/api/usuarios')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearUsuarioPayloadE2E())
      .expect(400);

    expect(respuesta.body.mensaje).toContain('empleado');
  });
});

import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { SupabaseService } from '../../../../src/common/database/supabase.service';
import { hashearContrasenia } from '../../../../src/common/utils/bcrypt.util';
import { AuthController } from '../../../../src/modules/auth/auth.controller';
import { AuthRepository } from '../../../../src/modules/auth/auth.repository';
import { AuthService } from '../../../../src/modules/auth/auth.service';
import {
  cerrarAppE2E,
  contieneSetCookie,
  crearAppE2EPrueba,
} from '../../../soporte/app-e2e-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';
import { crearMockAuthRepository } from '../../../soporte/mocks-prueba';

describe('Prueba E2E - HU-01. Inicio de sesion administrativo y control de acceso', () => {
  let app: INestApplication;
  let authRepository: ReturnType<typeof crearMockAuthRepository>;

  beforeEach(async () => {
    authRepository = crearMockAuthRepository();
    app = await crearAppE2EPrueba({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: AuthRepository, useValue: authRepository },
        { provide: SupabaseService, useValue: {} },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-01-CA-01: POST /auth/iniciar-sesion debe autenticar usuario WEBADMIN permitido y escribir cookies', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ADMINISTRADOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });
    authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(usuario);
    authRepository.actualizarUltimaSesion.mockResolvedValue(undefined);

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/iniciar-sesion')
      .send({ nombre_usuario: usuario.nombre_usuario, contrasenia })
      .expect(201);

    expect(respuesta.body.exito).toBe(true);
    expect(respuesta.body.datos).toMatchObject({
      nombre_usuario: usuario.nombre_usuario,
      rol: 'ADMINISTRADOR',
    });
    expect(
      contieneSetCookie(respuesta.headers['set-cookie'], 'token_acceso'),
    ).toBe(true);
    expect(
      contieneSetCookie(respuesta.headers['set-cookie'], 'token_refresco'),
    ).toBe(true);
    expect(contieneDatoSensible(respuesta.body.datos)).toBe(false);
  });

  it('HU-01-CA-03: POST /auth/iniciar-sesion debe rechazar ASESOR en WEBADMIN', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ASESOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });
    authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(usuario);

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/iniciar-sesion')
      .send({ nombre_usuario: usuario.nombre_usuario, contrasenia })
      .expect(401);

    expect(respuesta.body.exito).toBe(false);
    expect(respuesta.body.mensaje).toContain('WEBADMIN');
    expect(respuesta.headers['set-cookie']).toBeUndefined();
  });
});

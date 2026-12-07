import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { SupabaseService } from '../../../../src/common/database/supabase.service';
import { AuthController } from '../../../../src/modules/auth/auth.controller';
import { AuthRepository } from '../../../../src/modules/auth/auth.repository';
import { AuthService } from '../../../../src/modules/auth/auth.service';
import {
  cerrarAppE2E,
  contieneSetCookie,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
  crearCookieRefrescoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
} from '../../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../../soporte/mocks-prueba';

describe('Prueba E2E - HU-02. Refresh y cierre de sesion WEBADMIN', () => {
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

  it('HU-02-CA-01: POST /auth/refrescar debe renovar sesion con token_refresco vigente', async () => {
    authRepository.buscarUsuarioPorId.mockResolvedValue(
      usuarioAutenticacionPrueba('ADMINISTRADOR'),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/refrescar')
      .set('Cookie', crearCookieRefrescoE2E(idsPrueba.usuarioAdmin))
      .send()
      .expect(201);

    expect(respuesta.body.exito).toBe(true);
    expect(respuesta.body.datos.rol).toBe('ADMINISTRADOR');
    expect(
      contieneSetCookie(respuesta.headers['set-cookie'], 'token_acceso'),
    ).toBe(true);
  });

  it('HU-02-CA-02: POST /auth/refrescar debe exigir login cuando el refresh es invalido', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/refrescar')
      .set('Cookie', 'token_refresco=token-invalido')
      .send()
      .expect(401);

    expect(respuesta.body.exito).toBe(false);
    expect(respuesta.body.mensaje).toContain('sesion');
  });

  it('HU-02-CA-03: POST /auth/cerrar-sesion debe limpiar cookies de autenticacion', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/cerrar-sesion')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send()
      .expect(201);

    expect(respuesta.body.datos.sesion_cerrada).toBe(true);
    expect(
      contieneSetCookie(respuesta.headers['set-cookie'], 'token_acceso'),
    ).toBe(true);
    expect(
      contieneSetCookie(respuesta.headers['set-cookie'], 'token_refresco'),
    ).toBe(true);
  });
});

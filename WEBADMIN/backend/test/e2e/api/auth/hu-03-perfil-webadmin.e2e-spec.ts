import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { SupabaseService } from '../../../../src/common/database/supabase.service';
import { AuthController } from '../../../../src/modules/auth/auth.controller';
import { AuthRepository } from '../../../../src/modules/auth/auth.repository';
import { AuthService } from '../../../../src/modules/auth/auth.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../../soporte/mocks-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';

describe('Prueba E2E - HU-03. Perfil del usuario administrativo', () => {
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

  it('HU-03-CA-01: GET /auth/perfil debe devolver perfil WEBADMIN con cookie valida', async () => {
    authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('BROKER'),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/auth/perfil')
      .set('Cookie', crearCookieAccesoE2E('BROKER'))
      .expect(200);

    expect(respuesta.body.exito).toBe(true);
    expect(respuesta.body.datos.rol).toBe('BROKER');
    expect(contieneDatoSensible(respuesta.body.datos)).toBe(false);
  });

  it('HU-03-CA-03: GET /auth/perfil debe rechazar solicitudes sin token', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/api/auth/perfil')
      .expect(401);

    expect(respuesta.body.exito).toBe(false);
  });
});

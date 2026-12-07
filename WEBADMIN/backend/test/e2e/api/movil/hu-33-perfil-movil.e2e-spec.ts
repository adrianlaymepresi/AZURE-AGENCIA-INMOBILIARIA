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
  crearTokenAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../../soporte/mocks-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';

describe('Prueba E2E - HU-33. Perfil movil del asesor', () => {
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

  it('HU-33-CA-01: GET /auth/movil/perfil debe devolver perfil con Bearer valido', async () => {
    authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('ASESOR'),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/auth/movil/perfil')
      .set('Authorization', `Bearer ${crearTokenAccesoE2E('ASESOR')}`)
      .expect(200);

    expect(respuesta.body.datos.rol).toBe('ASESOR');
    expect(contieneDatoSensible(respuesta.body.datos)).toBe(false);
  });

  it('HU-33-CA-03: GET /auth/movil/perfil debe rechazar Bearer ausente o invalido', async () => {
    await request(app.getHttpServer())
      .get('/api/auth/movil/perfil')
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/auth/movil/perfil')
      .set('Authorization', 'Bearer token-invalido')
      .expect(401);
  });
});

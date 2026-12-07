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
  crearAppE2EPrueba,
} from '../../../soporte/app-e2e-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../../soporte/mocks-prueba';

describe('Prueba E2E - HU-31. Inicio de sesion movil del asesor', () => {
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

  it('HU-31-CA-01: POST /auth/movil/iniciar-sesion debe devolver tokens para ASESOR activo', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ASESOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });
    authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(usuario);
    authRepository.actualizarUltimaSesion.mockResolvedValue(undefined);

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/movil/iniciar-sesion')
      .send({ nombre_usuario: usuario.nombre_usuario, contrasenia })
      .expect(201);

    expect(respuesta.body.datos.token_acceso).toEqual(expect.any(String));
    expect(respuesta.body.datos.token_refresco).toEqual(expect.any(String));
    expect(respuesta.body.datos.usuario.rol).toBe('ASESOR');
  });

  it('HU-31-CA-02: POST /auth/movil/iniciar-sesion debe rechazar roles WEBADMIN', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ADMINISTRADOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });
    authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(usuario);

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/movil/iniciar-sesion')
      .send({ nombre_usuario: usuario.nombre_usuario, contrasenia })
      .expect(401);

    expect(respuesta.body.mensaje).toContain('aplicacion movil');
  });

  it('HU-31-CA-03: POST /auth/movil/iniciar-sesion debe responder error controlado con credenciales invalidas', async () => {
    authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(null);

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/movil/iniciar-sesion')
      .send({ nombre_usuario: 'NOEXISTE', contrasenia: 'Temporal123*' })
      .expect(401);

    expect(respuesta.body.exito).toBe(false);
    expect(respuesta.body.mensaje).toContain('incorrectos');
  });
});

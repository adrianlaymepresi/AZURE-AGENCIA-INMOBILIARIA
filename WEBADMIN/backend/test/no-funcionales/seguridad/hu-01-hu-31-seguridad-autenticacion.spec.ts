import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, jest } from '@jest/globals';
import { JwtAuthGuard } from '../../../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../src/common/guards/roles.guard';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
  usuarioJwtPrueba,
} from '../../soporte/datos-prueba';
import {
  contieneDatoSensible,
  crearContextoHttpPrueba,
} from '../../soporte/seguridad-prueba';
import { crearMockAuthRepository } from '../../soporte/mocks-prueba';

describe('Prueba no funcional de seguridad - RNF-01/RNF-12/RNF-14/RNF-17/RNF-18 / HU-01-HU-31-HU-33', () => {
  it('RNF-01/RNF-17 / HU-01: debe rechazar acceso protegido cuando no existe token', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, crearConfigServicePrueba());

    try {
      guard.canActivate(
        crearContextoHttpPrueba({
          cookies: {},
          headers: {},
        }),
      );
    } catch (error) {
      expect((error as { getStatus: () => number }).getStatus()).toBe(
        HttpStatus.UNAUTHORIZED,
      );
      return;
    }

    throw new Error('Se esperaba rechazo por token ausente');
  });

  it('RNF-14/RNF-16 / HU-31: debe bloquear un rol administrativo en una ruta exclusiva de ASESOR', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['ASESOR']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    try {
      guard.canActivate(
        crearContextoHttpPrueba({
          usuario: usuarioJwtPrueba('ADMINISTRADOR', idsPrueba.usuarioAdmin),
        }),
      );
    } catch (error) {
      expect((error as { getStatus: () => number }).getStatus()).toBe(
        HttpStatus.FORBIDDEN,
      );
      return;
    }

    throw new Error('Se esperaba bloqueo por rol no permitido');
  });

  it('RNF-18 / HU-33: debe construir perfil autenticado sin datos sensibles', async () => {
    const authRepository = crearMockAuthRepository();
    const service = new AuthService(
      authRepository as never,
      crearConfigServicePrueba(),
      {} as never,
    );

    authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('ASESOR'),
    );

    const respuesta = await service.obtenerPerfilMovil(
      usuarioJwtPrueba('ASESOR'),
    );

    expect(respuesta.datos).toMatchObject({
      id_usuario: idsPrueba.usuarioAsesor,
      rol: 'ASESOR',
    });
    expect(contieneDatoSensible(respuesta.datos)).toBe(false);
  });
});

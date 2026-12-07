import { Reflector } from '@nestjs/core';
import { describe, expect, it, jest } from '@jest/globals';
import { JwtAuthGuard } from '../../../src/common/guards/jwt-auth.guard';
import { crearJwtHs256 } from '../../../src/common/utils/jwt.util';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import { usuarioJwtPrueba } from '../../soporte/datos-prueba';
import { crearContextoHttpPrueba } from '../../soporte/seguridad-prueba';

describe('Prueba no funcional de compatibilidad - RNF-02/RNF-15/RNF-46/RNF-47 / WEBADMIN-WEBPUBLICA-MOVIL', () => {
  it('RNF-15 / HU-23: debe permitir consumo publico sin credenciales cuando la ruta esta marcada como publica', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(true),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, crearConfigServicePrueba());

    expect(
      guard.canActivate(
        crearContextoHttpPrueba({
          cookies: {},
          headers: {},
        }),
      ),
    ).toBe(true);
  });

  it('RNF-02/RNF-03 / HU-01: debe aceptar token de WEBADMIN desde cookie HttpOnly simulada', () => {
    const config = crearConfigServicePrueba();
    const token = crearJwtHs256(
      usuarioJwtPrueba('BROKER'),
      'secreto-access-pruebas-funcionales',
      '30m',
    );
    const request: Record<string, unknown> = {
      cookies: {
        token_acceso: token,
      },
      headers: {},
    };
    const guard = new JwtAuthGuard(
      {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector,
      config,
    );

    expect(guard.canActivate(crearContextoHttpPrueba(request))).toBe(true);
    expect(request.usuario).toMatchObject({
      nombre_rol: 'BROKER',
    });
  });

  it('RNF-02/RNF-07 / HU-31: debe aceptar token de MOVIL desde Authorization Bearer', () => {
    const config = crearConfigServicePrueba();
    const token = crearJwtHs256(
      usuarioJwtPrueba('ASESOR'),
      'secreto-access-pruebas-funcionales',
      '30m',
    );
    const request: Record<string, unknown> = {
      cookies: {},
      headers: {
        authorization: `Bearer ${token}`,
      },
    };
    const guard = new JwtAuthGuard(
      {
        getAllAndOverride: jest.fn().mockReturnValue(false),
      } as unknown as Reflector,
      config,
    );

    expect(guard.canActivate(crearContextoHttpPrueba(request))).toBe(true);
    expect(request.usuario).toMatchObject({
      nombre_rol: 'ASESOR',
    });
  });
});

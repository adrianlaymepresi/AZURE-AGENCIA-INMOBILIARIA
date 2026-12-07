import { jest } from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

const valoresConfigBase: Record<string, string | boolean | undefined> = {
  'entorno.frontendUrl': 'http://localhost:3000',
  'entorno.frontendUrlProduccion': undefined,
  'entorno.jwt.accessSecret': 'secreto-access-pruebas-funcionales',
  'entorno.jwt.refreshSecret': 'secreto-refresh-pruebas-funcionales',
  'entorno.jwt.accessExpiresIn': '30m',
  'entorno.jwt.refreshExpiresIn': '1d',
  'entorno.cookies.accessToken': 'token_acceso',
  'entorno.cookies.refreshToken': 'token_refresco',
  'entorno.cookies.secure': false,
  'entorno.cookies.sameSite': 'lax',
  'entorno.cookies.domain': undefined,
  'entorno.supabase.url': 'http://localhost:54321',
  'entorno.supabase.bucketImagenesUsuarios': 'imagenes-usuarios',
};

export function crearConfigServicePrueba(
  sobreescritura: Record<string, string | boolean | undefined> = {},
) {
  const valores = {
    ...valoresConfigBase,
    ...sobreescritura,
  };

  return {
    get: jest.fn((clave: string) => valores[clave]),
  } as unknown as ConfigService;
}

export function crearRespuestaHttpPrueba() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  } as unknown as Response;
}

import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import { ApiException } from '../exceptions/api.exception';
import { convertirDuracionAMilisegundos } from './jwt.util';

interface TokensAutenticacionCookies {
  token_acceso: string;
  token_refresco: string;
}

function normalizarSameSite(
  sameSite: string | undefined,
): CookieOptions['sameSite'] {
  const valor = sameSite?.trim().toLowerCase();

  if (valor === 'strict' || valor === 'lax' || valor === 'none') {
    return valor;
  }

  return 'lax';
}

function esProduccion(configService: ConfigService) {
  return configService.get<string>('entorno.nodeEnv') === 'production';
}

function resolverSecure(configService: ConfigService) {
  if (esProduccion(configService)) {
    return true;
  }

  return configService.get<boolean>('entorno.cookies.secure') ?? false;
}

function resolverSameSite(configService: ConfigService) {
  if (esProduccion(configService)) {
    return 'none';
  }

  return normalizarSameSite(configService.get<string>('entorno.cookies.sameSite'));
}

function resolverDomain(domain: string | undefined, configService: ConfigService) {
  const domainNormalizado = domain?.trim();

  if (!domainNormalizado || esProduccion(configService)) {
    return undefined;
  }

  if (
    ['localhost', '127.0.0.1', 'null', 'undefined'].includes(
      domainNormalizado.toLowerCase(),
    )
  ) {
    return undefined;
  }

  return domainNormalizado;
}

export function construirOpcionesCookieSesion(
  configService: ConfigService,
  duracionMs: number,
): CookieOptions {
  return {
    httpOnly: true,
    secure: resolverSecure(configService),
    sameSite: resolverSameSite(configService),
    domain: resolverDomain(
      configService.get<string>('entorno.cookies.domain'),
      configService,
    ),
    path: '/',
    maxAge: duracionMs,
  };
}

function obtenerNombreCookie(configService: ConfigService, clave: string) {
  const nombreCookie = configService.get<string>(clave);

  if (!nombreCookie) {
    throw ApiException.solicitudInvalida(
      'La configuracion de autenticacion esta incompleta',
    );
  }

  return nombreCookie;
}

function obtenerDuracionCookie(
  configService: ConfigService,
  clave: string,
  valorDefecto: string,
) {
  return configService.get<string>(clave) ?? valorDefecto;
}

export function escribirCookieAcceso(
  respuesta: Response,
  configService: ConfigService,
  tokenAcceso: string,
) {
  const nombreCookie = obtenerNombreCookie(
    configService,
    'entorno.cookies.accessToken',
  );
  const expiresIn = obtenerDuracionCookie(
    configService,
    'entorno.jwt.accessExpiresIn',
    '30m',
  );

  respuesta.cookie(
    nombreCookie,
    tokenAcceso,
    construirOpcionesCookieSesion(
      configService,
      convertirDuracionAMilisegundos(expiresIn),
    ),
  );
}

export function escribirCookieRefresco(
  respuesta: Response,
  configService: ConfigService,
  tokenRefresco: string,
) {
  const nombreCookie = obtenerNombreCookie(
    configService,
    'entorno.cookies.refreshToken',
  );
  const expiresIn = obtenerDuracionCookie(
    configService,
    'entorno.jwt.refreshExpiresIn',
    '1d',
  );

  respuesta.cookie(
    nombreCookie,
    tokenRefresco,
    construirOpcionesCookieSesion(
      configService,
      convertirDuracionAMilisegundos(expiresIn),
    ),
  );
}

export function escribirCookiesAutenticacion(
  respuesta: Response,
  configService: ConfigService,
  tokens: TokensAutenticacionCookies,
) {
  escribirCookieAcceso(respuesta, configService, tokens.token_acceso);
  escribirCookieRefresco(respuesta, configService, tokens.token_refresco);
}

export function construirOpcionesLimpiarCookie(
  configService: ConfigService,
): CookieOptions {
  return {
    httpOnly: true,
    secure: resolverSecure(configService),
    sameSite: resolverSameSite(configService),
    domain: resolverDomain(
      configService.get<string>('entorno.cookies.domain'),
      configService,
    ),
    path: '/',
  };
}

function limpiarCookie(
  respuesta: Response,
  configService: ConfigService,
  clave: string,
) {
  const nombreCookie = configService.get<string>(clave);

  if (!nombreCookie) {
    return;
  }

  respuesta.clearCookie(
    nombreCookie,
    construirOpcionesLimpiarCookie(configService),
  );
}

export function limpiarCookiesAutenticacion(
  respuesta: Response,
  configService: ConfigService,
) {
  limpiarCookie(respuesta, configService, 'entorno.cookies.accessToken');
  limpiarCookie(respuesta, configService, 'entorno.cookies.refreshToken');
}

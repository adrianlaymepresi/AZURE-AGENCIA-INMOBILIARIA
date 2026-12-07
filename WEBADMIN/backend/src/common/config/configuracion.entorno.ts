import { registerAs } from '@nestjs/config';

function obtenerBooleano(valor: string | undefined, valorDefecto: boolean) {
  if (valor === undefined) {
    return valorDefecto;
  }

  return valor === 'true';
}

function obtenerNumero(valor: string | undefined, valorDefecto: number) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : valorDefecto;
}

export default registerAs('entorno', () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  puerto: obtenerNumero(process.env.PUERTO ?? process.env.PORT, 3001),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  frontendUrlProduccion: process.env.FRONTEND_URL_PRODUCCION ?? '',
  frontendUrls: process.env.FRONTEND_URLS ?? '',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '30m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '1d',
  },
  cookies: {
    accessToken: process.env.COOKIE_ACCESS_TOKEN ?? 'token_acceso',
    refreshToken: process.env.COOKIE_REFRESH_TOKEN ?? 'token_refresco',
    domain: process.env.COOKIE_DOMAIN ?? '',
    secure: obtenerBooleano(process.env.COOKIE_SECURE, false),
    sameSite: process.env.COOKIE_SAME_SITE ?? 'lax',
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY,
    bucketImagenes: process.env.SUPABASE_STORAGE_BUCKET_IMAGENES,
    bucketImagenesUsuarios:
      process.env.SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS,
    bucketDocumentos: process.env.SUPABASE_STORAGE_BUCKET_DOCUMENTOS,
    bucketConfiguraciones: process.env.SUPABASE_STORAGE_BUCKET_CONFIGURACIONES,
  },
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY,
    region: process.env.GOOGLE_MAPS_REGION ?? 'bo',
    language: process.env.GOOGLE_MAPS_LANGUAGE ?? 'es',
  },
  openStreetMap: {
    nominatimUrl:
      process.env.OPEN_STREET_MAP_NOMINATIM_URL ??
      'https://nominatim.openstreetmap.org',
    userAgent:
      process.env.OPEN_STREET_MAP_USER_AGENT ??
      'SistemaInmobiliarioWEBADMIN/1.0',
  },
}));

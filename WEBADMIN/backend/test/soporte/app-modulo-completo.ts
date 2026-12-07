import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

export const VARIABLES_FICTICIAS_SIN_PERSISTENCIA: Record<string, string> = {
  NODE_ENV: 'test',
  JWT_ACCESS_SECRET: 'secreto-access-ficticio-modulo-completo',
  JWT_REFRESH_SECRET: 'secreto-refresh-ficticio-modulo-completo',
  JWT_ACCESS_EXPIRES_IN: '30m',
  JWT_REFRESH_EXPIRES_IN: '1d',
  COOKIE_ACCESS_TOKEN: 'token_acceso',
  COOKIE_REFRESH_TOKEN: 'token_refresco',
  COOKIE_DOMAIN: '',
  COOKIE_SECURE: 'false',
  COOKIE_SAME_SITE: 'lax',
  FRONTEND_URL: 'http://localhost:3100',
  FRONTEND_URL_PRODUCCION: '',
  FRONTEND_URLS: '',
  SUPABASE_URL: 'http://127.0.0.1:9',
  SUPABASE_SECRET_KEY: 'clave-supabase-ficticia-sin-red',
  SUPABASE_STORAGE_BUCKET_IMAGENES: 'ficticio-imagenes',
  SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS: 'ficticio-imagenes-usuarios',
  SUPABASE_STORAGE_BUCKET_DOCUMENTOS: 'ficticio-documentos',
  SUPABASE_STORAGE_BUCKET_CONFIGURACIONES: 'ficticio-configuraciones',
  GOOGLE_MAPS_API_KEY: 'clave-maps-ficticia',
};

export async function crearAppModuloCompletoSinPersistencia(
  extras: Record<string, string> = {},
) {
  const respaldoEntorno = { ...process.env };
  const directorioOriginal = process.cwd();
  Object.assign(process.env, VARIABLES_FICTICIAS_SIN_PERSISTENCIA, extras);
  process.chdir(mkdtempSync(join(tmpdir(), 'legacy-prime-modulo-')));

  let app: INestApplication;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { AppModule } =
      require('../../src/app.module') as typeof import('../../src/app.module');
    const { configurarAplicacion } =
      require('../../src/configurar-aplicacion') as typeof import('../../src/configurar-aplicacion');
    /* eslint-enable @typescript-eslint/no-require-imports */
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = modulo.createNestApplication();
    configurarAplicacion(app);
    await app.init();
  } finally {
    process.chdir(directorioOriginal);
  }

  return {
    app,
    cerrar: async () => {
      await app.close();
      for (const clave of Object.keys(process.env)) {
        if (!(clave in respaldoEntorno)) {
          delete process.env[clave];
        }
      }
      Object.assign(process.env, respaldoEntorno);
    },
  };
}

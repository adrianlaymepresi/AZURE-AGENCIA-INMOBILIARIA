import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import request from 'supertest';
import { DatosQa } from './datos-qa';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const entornoQa = require('./entorno-qa.cjs') as {
  obtenerConexionQa: () => { supabaseUrl: string; supabaseSecretKey: string };
  construirVariablesBackendQa: (
    conexion: { supabaseUrl: string; supabaseSecretKey: string },
    extras?: Record<string, string>,
  ) => Record<string, string>;
  crearDirectorioSinEnv: () => string;
  asegurarBucketsQa: (conexion: {
    supabaseUrl: string;
    supabaseSecretKey: string;
  }) => Promise<void>;
  BUCKETS_QA: Record<string, { nombre: string; publico: boolean }>;
};

export const BUCKETS_QA = entornoQa.BUCKETS_QA;

export interface ContextoQa {
  app: INestApplication;
  http: () => ReturnType<typeof request>;
  supabase: SupabaseClient;
  datos: DatosQa;
  variables: Record<string, string>;
  cerrar: () => Promise<void>;
}

export async function crearContextoQa(
  extras: Record<string, string> = {},
): Promise<ContextoQa> {
  const conexion = entornoQa.obtenerConexionQa();
  await entornoQa.asegurarBucketsQa(conexion);
  const variables = entornoQa.construirVariablesBackendQa(conexion, extras);
  const directorioOriginal = process.cwd();
  const directorioSinEnv = entornoQa.crearDirectorioSinEnv();
  const respaldoEntorno = { ...process.env };

  Object.assign(process.env, variables);
  process.chdir(directorioSinEnv);

  let app: INestApplication;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { AppModule } =
      require('../../../src/app.module') as typeof import('../../../src/app.module');
    const { configurarAplicacion } =
      require('../../../src/configurar-aplicacion') as typeof import('../../../src/configurar-aplicacion');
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

  const supabase = createClient(
    conexion.supabaseUrl,
    conexion.supabaseSecretKey,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const datos = new DatosQa(supabase, variables);

  return {
    app,
    http: () => request(app.getHttpServer()),
    supabase,
    datos,
    variables,
    cerrar: async () => {
      try {
        await datos.limpiar();
      } finally {
        await app.close();
        for (const clave of Object.keys(process.env)) {
          if (!(clave in respaldoEntorno)) {
            delete process.env[clave];
          }
        }
        Object.assign(process.env, respaldoEntorno);
      }
    },
  };
}

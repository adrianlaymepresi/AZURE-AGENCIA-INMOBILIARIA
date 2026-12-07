'use strict';

const { execFileSync } = require('child_process');
const { randomBytes } = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const RAIZ_BACKEND = path.resolve(__dirname, '..', '..', '..');
const DIRECTORIO_SUPABASE_QA = path.join(RAIZ_BACKEND, 'test', 'soporte', 'supabase-qa');
const ARCHIVO_ENV_OPERATIVO = path.join(RAIZ_BACKEND, '.env');
const HOSTS_LOCALES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

const BUCKETS_QA = {
  imagenes: { nombre: 'qa-imagenes-propiedades', publico: true },
  imagenesUsuarios: { nombre: 'qa-imagenes-usuarios', publico: true },
  documentos: { nombre: 'qa-documentos-propiedades', publico: false },
  configuraciones: { nombre: 'qa-configuraciones', publico: false },
};

class ErrorEntornoQa extends Error {
  constructor(mensaje) {
    super(`[QA bloqueado] ${mensaje}`);
    this.name = 'ErrorEntornoQa';
  }
}

function leerVariablesOperativas() {
  if (!fs.existsSync(ARCHIVO_ENV_OPERATIVO)) {
    return {};
  }

  const variables = {};
  for (const linea of fs.readFileSync(ARCHIVO_ENV_OPERATIVO, 'utf8').split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (coincidencia) {
      variables[coincidencia[1]] = coincidencia[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return variables;
}

function obtenerHost(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    throw new ErrorEntornoQa('La URL de Supabase QA no es valida');
  }
}

function verificarDestinoQa({ supabaseUrl, supabaseSecretKey }) {
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new ErrorEntornoQa('Configuracion QA incompleta: falta URL o clave de Supabase QA');
  }

  const host = obtenerHost(supabaseUrl);
  const permiteExterno = process.env.QA_SUPABASE_PERMITIR_EXTERNO === 'true';
  const hostExternoPermitido = (process.env.QA_SUPABASE_HOST_PERMITIDO ?? '').toLowerCase();

  if (!HOSTS_LOCALES.has(host)) {
    if (!permiteExterno || !hostExternoPermitido || host !== hostExternoPermitido) {
      throw new ErrorEntornoQa(
        'Destino Supabase desconocido. Solo se admite Supabase local o un host QA declarado explicitamente',
      );
    }
  }

  const operativas = leerVariablesOperativas();
  const hostOperativo = operativas.SUPABASE_URL ? obtenerHost(operativas.SUPABASE_URL) : '';

  if (hostOperativo && host === hostOperativo) {
    throw new ErrorEntornoQa('El destino QA coincide con el proyecto Supabase operativo');
  }

  const valoresOperativos = [
    operativas.SUPABASE_SECRET_KEY,
    operativas.JWT_ACCESS_SECRET,
    operativas.JWT_REFRESH_SECRET,
    operativas.GOOGLE_MAPS_API_KEY,
  ].filter(Boolean);

  if (valoresOperativos.includes(supabaseSecretKey)) {
    throw new ErrorEntornoQa('Se detecto una credencial operativa en la configuracion QA');
  }

  return true;
}

function leerEstadoSupabaseLocal() {
  const cliSupabase = require.resolve('supabase/dist/supabase.js', { paths: [RAIZ_BACKEND] });
  let salida = '';
  for (let intento = 1; intento <= 3 && !salida; intento += 1) {
    try {
      salida = execFileSync(
        process.execPath,
        [cliSupabase, 'status', '-o', 'json', '--workdir', DIRECTORIO_SUPABASE_QA],
        { cwd: RAIZ_BACKEND, stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 },
      ).toString();
    } catch {
      salida = '';
    }
  }
  if (!salida.includes('{')) {
    throw new ErrorEntornoQa(
      'Supabase QA local no esta iniciado. Ejecuta: npm run qa:supabase:iniciar',
    );
  }

  const inicioJson = salida.indexOf('{');
  const estado = JSON.parse(salida.slice(inicioJson));
  return {
    supabaseUrl: estado.API_URL,
    supabaseSecretKey: estado.SERVICE_ROLE_KEY ?? estado.SECRET_KEY,
  };
}

function obtenerConexionQa() {
  const conexion =
    process.env.QA_SUPABASE_URL && process.env.QA_SUPABASE_SECRET_KEY
      ? {
          supabaseUrl: process.env.QA_SUPABASE_URL,
          supabaseSecretKey: process.env.QA_SUPABASE_SECRET_KEY,
        }
      : leerEstadoSupabaseLocal();

  verificarDestinoQa(conexion);
  process.env.QA_SUPABASE_URL = conexion.supabaseUrl;
  process.env.QA_SUPABASE_SECRET_KEY = conexion.supabaseSecretKey;
  return conexion;
}

function generarSecretoEfimero() {
  return `qa-${randomBytes(24).toString('hex')}`;
}

function construirVariablesBackendQa(conexion, extras = {}) {
  return {
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: process.env.QA_JWT_ACCESS_SECRET ?? generarSecretoEfimero(),
    JWT_REFRESH_SECRET: process.env.QA_JWT_REFRESH_SECRET ?? generarSecretoEfimero(),
    JWT_ACCESS_EXPIRES_IN: '30m',
    JWT_REFRESH_EXPIRES_IN: '1d',
    COOKIE_ACCESS_TOKEN: 'token_acceso',
    COOKIE_REFRESH_TOKEN: 'token_refresco',
    COOKIE_DOMAIN: '',
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
    FRONTEND_URL: 'http://localhost:3100',
    FRONTEND_URL_PRODUCCION: '',
    FRONTEND_URLS: 'http://127.0.0.1:3100,http://localhost:3102,http://127.0.0.1:3102',
    SUPABASE_URL: conexion.supabaseUrl,
    SUPABASE_SECRET_KEY: conexion.supabaseSecretKey,
    SUPABASE_STORAGE_BUCKET_IMAGENES: BUCKETS_QA.imagenes.nombre,
    SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS: BUCKETS_QA.imagenesUsuarios.nombre,
    SUPABASE_STORAGE_BUCKET_DOCUMENTOS: BUCKETS_QA.documentos.nombre,
    SUPABASE_STORAGE_BUCKET_CONFIGURACIONES: BUCKETS_QA.configuraciones.nombre,
    GOOGLE_MAPS_API_KEY: 'clave-maps-ficticia-qa',
    GOOGLE_MAPS_REGION: 'bo',
    GOOGLE_MAPS_LANGUAGE: 'es',
    OPEN_STREET_MAP_NOMINATIM_URL: 'http://127.0.0.1:9/nominatim-deshabilitado-en-qa',
    OPEN_STREET_MAP_USER_AGENT: 'LegacyPrimeQA/1.0',
    ...extras,
  };
}

function crearDirectorioSinEnv() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-prime-qa-'));
}

async function solicitarStorage(conexion, metodo, ruta, cuerpo) {
  const respuesta = await fetch(`${conexion.supabaseUrl}/storage/v1${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${conexion.supabaseSecretKey}`,
      apikey: conexion.supabaseSecretKey,
      'Content-Type': 'application/json',
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { estado: respuesta.status, cuerpo: await respuesta.json().catch(() => null) };
}

async function asegurarBucketsQa(conexion) {
  verificarDestinoQa(conexion);
  for (const bucket of Object.values(BUCKETS_QA)) {
    const existente = await solicitarStorage(conexion, 'GET', `/bucket/${bucket.nombre}`);
    if (existente.estado === 200) {
      continue;
    }
    const creado = await solicitarStorage(conexion, 'POST', '/bucket', {
      id: bucket.nombre,
      name: bucket.nombre,
      public: bucket.publico,
    });
    if (creado.estado >= 300) {
      throw new ErrorEntornoQa(`No se pudo crear el bucket QA ${bucket.nombre}`);
    }
  }
}

module.exports = {
  BUCKETS_QA,
  DIRECTORIO_SUPABASE_QA,
  ErrorEntornoQa,
  RAIZ_BACKEND,
  asegurarBucketsQa,
  construirVariablesBackendQa,
  crearDirectorioSinEnv,
  obtenerConexionQa,
  verificarDestinoQa,
};

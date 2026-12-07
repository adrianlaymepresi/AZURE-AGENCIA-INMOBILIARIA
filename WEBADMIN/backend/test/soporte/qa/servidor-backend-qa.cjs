'use strict';

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  RAIZ_BACKEND,
  asegurarBucketsQa,
  construirVariablesBackendQa,
  crearDirectorioSinEnv,
  obtenerConexionQa,
} = require('./entorno-qa.cjs');

const PUERTO_BACKEND_QA = process.env.QA_PUERTO_BACKEND ?? '3101';
const ARCHIVO_PRINCIPAL = path.join(RAIZ_BACKEND, 'dist', 'src', 'main.js');

function compilarBackend() {
  const cliNest = require.resolve('@nestjs/cli/bin/nest.js', { paths: [RAIZ_BACKEND] });
  const resultado = spawnSync(process.execPath, [cliNest, 'build'], { cwd: RAIZ_BACKEND, stdio: 'inherit' });
  if (resultado.status !== 0) {
    throw new Error('No se pudo compilar el backend para la ejecucion E2E');
  }
}

async function iniciarBackendQa() {
  const conexion = obtenerConexionQa();
  await asegurarBucketsQa(conexion);

  if (process.env.QA_OMITIR_COMPILACION !== 'true' || !fs.existsSync(ARCHIVO_PRINCIPAL)) {
    compilarBackend();
  }

  const variables = construirVariablesBackendQa(conexion, {
    PUERTO: PUERTO_BACKEND_QA,
    FRONTEND_URL: 'http://localhost:3100',
    FRONTEND_URLS: 'http://127.0.0.1:3100,http://localhost:3102,http://127.0.0.1:3102',
  });
  const entornoProceso = { ...process.env, ...variables };
  delete entornoProceso.QA_JWT_ACCESS_SECRET;
  delete entornoProceso.QA_JWT_REFRESH_SECRET;

  const proceso = spawn(process.execPath, [ARCHIVO_PRINCIPAL], {
    cwd: crearDirectorioSinEnv(),
    env: entornoProceso,
    stdio: 'inherit',
  });

  const detener = () => {
    if (!proceso.killed) {
      proceso.kill('SIGTERM');
    }
  };
  process.on('SIGINT', detener);
  process.on('SIGTERM', detener);
  process.on('exit', detener);
  proceso.on('exit', (codigo) => process.exit(codigo ?? 0));
}

iniciarBackendQa().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raizProyecto = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const cliNext = createRequire(join(raizProyecto, 'package.json')).resolve('next/dist/bin/next');
const puerto = process.env.E2E_PUERTO_WEBPUBLICA ?? '3102';
const directorioBuild = '.next-e2e';

const entornoE2E = {
  ...process.env,
  NEXT_DIST_DIR: directorioBuild,
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_API_URL: process.env.E2E_API_URL ?? 'http://localhost:3103/api',
  NEXT_PUBLIC_APP_NOMBRE: 'LEGACY PRIME QA',
  NEXT_PUBLIC_ZONA_HORARIA: 'America/La_Paz',
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: '',
  NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: '',
  NEXT_PUBLIC_GOOGLE_MAPS_REGION: 'bo',
  NEXT_PUBLIC_GOOGLE_MAPS_LANGUAGE: 'es',
  NEXT_PUBLIC_OPEN_STREET_MAP_TILE_URL: 'http://127.0.0.1:9/tiles/{z}/{x}/{y}.png',
};

const debeCompilar =
  process.env.E2E_OMITIR_BUILD !== 'true' || !existsSync(join(raizProyecto, directorioBuild, 'BUILD_ID'));

if (debeCompilar) {
  const compilacion = spawnSync(process.execPath, [cliNext, 'build'], { cwd: raizProyecto, env: entornoE2E, stdio: 'inherit' });
  if (compilacion.status !== 0) {
    console.error('No se pudo compilar WEBPUBLICA para la ejecucion E2E');
    process.exit(1);
  }
}

const servidor = spawn(process.execPath, [cliNext, 'start', '--port', puerto], {
  cwd: raizProyecto,
  env: entornoE2E,
  stdio: 'inherit',
});

const detener = () => servidor.kill('SIGTERM');
process.on('SIGINT', detener);
process.on('SIGTERM', detener);
servidor.on('exit', (codigo) => process.exit(codigo ?? 0));

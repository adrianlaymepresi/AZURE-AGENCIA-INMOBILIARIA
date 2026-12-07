'use strict';
// Ejecuta exclusivamente las dos invariantes existentes como evidencia complementaria.
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const qa = require('./qa.cjs');
const backend = path.resolve(qa.raiz, '../WEBADMIN/backend');
const liberar = qa.adquirirBloqueo();
try {
  qa.conexion();
  const jest = path.join(backend, 'node_modules/jest/bin/jest.js');
  const argumentos = [
    jest, '--config', 'test/jest-invariantes.json', '--runInBand',
    '--cacheDirectory', path.join(qa.raiz, '.cache/jest'),
    '--json', '--outputFile', path.join(qa.raiz, 'reportes/invariantes-qa.json'),
  ];
  const resultado = spawnSync(process.execPath, argumentos, { cwd: backend, env: process.env, stdio: 'inherit' });
  if (resultado.error) throw resultado.error;
  process.exitCode = resultado.status ?? 1;
} finally {
  liberar();
}

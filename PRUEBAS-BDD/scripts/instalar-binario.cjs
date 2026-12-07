'use strict';
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const raiz = path.resolve(__dirname, '..');
const env = { ...process.env, CYPRESS_CACHE_FOLDER: path.join(raiz, '.cache/Cypress') };
delete env.ELECTRON_RUN_AS_NODE;
const cypress = path.join(raiz, 'node_modules/cypress/bin/cypress');
for (const comando of ['install', 'verify']) {
  const resultado = spawnSync(process.execPath, [cypress, comando], { cwd: raiz, stdio: 'inherit', env });
  if (resultado.error) throw resultado.error;
  if (resultado.status !== 0) process.exit(resultado.status ?? 1);
}

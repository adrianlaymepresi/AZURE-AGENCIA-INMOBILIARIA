'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const qa = require('./qa.cjs');
const servicios = require('./servicios.cjs');
process.chdir(qa.raiz);
process.env.CYPRESS_CACHE_FOLDER = path.join(qa.raiz, '.cache/Cypress');
delete process.env.ELECTRON_RUN_AS_NODE;
const modo = process.argv[2] || 'todo';
const inicio = Date.now();
let cerrando = false;
let bloqueo;
async function cerrar() {
  if (cerrando || bloqueo === undefined) return;
  cerrando = true;
  try { await servicios.detener(); await qa.limpiar(); }
  finally {
    if (bloqueo !== undefined) {
      fs.rmSync(path.join(qa.privado, 'control.json'), { force: true });
      bloqueo();
    }
  }
}
async function principal() {
  if (!['abrir', 'admin', 'publica', 'todo', 'hallazgos'].includes(modo)) throw new Error('Modo BDD desconocido');
  const hallazgos = modo === 'hallazgos';
  process.env.BDD_HALLAZGOS = hallazgos ? '1' : '0';
  bloqueo = qa.adquirirBloqueo();
  process.env.BDD_CONTROL = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(path.join(qa.privado, 'control.json'), JSON.stringify({ token: process.env.BDD_CONTROL, pid: process.pid }));
  qa.conexion();
  await qa.limpiar();
  await qa.preparar();
  await servicios.iniciar();
  const perfilCypress = path.join(qa.raiz, '.cache', 'perfil');
  fs.mkdirSync(perfilCypress, { recursive: true });
  if (process.platform === 'win32') process.env.APPDATA = perfilCypress;
  else if (process.platform === 'linux') process.env.XDG_CONFIG_HOME = perfilCypress;
  const cypress = require('cypress');
  const navegador = process.env.BDD_NAVEGADOR;
  if (modo === 'abrir') return cypress.open({ project: qa.raiz, ...(navegador && { browser: navegador, e2e: true }) });
  const seleccion = process.argv[3];
  const prefijos = seleccion?.split(',').map(p => p.trim().padStart(2, '0'));
  const archivosHallazgos = hallazgos && new Set(require('../cypress/fixtures/indice.json')
    .filter(caso => caso.hallazgoConocido).map(caso => caso.archivo));
  const archivos = fs.readdirSync('cypress/e2e/features').filter(f => f.endsWith('.feature'))
    .filter(f => hallazgos ? archivosHallazgos.has(f) : modo === 'todo' || (modo === 'admin' ? Number(f.slice(0,2)) <= 20 : Number(f.slice(0,2)) >= 21))
    .filter(f => !prefijos || prefijos.some(prefijo => f.startsWith(`${prefijo}_`))).map(f => `cypress/e2e/features/${f}`);
  if (!archivos.length) throw new Error('No hay features para esa selección');
  const resultado = await cypress.run({ project: qa.raiz, spec: archivos.join(','), browser: navegador || 'electron' });
  const informe = {
    inicio: new Date(inicio).toISOString(), modo, seleccion, estado: resultado.status ?? 'finished',
    navegador: resultado.browserName, versionNavegador: resultado.browserVersion, versionCypress: resultado.cypressVersion,
    total: resultado.totalTests || 0, aprobados: resultado.totalPassed || 0, fallidos: resultado.totalFailed || 0,
    pendientes: resultado.totalPending || 0, omitidos: resultado.totalSkipped || 0,
    duracionCypressMs: resultado.totalDuration || 0, tiempoTotalMs: Date.now()-inicio,
    features: resultado.runs?.map(({ spec, tests, stats }) => ({
      archivo: spec.name, duracionMs: stats?.duration,
      casos: tests?.map(({ title, state }) => ({ titulo: title.at(-1), estado: state })),
    })),
  };
  fs.writeFileSync(hallazgos ? 'reportes/hallazgos/resumen.json' : 'reportes/resumen.json', JSON.stringify(informe, null, 2));
  if (resultado.status === 'failed' || resultado.totalFailed || resultado.totalSkipped || resultado.totalPending) process.exitCode = 1;
}
for (const señal of ['SIGINT', 'SIGTERM']) process.once(señal, () => cerrar().finally(() => { process.exitCode = 130; }));
principal().catch(error => {
  console.error(error.message);
  fs.writeFileSync(path.join(qa.raiz, 'reportes/bloqueo.json'), JSON.stringify({ fecha: new Date().toISOString(), error: error.message, duracionMs: Date.now()-inicio, ejecutados: 0 }, null, 2));
  process.exitCode = 1;
}).finally(() => cerrar().catch(error => { console.error(error.message); process.exitCode = 1; }));

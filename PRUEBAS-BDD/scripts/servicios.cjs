'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const qa = require('./qa.cjs');
const entorno = require('../../WEBADMIN/backend/test/soporte/qa/entorno-qa.cjs');
const procesos = [];
const dosificador = require('./dosificador.cjs');
let carpetaEjecucion;
async function libre(puerto) {
  await new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', () => reject(new Error(`Puerto QA ${puerto} ocupado; no se reutiliza un proceso de origen desconocido`)));
    s.listen(puerto, () => s.close(resolve));
  });
}
function ejecutar(args, cwd, env, nombre) {
  const log = fs.openSync(path.join(qa.raiz, 'reportes', `${nombre}.log`), 'a');
  const p = spawn(process.execPath, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let pendientes = 2;
  for (const flujo of [p.stdout, p.stderr]) {
    let resto = '';
    const escribir = linea => fs.writeSync(log, linea.replace(/([?&](?:contrasenia|password|token|usuario)[^=\s]*=)[^&\s]*/gi, '$1[OCULTO]'));
    flujo.on('data', fragmento => {
      resto += fragmento.toString();
      const lineas = resto.split('\n'); resto = lineas.pop();
      for (const linea of lineas) escribir(linea + '\n');
    });
    flujo.on('end', () => { if (resto) escribir(resto); if (--pendientes === 0) fs.closeSync(log); });
  }
  procesos.push(p);
  return p;
}
function copiar(origen, nombre) {
  const destino = path.join(carpetaEjecucion, nombre);
  fs.mkdirSync(destino, { recursive: true });
  for (const entrada of fs.readdirSync(origen, { withFileTypes: true })) {
    if ((entrada.isDirectory() && ['src', 'public'].includes(entrada.name)) || (entrada.isFile() && /^(package(-lock)?\.json|tsconfig.*\.json|nest-cli\.json|next\.config\..+|next-env\.d\.ts|postcss\.config\..+)$/.test(entrada.name))) {
      fs.cpSync(path.join(origen, entrada.name), path.join(destino, entrada.name), { recursive: true });
    }
  }
  if (!fs.existsSync(path.join(destino, 'node_modules'))) fs.symlinkSync(path.join(origen, 'node_modules'), path.join(destino, 'node_modules'), 'junction');
  return destino;
}
async function esperar(url, proceso) {
  const inicio = Date.now();
  while (Date.now() - inicio < 180000) {
    if (proceso.exitCode !== null) throw new Error(`Servicio QA terminó (${proceso.exitCode}); consultar reportes/*.log`);
    try { const r = await fetch(url, { signal: AbortSignal.timeout(3000) }); if (r.status < 500) return; } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`Tiempo agotado esperando ${url}`);
}
async function iniciar() {
  const conexion = qa.conexion();
  for (const puerto of [3100, 3101, 3102, 3111]) await libre(puerto);
  const runtime = path.join(fs.realpathSync(qa.raiz), '.runtime');
  fs.mkdirSync(runtime, { recursive: true });
  if (fs.realpathSync(runtime) !== runtime) throw new Error('La carpeta .runtime debe estar dentro de PRUEBAS-BDD');
  carpetaEjecucion = fs.mkdtempSync(path.join(runtime, 'servicios-'));
  const raizRepo = path.resolve(qa.raiz, '..');
  const backend = copiar(path.join(raizRepo, 'WEBADMIN/backend'), 'backend');
  const env = { ...process.env, ...entorno.construirVariablesBackendQa(conexion), PUERTO: '3111' };
  // No se copian .env. El proceso es propio y recibe exclusivamente la conexión verificada.
  const nest = require.resolve('@nestjs/cli/bin/nest.js', { paths: [backend] });
  const compilacion = ejecutar([nest, 'build'], backend, env, 'compilacion-backend');
  await new Promise((resolve, reject) => { compilacion.once('error', reject); compilacion.once('exit', c => c === 0 ? resolve() : reject(new Error('Falló compilación backend QA'))); });
  const principal = fs.existsSync(path.join(backend, 'dist/src/main.js')) ? 'dist/src/main.js' : 'dist/main.js';
  const api = ejecutar([path.join(backend, principal)], backend, env, 'backend');
  await esperar('http://localhost:3111/api', api);
  await dosificador.iniciar(process.env.BDD_CONTROL);
  for (const [nombre, carpeta, puerto] of [['admin', 'WEBADMIN', '3100'], ['publica', 'WEBPUBLICA', '3102']]) {
    const destino = copiar(path.join(raizRepo, carpeta, 'frontend'), nombre);
    const next = require.resolve('next/dist/bin/next', { paths: [destino] });
    const variables = { ...process.env, NEXT_PUBLIC_API_URL: 'http://localhost:3101/api', NEXT_DIST_DIR: '.next-bdd', NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_ZONA_HORARIA: 'America/La_Paz', NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: '', NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: '', NEXT_PUBLIC_OPEN_STREET_MAP_TILE_URL: 'http://127.0.0.1:9/tiles/{z}/{x}/{y}.png' };
    let modo = ['dev', '--webpack'];
    if (nombre === 'publica') {
      // El modo dev de React/Next mide segmentos SSR y falla en Cypress al renderizar el 404.
      const build = ejecutar([next, 'build', '--webpack'], destino, variables, 'compilacion-publica');
      await new Promise((resolve, reject) => { build.once('error', reject); build.once('exit', c => c === 0 ? resolve() : reject(new Error('Falló compilación WEBPUBLICA QA'))); });
      modo = ['start'];
    }
    const web = ejecutar([next, ...modo, '--port', puerto], destino, variables, nombre);
    await esperar(`http://localhost:${puerto}`, web);
  }
}
async function detener() {
  try { await dosificador.detener(); }
  finally {
    for (const p of [...procesos].reverse()) if (p.exitCode === null && p.pid) {
      if (process.platform === 'win32') require('node:child_process').spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
      else p.kill();
    }
    const runtime = path.join(fs.realpathSync(qa.raiz), '.runtime');
    if (carpetaEjecucion && path.dirname(fs.realpathSync(carpetaEjecucion)) === runtime && path.basename(carpetaEjecucion).startsWith('servicios-')) {
      fs.rmSync(carpetaEjecucion, { force: true, recursive: true, maxRetries: 3 });
    }
  }
}
module.exports = { iniciar, detener };

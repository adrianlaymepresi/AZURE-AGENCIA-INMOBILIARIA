'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
let servidor;
let pausado = false;
let generacion = 0;
let falloTransporte;
const enCurso = new Set();
const ventanas = new Map();
const limite = 100;
const periodoMs = 61000;
function depurar(solicitudes) {
  while (solicitudes.length && solicitudes[0] <= Date.now()-periodoMs) solicitudes.shift();
}
const vigente = turno => !pausado && turno === generacion;
async function turno(entrada, salida, intento) {
  // NestJS aplica la ventana por manejador e IP. Se agrupan también IDs de rutas dinámicas.
  const ruta = entrada.url.split('?')[0].replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, ':id');
  const recurso = ruta.replace(/^\/api\/publico\/(propiedades|asesores)\/(?!mapa$)[^/]+$/, '/api/publico/$1/:identificador');
  const clave = `${entrada.method} ${recurso}`;
  if (!ventanas.has(clave)) ventanas.set(clave, []);
  const solicitudes = ventanas.get(clave);
  while (vigente(intento) && !entrada.aborted && !salida.destroyed) {
    depurar(solicitudes);
    if (solicitudes.length < limite) { solicitudes.push(Date.now()); return true; }
    await new Promise(r => setTimeout(r, Math.max(1, solicitudes[0]+periodoMs-Date.now())));
  }
  return false;
}
async function pausar() {
  pausado = true;
  generacion++;
  await Promise.all(enCurso);
  if (falloTransporte) throw falloTransporte;
}
async function iniciar(token) {
  servidor = http.createServer(async (entrada, salida) => {
    if (['/__bdd__/pausar', '/__bdd__/reanudar'].includes(entrada.url)) {
      if (entrada.method !== 'POST' || entrada.headers['x-bdd-control'] !== token) { salida.writeHead(403).end(); return; }
      try {
        if (entrada.url.endsWith('/pausar')) await pausar();
        else if (!falloTransporte) pausado = false;
        else throw falloTransporte;
        salida.writeHead(204).end();
      } catch (error) { salida.writeHead(500).end(error.message); }
      return;
    }
    if (entrada.url === '/__bdd__/presupuesto') {
      if (entrada.headers['x-bdd-control'] !== token) { salida.writeHead(403).end(); return; }
      let restantes = limite;
      let espera = 0;
      for (const [clave, solicitudes] of ventanas) {
        depurar(solicitudes);
        if (solicitudes.length === 0) { ventanas.delete(clave); continue; }
        restantes = Math.min(restantes, limite-solicitudes.length);
        if (solicitudes.length > limite-40) espera = Math.max(espera, solicitudes[0]+periodoMs-Date.now());
      }
      salida.setHeader('Content-Type', 'application/json');
      salida.end(JSON.stringify({ restantes, espera }));
      return;
    }
    const intento = generacion;
    if (!await turno(entrada, salida, intento) || !vigente(intento)) {
      if (!salida.destroyed) salida.writeHead(503).end('Transición entre escenarios QA');
      return;
    }
    const inicio = Date.now();
    let completar;
    const solicitud = new Promise(resolve => { completar = resolve; });
    enCurso.add(solicitud);
    const terminar = error => {
      if (error) falloTransporte ??= error;
      enCurso.delete(solicitud);
      completar();
    };
    const destino = http.request({ hostname: 'localhost', port: 3111, path: entrada.url, method: entrada.method, headers: { ...entrada.headers, host: 'localhost:3111' } }, respuesta => {
      if (!['GET', 'OPTIONS'].includes(entrada.method) || respuesta.statusCode >= 400) {
        fs.appendFileSync(path.resolve(__dirname, '../reportes/api-qa.ndjson'), JSON.stringify({ fecha: new Date().toISOString(), metodo: entrada.method, ruta: entrada.url.split('?')[0], estado: respuesta.statusCode, duracionMs: Date.now()-inicio }) + '\n');
      }
      respuesta.once('end', () => terminar());
      respuesta.once('error', error => terminar(error));
      // Next puede cancelar la conexión del navegador mientras la API aún termina de escribir.
      // Se sigue leyendo la respuesta hasta que el backend haya terminado.
      if (!salida.destroyed) {
        salida.once('close', () => respuesta.resume());
        salida.writeHead(respuesta.statusCode, respuesta.headers);
        respuesta.pipe(salida);
      } else respuesta.resume();
    });
    destino.on('error', error => {
      terminar(error);
      if (!salida.destroyed) { if (!salida.headersSent) salida.writeHead(502); salida.end('API QA no disponible'); }
    });
    destino.setTimeout(45000, () => destino.destroy(new Error('Tiempo agotado en la API QA')));
    entrada.pipe(destino);
  });
  await new Promise((resolve,reject) => { servidor.once('error', reject); servidor.listen(3101, resolve); });
}
async function detener() {
  if (!servidor?.listening) return;
  try { await pausar(); }
  finally { servidor.closeAllConnections(); await new Promise(r => servidor.close(r)); }
}
module.exports = { iniciar, detener };

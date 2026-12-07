import { createServer, request as solicitarHttp } from 'node:http';

const PUERTO = Number(process.env.E2E_PUERTO_PROXY ?? 3103);
const DESTINO = new URL(process.env.E2E_API_DESTINO ?? 'http://localhost:3101');
const MODOS_VALIDOS = new Set(['normal', '503', 'red', 'json-invalido', 'lento']);

let modo = 'normal';

function reenviar(solicitud, respuesta) {
  const salida = solicitarHttp(
    {
      hostname: DESTINO.hostname,
      port: DESTINO.port,
      path: solicitud.url,
      method: solicitud.method,
      headers: { ...solicitud.headers, host: DESTINO.host },
    },
    (respuestaDestino) => {
      respuesta.writeHead(respuestaDestino.statusCode ?? 502, respuestaDestino.headers);
      respuestaDestino.pipe(respuesta);
    },
  );
  salida.on('error', () => {
    respuesta.writeHead(502, { 'Content-Type': 'application/json' });
    respuesta.end(JSON.stringify({ exito: false, mensaje: 'Backend QA no disponible' }));
  });
  solicitud.pipe(salida);
}

const servidor = createServer((solicitud, respuesta) => {
  const url = new URL(solicitud.url ?? '/', 'http://localhost');

  if (url.pathname === '/__control/salud') {
    respuesta.end('ok');
    return;
  }

  if (url.pathname === '/__control/modo') {
    const nuevoModo = url.searchParams.get('valor') ?? 'normal';
    if (!MODOS_VALIDOS.has(nuevoModo)) {
      respuesta.writeHead(400);
      respuesta.end('modo invalido');
      return;
    }
    modo = nuevoModo;
    respuesta.end(modo);
    return;
  }

  if (!url.pathname.startsWith('/api/publico')) {
    reenviar(solicitud, respuesta);
    return;
  }

  if (modo === 'red') {
    solicitud.socket.destroy();
    return;
  }
  if (modo === 'lento') {
    return;
  }
  if (modo === '503') {
    respuesta.writeHead(503, { 'Content-Type': 'application/json' });
    respuesta.end(JSON.stringify({ exito: false, mensaje: 'DETALLE_INTERNO_NO_PUBLICAR' }));
    return;
  }
  if (modo === 'json-invalido') {
    respuesta.writeHead(200, { 'Content-Type': 'text/html' });
    respuesta.end('<html>Error del proveedor</html>');
    return;
  }
  reenviar(solicitud, respuesta);
});

servidor.listen(PUERTO, () => {
  process.stdout.write(`Proxy de API controlada escuchando en ${PUERTO}\n`);
});

const detener = () => servidor.close(() => process.exit(0));
process.on('SIGINT', detener);
process.on('SIGTERM', detener);

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// Solo datos ficticios y API local. No usa Supabase ni modifica registros reales.
const frontend = resolve(process.env.PUBLICO_TEST_FRONTEND ?? fileURLToPath(new URL('../', import.meta.url)));
const conVistaPrevia = existsSync(join(frontend, 'src/components/inicio/VistaPreviaCatalogo.tsx'));
const tipoCambio = { valor: 7, updated_at: '2026-01-01T00:00:00Z' };
const propiedades = Array.from({ length: 4 }, (_, indice) => ({
  codigo_publico_propiedad: `QA-00${indice + 1}`,
  titulo_propiedad: `Inmueble ficticio ${indice + 1}`,
  precio_publicado_propiedad: 1000,
  tipo_operacion_propiedad: 'venta',
  departamento_direccion: null,
  ciudad_direccion: null,
  zona_direccion: null,
  superficie_propiedad: 100,
  num_dormitorios: 2,
  num_banos: 1,
  url_portada: null,
  descripcion_portada: null,
  asesor_responsable: null,
}));
const miembro = {
  nombre_usuario: 'qa-asesor', nombre_completo: 'Asesor ficticio QA', rol: 'ASESOR',
  sexo_empleado: '0', url_foto_usuario: null, correo_electronico: '', telefono: null,
  ciudad_referencia: null, total_propiedades_publicas: 4,
};
let modo = 'normal';
const consultas = [];

const api = createServer((solicitud, respuesta) => {
  const url = new URL(solicitud.url, 'http://localhost');
  consultas.push(`${url.pathname}${url.search}`);
  if (modo === 'red') return solicitud.socket.destroy();
  if (modo === 'lento') return;
  if (modo === 'json-invalido') return respuesta.end('<html>Error del proveedor</html>');
  respuesta.setHeader('Content-Type', 'application/json');
  function responder(datos, status = 200) {
    respuesta.statusCode = status;
    respuesta.end(JSON.stringify({ exito: status === 200, mensaje: 'DETALLE_INTERNO_NO_PUBLICAR', datos }));
  }
  if (modo === '503') return responder(null, 503);
  if (modo === 'sin-datos') return responder(null);
  if (modo === 'incompleto') return responder({});
  if (url.pathname === '/publico/inicio') {
    if (modo === 'inicio503') return responder(null, 503);
    if (modo === 'inicio404') return responder(null, 404);
    return responder({ gerencia: [], asesores: modo === 'vacio' ? [] : [miembro], tipo_cambio: tipoCambio });
  }
  if (url.pathname === '/publico/propiedades') {
    if (modo === 'catalogo503') return responder(null, 503);
    const limite = Number(url.searchParams.get('limite') ?? 12);
    const registros = modo === 'vacio' ? [] : propiedades.slice(0, limite);
    return responder({ registros, tipo_cambio: tipoCambio, paginacion: {
      pagina: 1, limite, total: modo === 'vacio' ? 0 : propiedades.length,
      totalPaginas: 1, tieneAnterior: false, tieneSiguiente: false,
    } });
  }
  if (url.pathname === '/publico/propiedades/mapa') {
    return responder({ propiedades: [], tipo_cambio: tipoCambio });
  }
  if (url.pathname === '/publico/propiedades/qa-001') {
    return responder({ tipo_cambio: tipoCambio, propiedad: {
      ...propiedades[0], descripcion_propiedad: 'Descripción de prueba', estado_propiedad: 'disponible',
      fecha_publicacion_propiedad: null, direccion: null, detallepropiedad: null, galeria: [],
    } });
  }
  if (url.pathname === '/publico/asesores/qa-asesor') {
    return responder({ ...miembro, propiedades: modo === 'vacio' ? [] : propiedades });
  }
  return responder(null, 404);
});

async function escuchar(servidor) {
  await new Promise((resolver, rechazar) => {
    servidor.once('error', rechazar);
    servidor.listen(0, '127.0.0.1', resolver);
  });
  return servidor.address().port;
}

async function cerrar(servidor) {
  servidor.closeAllConnections();
  await new Promise((resolver) => servidor.close(resolver));
}

test('continuidad pública con API controlada', { timeout: 240000 }, async (t) => {
  const puertoApi = await escuchar(api);
  const reserva = createServer();
  const puertoWeb = await escuchar(reserva);
  await cerrar(reserva);
  let salidaNext = '';
  const next = spawn(process.execPath, [join(frontend, 'node_modules/next/dist/bin/next'),
    'dev', '--webpack', '--hostname', '127.0.0.1', '--port', String(puertoWeb)], {
    cwd: frontend, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1',
      NEXT_PUBLIC_API_URL: `http://127.0.0.1:${puertoApi}`, NEXT_PUBLIC_APP_NOMBRE: 'QA PUBLICO' },
  });
  next.stdout.on('data', (datos) => { salidaNext = (salidaNext + datos).slice(-12000); });
  next.stderr.on('data', (datos) => { salidaNext = (salidaNext + datos).slice(-12000); });
  const urlWeb = `http://127.0.0.1:${puertoWeb}`;

  async function abrir(ruta, status = 200) {
    const respuesta = await fetch(`${urlWeb}${ruta}`, { signal: AbortSignal.timeout(45000) });
    const html = await respuesta.text();
    assert.equal(respuesta.status, status,
      `${ruta}: status HTTP. Consultas: ${JSON.stringify(consultas)}. Next: ${salidaNext.slice(-2500)}`);
    // En desarrollo, notFound puede enviar su UI en el payload RSC para hidratarla.
    // Ese fallback 404 de Next no es un fallo de la API ni debe convertirse en 200.
    if (status === 404) {
      assert.ok(html.includes('Contenido no disponible'), 'Debe conservar la página not-found existente');
      return html;
    }
    assert.match(html, /<header\b/);
    assert.match(html, /<footer\b/);
    assert.doesNotMatch(html, /id="__next_error__"/);
    assert.doesNotMatch(html, /DETALLE_INTERNO_NO_PUBLICAR/);
    return html;
  }

  try {
    const pruebaApi = await fetch(`http://127.0.0.1:${puertoApi}/publico/inicio`);
    assert.equal((await pruebaApi.json()).datos.asesores[0].nombre_completo, miembro.nombre_completo);
    consultas.length = 0;
    let listo = false;
    for (let intento = 0; intento < 90; intento++) {
      if (next.exitCode !== null) throw new Error(`Next terminó antes de iniciar: ${salidaNext}`);
      try {
        const respuesta = await fetch(`${urlWeb}/icon.svg`, { signal: AbortSignal.timeout(1000) });
        if (respuesta.ok) { listo = true; break; }
      } catch { /* Esperar únicamente al servidor que acaba de iniciarse. */ }
      await esperar(500);
    }
    assert.ok(listo, `El servidor Next no inició: ${salidaNext}`);

    const controlInicial = await abrir('/');
    assert.ok(controlInicial.includes(miembro.nombre_completo),
      `Next no obtuvo los datos de control. Consultas API: ${JSON.stringify(consultas)}. Log Next: ${salidaNext.slice(-2500)}`);

    await t.test('rutas sanas conservan datos y el inicio conserva su contenido estático', async () => {
      modo = 'normal';
      const inicio = await abrir('/');
      assert.match(inicio, /Encuentra un lugar/);
      assert.match(inicio, /Del catálogo a tu asesor/);
      assert.match(inicio, /Asesor ficticio QA/);
      assert.match(await abrir('/propiedades'), /Inmueble ficticio 1/);
      assert.match(await abrir('/propiedades/qa-001'), /Descripción de prueba/);
      assert.match(await abrir('/asesores/qa-asesor'), /propiedad-card__precio-secundario/);
      assert.match(await abrir('/propiedades/mapa'), /Sin puntos en el mapa/);
    });

    for (const fallo of ['503', 'red', 'json-invalido', 'sin-datos', 'incompleto']) {
      await t.test(`${fallo}: las cinco páginas siguen navegables`, async () => {
        modo = fallo;
        for (const ruta of ['/', '/propiedades', '/propiedades/mapa', '/propiedades/qa-001', '/asesores/qa-asesor']) {
          const html = await abrir(ruta);
          assert.match(html, /temporalmente no disponible/);
          assert.match(html, />Reintentar<\/a>/);
          assert.doesNotMatch(html, /<h3>Sin resultados<\/h3>/);
        }
      });
    }

    await t.test('sin resultados es diferente de servicio no disponible', async () => {
      modo = 'vacio';
      assert.match(await abrir('/propiedades'), /<h3>Sin resultados<\/h3>/);
      assert.match(await abrir('/propiedades/mapa'), /Sin puntos en el mapa/);
      assert.doesNotMatch(await abrir('/'), /temporalmente no disponible/);
    });

    await t.test('404 real de ficha y asesor mantiene not-found', async () => {
      modo = 'normal';
      assert.match(await abrir('/propiedades/no-existe', 404), /Contenido no disponible/);
      assert.match(await abrir('/asesores/no-existe', 404), /Contenido no disponible/);
      modo = 'inicio503';
      assert.match(await abrir('/asesores/no-existe', 404), /Contenido no disponible/);
    });

    await t.test('el asesor conserva propiedades USD cuando falla solo el tipo de cambio', async () => {
      for (const fallo of ['inicio503', 'inicio404']) {
        modo = fallo;
        const html = await abrir('/asesores/qa-asesor');
        assert.match(html, /Asesor ficticio QA/);
        assert.match(html, /Inmueble ficticio 1/);
        assert.match(html, /Los precios se muestran en USD/);
        assert.doesNotMatch(html, /propiedad-card__precio-secundario/);
      }
    });

    await t.test('reintentar y cambiar de vista conserva los filtros', async () => {
      modo = '503';
      for (const ruta of ['/propiedades', '/propiedades/mapa']) {
        const html = (await abrir(`${ruta}?busqueda=casa&tipoOperacion=venta`)).replaceAll('&amp;', '&');
        assert.ok(html.includes(`href="${ruta}?busqueda=casa&tipoOperacion=venta"`));
        assert.match(html, /name="busqueda"/);
        assert.match(html, /value="casa"/);
      }
    });

    await t.test('consulta colgada termina con aviso dentro de un tiempo acotado', async () => {
      modo = 'lento';
      const comienzo = Date.now();
      assert.match(await abrir('/propiedades'), /Catálogo temporalmente no disponible/);
      assert.ok(Date.now() - comienzo < 12000, 'La espera de API excedió el límite esperado');
    });

    await t.test('recuperación vuelve a mostrar datos sin reiniciar el frontend', async () => {
      modo = 'normal';
      assert.match(await abrir('/propiedades'), /Inmueble ficticio 1/);
      assert.match(await abrir('/asesores/qa-asesor'), /propiedad-card__precio-secundario/);
    });

    await t.test('SCRUM-53 limita la vista previa y utiliza su propio tipo de cambio', { skip: !conVistaPrevia }, async () => {
      modo = 'normal';
      consultas.length = 0;
      const html = await abrir('/');
      assert.equal((html.match(/<article class="propiedad-card"/g) ?? []).length, 3);
      assert.match(html, /7[.,]000 Bs/);
      assert.ok(consultas.some((consulta) => consulta.includes('/publico/propiedades?') && consulta.includes('limite=3')));
      assert.match(html, /href="\/propiedades\/qa-001"/);
    });

    await t.test('SCRUM-53 y SCRUM-55 aíslan los fallos parciales del inicio', { skip: !conVistaPrevia }, async () => {
      modo = 'inicio503';
      const sinEquipo = await abrir('/');
      assert.match(sinEquipo, /Equipo temporalmente no disponible/);
      assert.match(sinEquipo, /Inmueble ficticio 1/);
      modo = 'catalogo503';
      const sinCatalogo = await abrir('/');
      assert.match(sinCatalogo, /Asesor ficticio QA/);
      assert.doesNotMatch(sinCatalogo, /<article class="propiedad-card"/);
      assert.match(sinCatalogo, /No pudimos cargar/);
      modo = 'vacio';
      const vacio = await abrir('/');
      assert.doesNotMatch(vacio, /<article class="propiedad-card"/);
      assert.doesNotMatch(vacio, /No pudimos cargar/);
    });
  } finally {
    if (next.exitCode === null) {
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/pid', String(next.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' });
      } else {
        next.kill('SIGTERM');
      }
    }
    await cerrar(api);
  }
});

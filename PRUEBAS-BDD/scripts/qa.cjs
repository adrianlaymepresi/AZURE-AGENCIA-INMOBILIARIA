'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { guardarAtomico: guardar } = require('./manifiestos.cjs');
const raiz = path.resolve(__dirname, '..');
const privado = path.join(raiz, '.qa');
const archivo = path.join(privado, 'datos.json');
const estado = path.join(privado, 'estado.json');
const rutaBloqueo = path.join(privado, 'ejecucion.lock');
const entorno = require('../../WEBADMIN/backend/test/soporte/qa/entorno-qa.cjs');
const tablas = ['rol', 'empleado', 'usuario', 'cliente', 'propietario', 'direccion', 'propiedad', 'detallepropiedad', 'imagenpropiedad', 'documentopropiedad', 'contratooperacion', 'pago', 'citavisita'];
const ids = ['id_rol', 'id_empleado', 'id_usuario', 'id_cliente', 'id_propietario', 'id_direccion', 'id_propiedad', 'id_detalle', 'id_imagen', 'id_documento', 'id_contrato_operacion', 'id_pago', 'id_cita'];
const leer = ruta => JSON.parse(fs.readFileSync(ruta, 'utf8'));
function adquirirBloqueo() {
  fs.mkdirSync(privado, { recursive: true });
  const temporal = fs.mkdtempSync(path.join(privado, 'candado-'));
  const origen = path.join(temporal, 'pid');
  try {
    fs.writeFileSync(origen, String(process.pid));
    try { fs.linkSync(origen, rutaBloqueo); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const pid = Number(fs.readFileSync(rutaBloqueo, 'utf8'));
      if (!Number.isSafeInteger(pid) || pid < 1) throw new Error('Candado QA inválido. Revisar el manifiesto antes de continuar');
      try { process.kill(pid, 0); }
      catch (errorPid) {
        if (errorPid.code === 'ESRCH') throw new Error(`Candado interrumpido del PID ${pid}. Ejecuta npm run bdd:limpiar para recuperar`);
      }
      throw new Error(`Otra ejecución BDD tiene el candado (PID ${pid})`);
    }
  } finally {
    if (fs.existsSync(origen)) fs.unlinkSync(origen);
    fs.rmdirSync(temporal);
  }
  return () => fs.unlinkSync(rutaBloqueo);
}
function recuperarBloqueo() {
  if (!fs.existsSync(rutaBloqueo)) return;
  const pid = Number(fs.readFileSync(rutaBloqueo, 'utf8'));
  if (!Number.isSafeInteger(pid) || pid < 1) throw new Error('Candado QA inválido. Comprobar que no haya una ejecución activa');
  try { process.kill(pid, 0); }
  catch (error) {
    if (error.code === 'ESRCH') { fs.unlinkSync(rutaBloqueo); return; }
    throw error;
  }
  throw new Error(`No se limpia durante una ejecución activa (PID ${pid})`);
}
function conexion() {
  const directorioQa = path.join(raiz, '.runtime/supabase-qa');
  if (!process.env.QA_SUPABASE_URL && fs.existsSync(path.join(directorioQa, 'supabase/config.jsonc'))) {
    try {
      const cli = require.resolve('supabase/dist/supabase.js', { paths: [entorno.RAIZ_BACKEND] });
      const salida = require('node:child_process').execFileSync(process.execPath, [cli,'status','-o','json','--workdir',directorioQa], { cwd: raiz, stdio: ['ignore','pipe','ignore'], timeout: 30000 }).toString();
      const local = JSON.parse(salida.slice(salida.indexOf('{')));
      process.env.QA_SUPABASE_URL = local.API_URL;
      process.env.QA_SUPABASE_SECRET_KEY = local.SERVICE_ROLE_KEY || local.SECRET_KEY;
    } catch { throw new Error('Supabase QA no disponible; ejecutar npm run bdd:qa:iniciar'); }
  }
  const c = entorno.obtenerConexionQa();
  const url = new URL(c.supabaseUrl);
  if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== '55421') throw new Error('BDD solo autoriza Supabase local:55421');
  return c;
}
function cliente() {
  const c = conexion();
  const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [entorno.RAIZ_BACKEND] }));
  return createClient(c.supabaseUrl, c.supabaseSecretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
function comprobarControl() {
  const control = path.join(privado, 'control.json');
  if (!process.env.BDD_CONTROL || !fs.existsSync(control) || leer(control).token !== process.env.BDD_CONTROL) {
    throw new Error('Utiliza npm run bdd:todo o bdd:abrir: se requiere el lanzador de servicios QA propios');
  }
  conexion();
}
async function filas(db, tabla) {
  let salida = [];
  for (let desde = 0; ; desde += 500) {
    const { data, error } = await db.from(tabla).select('*').range(desde, desde + 499);
    if (error) throw new Error(`No se pudo inspeccionar ${tabla}: ${error.message}`);
    salida.push(...data);
    if (data.length < 500) return salida;
  }
}
async function inventario(db) {
  const resultado = {};
  for (const tabla of tablas) resultado[tabla] = await filas(db, tabla);
  return resultado;
}
async function objetos(db, bucket, prefijo = '') {
  const resultado = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.storage.from(bucket).list(prefijo, { limit: 100, offset });
    if (error) throw new Error(`No se pudo listar bucket ${bucket}`);
    for (const item of data) {
      const ruta = prefijo ? `${prefijo}/${item.name}` : item.name;
      if (item.id) resultado.push(ruta);
      else resultado.push(...await objetos(db, bucket, ruta));
    }
    if (data.length < 100) return resultado;
  }
}
async function preparar({ numero = 0, requiereDireccionSinCoordenadas = false, usuarioVinculado = false, contratoEnCuotas = false } = {}) {
  comprobarControl();
  if (fs.existsSync(estado)) await limpiar();
  fs.mkdirSync(privado, { recursive: true });
  const db = cliente();
  const inicial = await inventario(db);
  // Detectar IDs del esquema real, evitando suposiciones en limpieza.
  for (let i = 0; i < tablas.length; i++) {
    if (inicial[tablas[i]].length && !(ids[i] in inicial[tablas[i]][0])) throw new Error(`Revisar PK de ${tablas[i]}`);
  }
  const storage = {};
  for (const b of Object.values(entorno.BUCKETS_QA)) {
    const consulta = await db.storage.getBucket(b.nombre);
    if (consulta.error) throw new Error(`Falta bucket QA ${b.nombre}; iniciar infraestructura QA existente`);
    storage[b.nombre] = await objetos(db, b.nombre);
  }
  const bucket = entorno.BUCKETS_QA.configuraciones.nombre;
  const ruta = 'configuraciones/sistema.json';
  const existe = storage[bucket].includes(ruta);
  let contenido = null;
  if (existe) {
    const descarga = await db.storage.from(bucket).download(ruta);
    if (descarga.error) throw descarga.error;
    contenido = Buffer.from(await descarga.data.arrayBuffer()).toString('base64');
  }
  guardar(estado, { destino: conexion().supabaseUrl, inicial, storage, configuracion: { bucket, ruta, existe, contenido }, inicio: new Date().toISOString() });
  const datos = await require('./semilla.cjs').prepararDatosE2E(archivo, {
    soloUsuarios: numero >= 1 && numero <= 6 && !usuarioVinculado,
    agregarEmpleado: numero === 6 && !usuarioVinculado,
    direccionCompleta: numero === 9 && !requiereDireccionSinCoordenadas,
    contratoEnCuotas: numero === 15 && contratoEnCuotas,
  });
  return datos;
}
async function integridad() {
  comprobarControl();
  const db = cliente();
  const datos = leer(archivo);
  const registros = await inventario(db);
  // Solo se devuelven filas QA, nunca credenciales ni hashes.
  const propios = {};
  const idsPropios = new Set(leer(archivo + '.journal').recursos.map(r => r.id));
  // Solo lectura: incluye filas de detalle generadas por la UI para inmuebles del fixture.
  const propiedadIds = new Set(Object.values(datos.propiedades || {}).map(p => p.id_propiedad));
  for (let i = 0; i < tablas.length; i++) propios[tablas[i]] = registros[tablas[i]]
    .filter(f => idsPropios.has(f[ids[i]]) || JSON.stringify(f).includes(datos.marcador) || propiedadIds.has(f.id_propiedad))
    .sort((a,b) => String(a[ids[i]]).localeCompare(String(b[ids[i]])))
    .map(f => Object.fromEntries(Object.entries(f).filter(([k]) => !/contras|token|hash/i.test(k))));
  return propios;
}
async function huellaRegistros() {
  comprobarControl();
  const registros = await inventario(cliente());
  for (const [i, tabla] of tablas.entries()) {
    registros[tabla].sort((a, b) => String(a[ids[i]]).localeCompare(String(b[ids[i]])));
  }
  // Incluye todas las filas y la credencial protegida. Al navegador solo llega la huella.
  return crypto.createHash('sha256').update(JSON.stringify(registros)).digest('hex');
}
async function prepararVisita(dias = 6) {
  comprobarControl();
  if (![0, 6].includes(dias)) throw new Error('Fecha no admitida por el fixture de visita');
  const db = cliente();
  const datos = leer(archivo);
  const journal = leer(archivo + '.journal');
  const id = crypto.randomUUID();
  journal.recursos.push({ tabla: 'citavisita', campoId: 'id_cita', id });
  guardar(archivo + '.journal', journal);
  const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date(Date.now()+dias*86400000));
  const fila = { id_cita: id, id_propiedad: datos.propiedades.paraVisita.id_propiedad, id_usuario_asesor: datos.usuarios.asesor.id_usuario, id_cliente: null, fecha_inicio_cita: `${fecha}T10:00:00-04:00`, fecha_fin_cita: `${fecha}T13:00:00-04:00`, duracion_minutos_cita: 180, nota_cita: datos.marcador, estado_cita: 'pendiente' };
  const r = await db.from('citavisita').insert(fila);
  if (r.error) throw r.error;
  return { ...fila, fecha };
}
async function limpiar() {
  if (!fs.existsSync(estado)) {
    if (fs.existsSync(archivo + '.journal')) throw new Error('Journal sin estado inicial: requiere revisión, no se elimina');
    return { estado: 'sin ejecución pendiente', creados: 0, eliminados: 0 };
  }
  const db = cliente();
  const antes = leer(estado);
  if (antes.destino !== conexion().supabaseUrl) throw new Error('El destino del manifiesto difiere del actual');
  const journal = fs.existsSync(archivo + '.journal') ? leer(archivo + '.journal') : { recursos: [], archivos: [], marcador: '' };
  const actuales = await inventario(db);
  const propios = new Set(journal.recursos.map(r => r.id));
  // Recupera también altas UI identificadas por el marcador y descendientes de UUID propios.
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (let i = 0; i < tablas.length; i++) for (const fila of actuales[tablas[i]]) {
      if (antes.inicial[tablas[i]].some(f => f[ids[i]] === fila[ids[i]])) continue;
      const esPropio = (journal.marcador && JSON.stringify(fila).includes(journal.marcador)) || Object.entries(fila).some(([k,v]) => k.startsWith('id_') && propios.has(v));
      if (esPropio && !propios.has(fila[ids[i]])) { propios.add(fila[ids[i]]); cambio = true; }
    }
  }
  const archivos = [...journal.archivos];
  for (const tabla of ['imagenpropiedad', 'documentopropiedad', 'usuario']) {
    const i = tablas.indexOf(tabla);
    for (const fila of actuales[tabla].filter(f => propios.has(f[ids[i]]))) {
      const ruta = fila.ruta_archivo || fila.ruta_archivo_documento || fila.ruta_foto_usuario;
      const bucket = fila.nombre_bucket || fila.nombre_bucket_foto_usuario;
      if (ruta && bucket) archivos.push({ bucket, ruta });
    }
  }
  // Storage nuevo se registra antes de borrar; solo prefijos o UUID de esta ejecución.
  for (const bucket of Object.keys(antes.storage)) {
    for (const ruta of await objetos(db, bucket)) {
      if (!antes.storage[bucket].includes(ruta) && ((journal.marcador && ruta.includes(journal.marcador)) || [...propios].some(id => ruta.includes(id)))) archivos.push({ bucket, ruta });
    }
  }
  guardar(path.join(privado, 'recuperacion.json'), { recursos: [...propios], archivos });
  const unicos = [...new Map(archivos.map(a => [a.bucket + '/' + a.ruta, a])).values()];
  for (const a of unicos) {
    if (!antes.storage[a.bucket] || antes.storage[a.bucket].includes(a.ruta)) throw new Error('Intento de borrar archivo preexistente o bucket no autorizado');
    const resultado = await db.storage.from(a.bucket).remove([a.ruta]);
    if (resultado.error) throw resultado.error;
  }
  const orden = ['pago', 'contratooperacion', 'citavisita', 'imagenpropiedad', 'documentopropiedad', 'detallepropiedad', 'propiedad', 'direccion', 'propietario', 'cliente', 'usuario', 'empleado', 'rol'];
  let eliminados = 0;
  for (const tabla of orden) {
    const campo = ids[tablas.indexOf(tabla)];
    const borrar = actuales[tabla].filter(f => propios.has(f[campo])).map(f => f[campo]);
    if (!borrar.length) continue;
    const resultado = await db.from(tabla).delete().in(campo, borrar);
    if (resultado.error) throw new Error(`Limpieza incompleta ${tabla}: ${resultado.error.message}`);
    eliminados += borrar.length;
  }
  const c = antes.configuracion;
  const restaurar = c.existe
    ? await db.storage.from(c.bucket).upload(c.ruta, Buffer.from(c.contenido, 'base64'), { contentType: 'application/json', upsert: true })
    : await db.storage.from(c.bucket).remove([c.ruta]);
  if (restaurar.error) throw restaurar.error;
  const finales = await inventario(db);
  const incidencias = [];
  for (let i = 0; i < tablas.length; i++) {
    const tabla = tablas[i];
    const normalizar = filas => JSON.stringify([...filas].sort((a,b) => String(a[ids[i]]).localeCompare(String(b[ids[i]]))));
    if (normalizar(finales[tabla]) !== normalizar(antes.inicial[tabla])) incidencias.push(tabla);
  }
  for (const bucket of Object.keys(antes.storage)) {
    if (JSON.stringify((await objetos(db, bucket)).sort()) !== JSON.stringify(antes.storage[bucket].sort())) incidencias.push(bucket);
  }
  if (c.existe) {
    const descarga = await db.storage.from(c.bucket).download(c.ruta);
    if (descarga.error || Buffer.from(await descarga.data.arrayBuffer()).toString('base64') !== c.contenido) incidencias.push('contenido configuración');
  }
  const informe = { inicio: antes.inicio, fin: new Date().toISOString(), creados: propios.size, eliminados, archivosCreados: unicos.length, archivosEliminados: unicos.length, configuracionRestaurada: !incidencias.includes('contenido configuración'), incidencias, integridad: incidencias.length ? 'NO VERIFICADA' : 'CERO RESIDUOS' };
  guardar(path.join(raiz, 'reportes', `limpieza-${Date.now()}.json`), informe);
  if (incidencias.length) throw new Error(`Integridad final diferente: ${incidencias.join(', ')}. Manifiestos conservados.`);
  for (const ruta of [estado, archivo, archivo + '.journal', path.join(privado, 'recuperacion.json')]) if (fs.existsSync(ruta)) fs.unlinkSync(ruta);
  return informe;
}
async function dosificar() {
  comprobarControl();
  // Reserva suficiente para un escenario y solo espera si la ventana real lo requiere.
  const respuesta = await fetch('http://localhost:3101/__bdd__/presupuesto', { headers: { 'x-bdd-control': process.env.BDD_CONTROL } });
  if (!respuesta.ok) throw new Error('No se pudo verificar el dosificador QA');
  const presupuesto = await respuesta.json();
  if (presupuesto.restantes < 40) await new Promise(resolve => setTimeout(resolve, presupuesto.espera + 10));
  return null;
}
async function trafico(accion) {
  comprobarControl();
  const respuesta = await fetch(`http://localhost:3101/__bdd__/${accion}`, {
    method: 'POST', headers: { 'x-bdd-control': process.env.BDD_CONTROL }, signal: AbortSignal.timeout(60000),
  });
  if (!respuesta.ok) throw new Error(`No se pudo ${accion} el tráfico QA. Se conserva el manifiesto. ${await respuesta.text()}`);
}
async function objeto({ bucket, ruta }) {
  comprobarControl();
  const permitido = Object.values(entorno.BUCKETS_QA).some(({ nombre }) => nombre === bucket);
  if (!permitido || typeof ruta !== 'string' || !ruta) throw new Error('Objeto QA inválido');
  return (await objetos(cliente(), bucket)).includes(ruta);
}
async function auditar() {
  const db = cliente();
  const filasPorTabla = await inventario(db);
  const registros = Object.fromEntries(tablas.map(tabla => [tabla, filasPorTabla[tabla].length]));
  const archivos = {};
  for (const bucket of Object.values(entorno.BUCKETS_QA)) archivos[bucket.nombre] = (await objetos(db, bucket.nombre)).length;
  const rolesBase = ['ADMINISTRADOR', 'BROKER', 'SECRETARIA', 'ASESOR'];
  const residuos = Object.entries(registros).reduce((s, [tabla, cantidad]) => s + (tabla === 'rol' ? filasPorTabla.rol.filter(r => !rolesBase.includes(r.nombre_rol)).length : cantidad), 0);
  const objetosRestantes = Object.values(archivos).reduce((s,n) => s+n, 0);
  const manifiestos = [estado, archivo, `${archivo}.journal`, path.join(privado, 'recuperacion.json')].filter(r => fs.existsSync(r)).map(r => path.basename(r));
  const informe = { fecha: new Date().toISOString(), destino: conexion().supabaseUrl, registros, archivos, residuos, objetosRestantes, manifiestos };
  guardar(path.join(raiz, 'reportes/auditoria-qa.json'), informe);
  if (residuos || objetosRestantes || manifiestos.length) process.exitCode = 1;
  return informe;
}
async function cli() {
  const comando = process.argv[2];
  if (comando === 'limpiar') recuperarBloqueo();
  const liberar = adquirirBloqueo();
  try { return comando === 'auditar' ? await auditar() : await limpiar(); }
  finally { liberar(); }
}
module.exports = { preparar, prepararVisita, limpiar, integridad, huellaRegistros, dosificar, trafico, objeto, conexion, raiz, privado, comprobarControl, adquirirBloqueo };
if (require.main === module) cli().then(r => console.log(JSON.stringify(r))).catch(e => { console.error(e.message); process.exitCode = 1; });

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const qa = require('./qa.cjs');
const entorno = require('../../WEBADMIN/backend/test/soporte/qa/entorno-qa.cjs');
async function principal() {
  const destino = path.join(qa.raiz, '.runtime/supabase-qa');
  fs.mkdirSync(path.join(destino, 'supabase'), { recursive: true });
  fs.mkdirSync(qa.privado, { recursive: true });
  for (const nombre of ['config.jsonc', 'migrations']) fs.cpSync(path.join(entorno.DIRECTORIO_SUPABASE_QA, 'supabase', nombre), path.join(destino, 'supabase', nombre), { recursive: true });
  const cli = require.resolve('supabase/dist/supabase.js', { paths: [entorno.RAIZ_BACKEND] });
  const log = fs.openSync(path.join(qa.privado, 'infraestructura.log'), 'a');
  const p = spawn(process.execPath, [cli, 'start', '--workdir', destino], { cwd: qa.raiz, windowsHide: true, stdio: ['ignore', log, log] });
  fs.closeSync(log);
  await new Promise((resolve,reject) => { p.once('error', reject); p.once('exit', c => c === 0 ? resolve() : reject(new Error('No se pudo iniciar Supabase QA. Ver .qa/infraestructura.log (privado)'))); });
  const conexion = qa.conexion();
  await entorno.asegurarBucketsQa(conexion);
  const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [entorno.RAIZ_BACKEND] }));
  const db = createClient(conexion.supabaseUrl, conexion.supabaseSecretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const creados = [];
  for (const nombre of ['ADMINISTRADOR','BROKER','SECRETARIA','ASESOR']) {
    const existente = await db.from('rol').select('id_rol,es_activo_rol').eq('nombre_rol', nombre).maybeSingle();
    if (existente.error) throw existente.error;
    if (existente.data) {
      if (!existente.data.es_activo_rol) throw new Error(`Rol base inactivo ${nombre}: no se modifica automáticamente`);
    } else {
      const r = await db.from('rol').insert({ nombre_rol: nombre, descripcion_rol: 'Rol base de infraestructura QA' }).select('id_rol').single();
      if (r.error) throw r.error;
      creados.push({ nombre, id: r.data.id_rol });
    }
  }
  fs.writeFileSync(path.join(qa.raiz, 'reportes/infraestructura.json'), JSON.stringify({ fecha: new Date().toISOString(), destino: conexion.supabaseUrl, rolesBaseCreados: creados, nota: 'Roles base y buckets de infraestructura se conservan; los escenarios no los modifican.' }, null, 2));
  console.log('Supabase QA local disponible en 55421; buckets y roles base verificados.');
}
principal().catch(e => { console.error(e.message); process.exitCode=1; });

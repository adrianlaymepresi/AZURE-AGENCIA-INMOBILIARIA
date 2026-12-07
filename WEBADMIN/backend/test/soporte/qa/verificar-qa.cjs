'use strict';

const { asegurarBucketsQa, BUCKETS_QA, obtenerConexionQa } = require('./entorno-qa.cjs');

async function verificarQa() {
  const conexion = obtenerConexionQa();
  const respuesta = await fetch(`${conexion.supabaseUrl}/rest/v1/rol?select=id_rol&limit=1`, {
    headers: {
      apikey: conexion.supabaseSecretKey,
      Authorization: `Bearer ${conexion.supabaseSecretKey}`,
    },
  });

  if (respuesta.status !== 200) {
    throw new Error(`El esquema QA no responde correctamente (HTTP ${respuesta.status})`);
  }

  await asegurarBucketsQa(conexion);
  return {
    destino: new URL(conexion.supabaseUrl).host,
    esquema: 'disponible',
    buckets: Object.values(BUCKETS_QA).map((bucket) => bucket.nombre),
  };
}

if (require.main === module) {
  verificarQa()
    .then((estado) => console.log('Supabase QA listo:', estado))
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}

module.exports = { verificarQa };

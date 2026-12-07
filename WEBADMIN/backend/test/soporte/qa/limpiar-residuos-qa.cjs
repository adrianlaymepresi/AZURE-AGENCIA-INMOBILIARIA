'use strict';

const path = require('path');
const { obtenerConexionQa, RAIZ_BACKEND } = require('./entorno-qa.cjs');
const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [RAIZ_BACKEND] }));

const DOMINIO_CORREO_QA = '%@legacy-prime-qa.test';

async function idsDe(supabase, tabla, campoId, aplicarFiltro) {
  const { data, error } = await aplicarFiltro(supabase.from(tabla).select(campoId));
  if (error) {
    throw new Error(`No se pudo consultar ${tabla}: ${error.message}`);
  }
  return (data ?? []).map((fila) => fila[campoId]);
}

async function eliminarPorIds(supabase, tabla, campo, ids) {
  if (ids.length === 0) {
    return 0;
  }
  const { error } = await supabase.from(tabla).delete().in(campo, ids);
  if (error) {
    throw new Error(`No se pudo limpiar ${tabla}: ${error.message}`);
  }
  return ids.length;
}

async function limpiarResiduosQa() {
  const conexion = obtenerConexionQa();
  const supabase = createClient(conexion.supabaseUrl, conexion.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const empleados = await idsDe(supabase, 'empleado', 'id_empleado', (c) =>
    c.like('correo_electronico_empleado', DOMINIO_CORREO_QA),
  );
  const usuarios = empleados.length
    ? await idsDe(supabase, 'usuario', 'id_usuario', (c) => c.in('id_empleado', empleados))
    : [];
  const propiedades = await idsDe(supabase, 'propiedad', 'id_propiedad', (c) =>
    c.or('codigo_publico_propiedad.like.QA-%,titulo_propiedad.like.Propiedad QA%,titulo_propiedad.like.PUBQA%'),
  );
  const propiedadesDeUsuarios = usuarios.length
    ? await idsDe(supabase, 'propiedad', 'id_propiedad', (c) =>
        c.or(`id_usuario_captador.in.(${usuarios.join(',')}),id_usuario_colocador.in.(${usuarios.join(',')})`),
      )
    : [];
  const todasPropiedades = [...new Set([...propiedades, ...propiedadesDeUsuarios])];
  const contratos = todasPropiedades.length
    ? await idsDe(supabase, 'contratooperacion', 'id_contrato_operacion', (c) =>
        c.in('id_propiedad', todasPropiedades),
      )
    : [];

  const resumen = {};
  resumen.pago = await eliminarPorIds(supabase, 'pago', 'id_contrato_operacion', contratos);
  resumen.contratooperacion = await eliminarPorIds(supabase, 'contratooperacion', 'id_contrato_operacion', contratos);
  resumen.citavisita = await eliminarPorIds(supabase, 'citavisita', 'id_propiedad', todasPropiedades);
  resumen.citavisitaAsesor = await eliminarPorIds(supabase, 'citavisita', 'id_usuario_asesor', usuarios);
  resumen.propiedad = await eliminarPorIds(supabase, 'propiedad', 'id_propiedad', todasPropiedades);

  const direcciones = await idsDe(supabase, 'direccion', 'id_direccion', (c) => c.like('calle_direccion', 'CALLE QA %'));
  const propietarios = await idsDe(supabase, 'propietario', 'id_propietario', (c) =>
    c.like('nombres_completo_propietario', 'PROPIETARIO %').like('apellidos_completo_propietario', 'QA %'),
  );
  const clientes = await idsDe(supabase, 'cliente', 'id_cliente', (c) =>
    c.like('nombres_completo_cliente', 'CLIENTE %').like('apellidos_completo_cliente', 'QA %'),
  );
  resumen.direccion = await eliminarPorIds(supabase, 'direccion', 'id_direccion', direcciones);
  resumen.propietario = await eliminarPorIds(supabase, 'propietario', 'id_propietario', propietarios);
  resumen.cliente = await eliminarPorIds(supabase, 'cliente', 'id_cliente', clientes);
  resumen.clienteRegistrado = await eliminarPorIds(supabase, 'cliente', 'id_usuario_registrador', usuarios);
  resumen.usuario = await eliminarPorIds(supabase, 'usuario', 'id_usuario', usuarios);
  resumen.empleado = await eliminarPorIds(supabase, 'empleado', 'id_empleado', empleados);

  return resumen;
}

if (require.main === module) {
  limpiarResiduosQa()
    .then((resumen) => {
      console.log(`Limpieza QA completada (${path.basename(__filename)}):`, resumen);
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}

module.exports = { limpiarResiduosQa };

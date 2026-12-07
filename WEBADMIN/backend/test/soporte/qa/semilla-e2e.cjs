'use strict';

const fs = require('fs');
const path = require('path');
const { randomInt } = require('crypto');
const { BUCKETS_QA, RAIZ_BACKEND, asegurarBucketsQa, obtenerConexionQa } = require('./entorno-qa.cjs');

const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [RAIZ_BACKEND] }));
const bcrypt = require(require.resolve('bcryptjs', { paths: [RAIZ_BACKEND] }));

const CONTRASENIA_E2E = 'ClaveE2E#2026';
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PNG_MINIMO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==',
  'base64',
);

function letras(cantidad) {
  return Array.from({ length: cantidad }, () => LETRAS[randomInt(0, LETRAS.length)]).join('');
}

function fechaLaPaz(desplazamientoDias = 0) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(
    new Date(Date.now() + desplazamientoDias * 86400000),
  );
}

function crearClienteSupabase() {
  const conexion = obtenerConexionQa();
  return {
    conexion,
    supabase: createClient(conexion.supabaseUrl, conexion.supabaseSecretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

async function prepararDatosE2E(archivoSalida) {
  const { conexion, supabase } = crearClienteSupabase();
  await asegurarBucketsQa(conexion);

  const marcador = `QA${letras(6)}`;
  const registro = { marcador, recursos: [], archivos: [] };
  let ci = randomInt(20_000_000, 70_000_000);

  const insertar = async (tabla, campoId, fila) => {
    const { data, error } = await supabase.from(tabla).insert(fila).select('*').single();
    if (error) {
      throw new Error(`Semilla E2E fallida en ${tabla}: ${error.message}`);
    }
    registro.recursos.push({ tabla, campoId, id: data[campoId] });
    return data;
  };

  const roles = {};
  for (const nombre of ['ADMINISTRADOR', 'BROKER', 'SECRETARIA', 'ASESOR']) {
    const existente = await supabase.from('rol').select('id_rol').eq('nombre_rol', nombre).maybeSingle();
    if (existente.data) {
      await supabase.from('rol').update({ es_activo_rol: true }).eq('id_rol', existente.data.id_rol);
      roles[nombre] = existente.data.id_rol;
    } else {
      const creado = await supabase.from('rol').insert({ nombre_rol: nombre }).select('id_rol').single();
      roles[nombre] = creado.data.id_rol;
    }
  }

  const hash = await bcrypt.hash(CONTRASENIA_E2E, 4);
  const crearUsuario = async (rol, nombres, opciones = {}) => {
    ci += 13;
    const empleado = await insertar('empleado', 'id_empleado', {
      ci_empleado: String(ci),
      nombres_completo_empleado: `${nombres} ${marcador}`,
      apellidos_completo_empleado: 'PRUEBA AUTOMATIZADA',
      correo_electronico_empleado: `e2e.${ci}@legacy-prime-qa.test`,
      sexo_empleado: opciones.sexo ?? '0',
      telefono_empleado: opciones.sinTelefono ? null : `+5917${String(ci).slice(0, 7)}`,
      es_activo_empleado: opciones.activo ?? true,
    });
    const usuario = await insertar('usuario', 'id_usuario', {
      id_empleado: empleado.id_empleado,
      id_rol: roles[rol],
      nombre_usuario: `${marcador}${rol.slice(0, 3)}${ci}`,
      contrasenia_usuario: hash,
      es_activo_usuario: opciones.activo ?? true,
      deleted_at: opciones.activo === false ? new Date().toISOString() : null,
    });
    return {
      id_usuario: usuario.id_usuario,
      id_empleado: empleado.id_empleado,
      nombre_usuario: usuario.nombre_usuario,
      contrasenia: CONTRASENIA_E2E,
      ci_empleado: empleado.ci_empleado,
      nombre_completo: `${empleado.nombres_completo_empleado} ${empleado.apellidos_completo_empleado}`,
      telefono: empleado.telefono_empleado,
      rol,
    };
  };

  const usuarios = {
    administrador: await crearUsuario('ADMINISTRADOR', 'ADMIN'),
    broker: await crearUsuario('BROKER', 'BROKER'),
    secretaria: await crearUsuario('SECRETARIA', 'SECRETARIA', { sexo: '1' }),
    asesor: await crearUsuario('ASESOR', 'ASESOR PRINCIPAL', { sexo: '1' }),
    asesorSinTelefono: await crearUsuario('ASESOR', 'ASESOR SIN TELEFONO', { sinTelefono: true }),
    asesorInactivo: await crearUsuario('ASESOR', 'ASESOR INACTIVO', { activo: false }),
  };

  const crearPropiedad = async (clave, opciones) => {
    ci += 13;
    const propietario = await insertar('propietario', 'id_propietario', {
      ci_propietario: String(ci),
      nombres_completo_propietario: `PROPIETARIO ${marcador}`,
      apellidos_completo_propietario: `QA ${letras(4)}`,
    });
    const direccion = await insertar('direccion', 'id_direccion', {
      departamento_direccion: opciones.departamento ?? 'LA PAZ',
      ciudad_direccion: opciones.ciudad ?? 'La Paz',
      zona_direccion: `Zona ${marcador}`,
      calle_direccion: `CALLE QA ${marcador} ${clave}`,
      latitud_direccion: opciones.sinCoordenadas ? null : -16.5 + randomInt(0, 900) / 10000,
      longitud_direccion: opciones.sinCoordenadas ? null : -68.15 + randomInt(0, 900) / 10000,
    });
    const propiedad = await insertar('propiedad', 'id_propiedad', {
      id_direccion: direccion.id_direccion,
      id_propietario: propietario.id_propietario,
      codigo_publico_propiedad: `QA-${marcador}-${clave}`,
      titulo_propiedad: `${opciones.titulo} ${marcador}`,
      descripcion_propiedad: 'Inmueble sintetico para pruebas E2E',
      precio_publicado_propiedad: opciones.precio,
      superficie_propiedad: opciones.superficie ?? 150,
      tipo_operacion_propiedad: opciones.tipo,
      estado_propiedad: opciones.estado ?? 'disponible',
      id_usuario_captador: (opciones.captador ?? usuarios.asesor).id_usuario,
      id_usuario_colocador: (opciones.colocador ?? usuarios.asesor).id_usuario,
      porcentaje_captacion_propiedad: 5,
      porcentaje_colocacion_propiedad: 5,
      porcentaje_ganancia_empresa_propiedad: 20,
      es_activo_propiedad: opciones.activa ?? true,
      deleted_at: opciones.activa === false ? new Date().toISOString() : null,
      fecha_publicacion_propiedad: fechaLaPaz(-10),
    });
    if (opciones.detalle) {
      await insertar('detallepropiedad', 'id_detalle', { id_propiedad: propiedad.id_propiedad, ...opciones.detalle });
    }
    if (opciones.imagenes) {
      for (let indice = 0; indice < opciones.imagenes; indice += 1) {
        const ruta = `e2e/${marcador}/${clave}-${indice}.png`;
        await supabase.storage.from(BUCKETS_QA.imagenes.nombre).upload(ruta, PNG_MINIMO, { contentType: 'image/png', upsert: true });
        registro.archivos.push({ bucket: BUCKETS_QA.imagenes.nombre, ruta });
        await insertar('imagenpropiedad', 'id_imagen', {
          id_propiedad: propiedad.id_propiedad,
          nombre_bucket: BUCKETS_QA.imagenes.nombre,
          ruta_archivo: ruta,
          url_imagen: `${conexion.supabaseUrl}/storage/v1/object/public/${BUCKETS_QA.imagenes.nombre}/${ruta}`,
          descripcion_imagen: `Imagen ${indice + 1} de ${clave}`,
          es_portada_imagen: indice === 0,
          orden_imagen: indice,
          tipo_mime_imagen: 'image/png',
          tamano_bytes_imagen: PNG_MINIMO.length,
        });
      }
    }
    return { ...propiedad, propietario, direccion };
  };

  const propiedades = {
    ventaCasa: await crearPropiedad('VENTACASA', {
      titulo: 'Casa familiar con piscina',
      tipo: 'venta',
      precio: 185000,
      detalle: { num_dormitorios: 4, num_banos: 3, num_ambientes: 8, tiene_piscina: true, tiene_garaje: true },
      imagenes: 3,
    }),
    alquilerDepto: await crearPropiedad('ALQDEPTO', {
      titulo: 'Departamento centrico amoblado',
      tipo: 'alquiler',
      precio: 650,
      departamento: 'COCHABAMBA',
      ciudad: 'Cochabamba',
      detalle: { num_dormitorios: 2, num_banos: 1, num_ambientes: 4, tiene_amoblado: true },
    }),
    anticreticoSinCoordenadas: await crearPropiedad('ANTISINCOORD', {
      titulo: 'Casa en anticretico sin ubicacion',
      tipo: 'anticretico',
      precio: 40000,
      sinCoordenadas: true,
    }),
    sinTelefono: await crearPropiedad('SINTEL', {
      titulo: 'Lote de asesor sin telefono',
      tipo: 'venta',
      precio: 30000,
      colocador: usuarios.asesorSinTelefono,
      captador: usuarios.asesorSinTelefono,
    }),
    archivada: await crearPropiedad('ARCHIVADA', { titulo: 'Propiedad archivada oculta', tipo: 'venta', precio: 99000, activa: false }),
    vendida: await crearPropiedad('VENDIDA', { titulo: 'Propiedad vendida oculta', tipo: 'venta', precio: 88000, estado: 'vendida' }),
    colocadorInactivo: await crearPropiedad('INACTIVO', {
      titulo: 'Propiedad de asesor inactivo',
      tipo: 'venta',
      precio: 77000,
      colocador: usuarios.asesorInactivo,
      captador: usuarios.asesorInactivo,
    }),
    paraContrato: await crearPropiedad('CONTRATO', { titulo: 'Casa para contrato', tipo: 'venta', precio: 120000 }),
    paraVisita: await crearPropiedad('VISITA', { titulo: 'Casa para visitas', tipo: 'venta', precio: 135000 }),
    paraArchivos: await crearPropiedad('ARCHIVOS', { titulo: 'Casa para galeria', tipo: 'venta', precio: 145000 }),
  };

  ci += 13;
  const clienteExistente = await insertar('cliente', 'id_cliente', {
    ci_cliente: String(ci),
    nombres_completo_cliente: `CLIENTE ${marcador}`,
    apellidos_completo_cliente: 'QA EXISTENTE',
    telefono_cliente: '+59170000009',
  });

  const contratoVigente = await insertar('contratooperacion', 'id_contrato_operacion', {
    id_propiedad: propiedades.paraContrato.id_propiedad,
    id_cliente: clienteExistente.id_cliente,
    id_usuario_colocador: usuarios.asesor.id_usuario,
    tipo_operacion_contrato: 'venta',
    modalidad_pago_contrato: 'contado',
    numero_cuotas_contrato: 1,
    precio_cierre_contrato: 118000,
    fecha_inicio_contrato: fechaLaPaz(),
  });
  await supabase.from('propiedad').update({ estado_propiedad: 'vendida' }).eq('id_propiedad', propiedades.paraContrato.id_propiedad);

  const datos = {
    marcador,
    contrasenia: CONTRASENIA_E2E,
    supabaseUrl: conexion.supabaseUrl,
    usuarios,
    propiedades,
    clienteExistente,
    contratoVigente,
    registro,
  };

  fs.mkdirSync(path.dirname(archivoSalida), { recursive: true });
  fs.writeFileSync(archivoSalida, JSON.stringify(datos, null, 2));
  return datos;
}

async function limpiarDatosE2E(archivoEntrada) {
  if (!fs.existsSync(archivoEntrada)) {
    return { eliminados: 0 };
  }
  const datos = JSON.parse(fs.readFileSync(archivoEntrada, 'utf8'));
  const { supabase } = crearClienteSupabase();
  const marcador = datos.marcador;
  const errores = [];

  const idsUsuarios = Object.values(datos.usuarios).map((usuario) => usuario.id_usuario);
  const propiedadesMarcadas = (
    await supabase
      .from('propiedad')
      .select('id_propiedad')
      .or(`titulo_propiedad.ilike.%${marcador}%,id_usuario_captador.in.(${idsUsuarios.join(',')}),id_usuario_colocador.in.(${idsUsuarios.join(',')})`)
  ).data ?? [];
  const idsPropiedades = propiedadesMarcadas.map((fila) => fila.id_propiedad);
  const clientesMarcados = (
    await supabase.from('cliente').select('id_cliente').or(`nombres_completo_cliente.ilike.%${marcador}%,apellidos_completo_cliente.ilike.%${marcador}%`)
  ).data ?? [];
  const idsClientes = clientesMarcados.map((fila) => fila.id_cliente);

  const eliminar = async (tabla, campo, ids) => {
    if (!ids.length) {
      return;
    }
    const { error } = await supabase.from(tabla).delete().in(campo, ids);
    if (error) {
      errores.push(`${tabla}: ${error.message}`);
    }
  };

  const contratos = (
    await supabase.from('contratooperacion').select('id_contrato_operacion').or(
      [idsPropiedades.length ? `id_propiedad.in.(${idsPropiedades.join(',')})` : null, idsClientes.length ? `id_cliente.in.(${idsClientes.join(',')})` : null, `id_usuario_colocador.in.(${idsUsuarios.join(',')})`]
        .filter(Boolean)
        .join(','),
    )
  ).data ?? [];
  const idsContratos = contratos.map((fila) => fila.id_contrato_operacion);

  const imagenes = idsPropiedades.length
    ? (await supabase.from('imagenpropiedad').select('nombre_bucket, ruta_archivo').in('id_propiedad', idsPropiedades)).data ?? []
    : [];
  const documentos = idsPropiedades.length
    ? (await supabase.from('documentopropiedad').select('nombre_bucket, ruta_archivo_documento').in('id_propiedad', idsPropiedades)).data ?? []
    : [];
  for (const archivo of [
    ...datos.registro.archivos,
    ...imagenes.map((fila) => ({ bucket: fila.nombre_bucket, ruta: fila.ruta_archivo })),
    ...documentos.map((fila) => ({ bucket: fila.nombre_bucket, ruta: fila.ruta_archivo_documento })),
  ]) {
    await supabase.storage.from(archivo.bucket).remove([archivo.ruta]);
  }

  await eliminar('pago', 'id_contrato_operacion', idsContratos);
  await eliminar('contratooperacion', 'id_contrato_operacion', idsContratos);
  await eliminar('citavisita', 'id_propiedad', idsPropiedades);
  await eliminar('citavisita', 'id_usuario_asesor', idsUsuarios);
  await eliminar('citavisita', 'id_cliente', idsClientes);
  await eliminar('propiedad', 'id_propiedad', idsPropiedades);

  const direcciones = (await supabase.from('direccion').select('id_direccion').ilike('calle_direccion', `%${marcador}%`)).data ?? [];
  const propietarios = (await supabase.from('propietario').select('id_propietario').ilike('nombres_completo_propietario', `%${marcador}%`)).data ?? [];
  await eliminar('direccion', 'id_direccion', direcciones.map((fila) => fila.id_direccion));
  await eliminar('propietario', 'id_propietario', propietarios.map((fila) => fila.id_propietario));
  await eliminar('cliente', 'id_cliente', idsClientes);
  await eliminar('cliente', 'id_usuario_registrador', idsUsuarios);

  const empleadosMarcados = (await supabase.from('empleado').select('id_empleado').ilike('nombres_completo_empleado', `%${marcador}%`)).data ?? [];
  const idsEmpleados = empleadosMarcados.map((fila) => fila.id_empleado);
  const usuariosDeEmpleados = idsEmpleados.length
    ? (await supabase.from('usuario').select('id_usuario').in('id_empleado', idsEmpleados)).data ?? []
    : [];
  await eliminar('usuario', 'id_usuario', [...new Set([...idsUsuarios, ...usuariosDeEmpleados.map((fila) => fila.id_usuario)])]);
  await eliminar('empleado', 'id_empleado', idsEmpleados);

  const rolesMarcados = (await supabase.from('rol').select('id_rol').ilike('nombre_rol', `%${marcador}%`)).data ?? [];
  await eliminar('rol', 'id_rol', rolesMarcados.map((fila) => fila.id_rol));

  fs.rmSync(archivoEntrada, { force: true });
  if (errores.length) {
    throw new Error(`Limpieza E2E incompleta: ${errores.join(' | ')}`);
  }
  return { eliminados: idsPropiedades.length + idsClientes.length + idsEmpleados.length };
}

module.exports = { CONTRASENIA_E2E, limpiarDatosE2E, prepararDatosE2E };

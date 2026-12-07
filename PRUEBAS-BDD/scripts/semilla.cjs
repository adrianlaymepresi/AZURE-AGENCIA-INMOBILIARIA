'use strict';

const fs = require('fs');
const path = require('path');
const { randomInt } = require('crypto');
const { guardarAtomico } = require('./manifiestos.cjs');
const { BUCKETS_QA, RAIZ_BACKEND, asegurarBucketsQa, obtenerConexionQa } = require('../../WEBADMIN/backend/test/soporte/qa/entorno-qa.cjs');

const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [RAIZ_BACKEND] }));
const bcrypt = require(require.resolve('bcryptjs', { paths: [RAIZ_BACKEND] }));

const CONTRASENIA_E2E = require('crypto').randomBytes(24).toString('base64url') + 'aA1!';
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

async function prepararDatosE2E(archivoSalida, { soloUsuarios = false, agregarEmpleado = false, direccionCompleta = false, contratoEnCuotas = false } = {}) {
  const { conexion, supabase } = crearClienteSupabase();
  // Los buckets deben existir; el adaptador QA los comprueba sin crearlos.

  const marcador = `QA${letras(6)}`;
  const registro = { marcador, recursos: [], archivos: [] };
  const guardar = () => guardarAtomico(archivoSalida + '.journal', registro);
  guardar();
  let ci = randomInt(20_000_000, 70_000_000);

  const insertar = async (tabla, campoId, fila) => {
    const id = require('crypto').randomUUID();
    registro.recursos.push({ tabla, campoId, id });
    guardar();
    const { data, error } = await supabase.from(tabla).insert({ ...fila, [campoId]: id }).select('*').single();
    if (error) {
      throw new Error(`Semilla E2E fallida en ${tabla}: ${error.message}`);
    }
    // El UUID se registra antes de escribir.
    return data;
  };

  const roles = {};
  for (const nombre of ['ADMINISTRADOR', 'BROKER', 'SECRETARIA', 'ASESOR']) {
    const existente = await supabase.from('rol').select('id_rol,es_activo_rol').eq('nombre_rol', nombre).single();
    if (existente.error || !existente.data.es_activo_rol) throw new Error('Falta rol base activo: ' + nombre);
    roles[nombre] = existente.data.id_rol;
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
      correo: empleado.correo_electronico_empleado,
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

  if (soloUsuarios) {
    let empleadoSinUsuario;
    if (agregarEmpleado) {
      ci += 13;
      empleadoSinUsuario = await insertar('empleado', 'id_empleado', {
        ci_empleado: String(ci), nombres_completo_empleado: `LUCIA ${marcador}`,
        apellidos_completo_empleado: 'ROJAS', correo_electronico_empleado: `bdd.${ci}@legacy-prime-qa.test`, sexo_empleado: '0',
      });
    }
    const datos = { marcador, usuarios, empleadoSinUsuario, contrasenia: CONTRASENIA_E2E, registro };
    fs.writeFileSync(archivoSalida, JSON.stringify(datos, null, 2));
    return datos;
  }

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
        registro.archivos.push({ bucket: BUCKETS_QA.imagenes.nombre, ruta });
        guardar();
        const carga = await supabase.storage.from(BUCKETS_QA.imagenes.nombre).upload(ruta, PNG_MINIMO, { contentType: 'image/png', upsert: false });
        if (carga.error) throw carga.error;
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
      sinCoordenadas: !direccionCompleta,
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
    modalidad_pago_contrato: contratoEnCuotas ? 'cuotas' : 'contado',
    numero_cuotas_contrato: contratoEnCuotas ? 12 : 1,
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

module.exports = { prepararDatosE2E };

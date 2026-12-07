import { jest } from '@jest/globals';
import {
  clienteActivoPrueba,
  contratoConCuotasPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  fechaLaPazDesdeAhora,
  idsPrueba,
  propiedadDisponiblePrueba,
  visitaPrueba,
} from './datos-prueba';

type FuncionMock = (...argumentos: any[]) => any;

export const idsE2E = {
  direccion: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  propietario: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  imagen: '12121212-1212-4121-8121-121212121212',
  documento: '23232323-2323-4232-8232-232323232323',
};

export function crearMockE2E<T extends string>(metodos: T[]) {
  const mock = {} as Record<T, any>;

  metodos.forEach((metodo) => {
    mock[metodo] = jest.fn<FuncionMock>();
  });

  return mock;
}

export function crearPaginaE2E<T>(registros: T[]) {
  return {
    registros,
    paginacion: {
      pagina: 1,
      limite: 10,
      totalRegistros: registros.length,
      totalPaginas: registros.length === 0 ? 0 : 1,
      tieneAnterior: false,
      tieneSiguiente: false,
    },
  };
}

export function rolRegistroE2E(nombreRol = 'ASESOR') {
  return {
    id_rol: nombreRol === 'ADMINISTRADOR' ? 1 : nombreRol === 'BROKER' ? 2 : 4,
    nombre_rol: nombreRol,
    descripcion_rol: 'Rol de prueba',
    es_activo_rol: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function empleadoRegistroE2E(sobreescritura: Record<string, any> = {}) {
  return {
    id_empleado: idsPrueba.empleadoAsesor,
    ci_empleado: '20202020',
    nombres_completo_empleado: 'ASESOR',
    apellidos_completo_empleado: 'PRUEBA',
    correo_electronico_empleado: 'asesor@agencia.com',
    telefono_empleado: '+59170000000',
    fecha_nacimiento_empleado: '1990-05-10',
    es_activo_empleado: true,
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...sobreescritura,
  };
}

export function usuarioRegistroE2E(sobreescritura: Record<string, any> = {}) {
  return {
    id_usuario: idsPrueba.usuarioAsesor,
    id_empleado: idsPrueba.empleadoAsesor,
    id_rol: 4,
    nombre_usuario: 'ASESORPRUEBA20202020',
    contrasenia_usuario: 'hash-no-debe-salir',
    es_activo_usuario: true,
    deleted_at: null,
    empleado: empleadoRegistroE2E(),
    rol: rolRegistroE2E('ASESOR'),
    ...sobreescritura,
  };
}

export function usuarioRelacionesE2E(
  nombreRol = 'ASESOR',
  sobreescritura: Record<string, any> = {},
) {
  return usuarioRegistroE2E({
    id_rol: nombreRol === 'ADMINISTRADOR' ? 1 : nombreRol === 'BROKER' ? 2 : 4,
    rol: rolRegistroE2E(nombreRol),
    ...sobreescritura,
  });
}

export function direccionRegistroE2E() {
  return {
    id_direccion: idsE2E.direccion,
    departamento_direccion: 'CHUQUISACA',
    ciudad_direccion: 'Sucre',
    zona_direccion: 'Centro',
    calle_direccion: 'Calle prueba 123',
    latitud_direccion: -19.0473,
    longitud_direccion: -65.2592,
  };
}

export function crearEmpleadoPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    ci_empleado: '20202020',
    nombres_completo_empleado: 'ASESOR',
    apellidos_completo_empleado: 'PRUEBA',
    correo_electronico_empleado: 'asesor@agencia.com',
    fecha_nacimiento_empleado: '1990-05-10',
    telefono_empleado: '+59170000000',
    ...sobreescritura,
  };
}

export function crearUsuarioPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    ci_empleado: '20202020',
    id_rol: 4,
    nombre_usuario: 'ASESORPRUEBA20202020',
    contrasenia_usuario: 'Asesor20202020*',
    ...sobreescritura,
  };
}

export function crearDireccionPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    departamento_direccion: 'CHUQUISACA',
    ciudad_direccion: 'Sucre',
    zona_direccion: 'Centro',
    calle_direccion: 'Calle prueba 123',
    latitud_direccion: -19.0473,
    longitud_direccion: -65.2592,
    ...sobreescritura,
  };
}

export function crearPropiedadPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    id_direccion: idsE2E.direccion,
    id_propietario: idsE2E.propietario,
    codigo_catastral_propiedad: 'CAT-100',
    titulo_propiedad: 'Casa familiar de prueba',
    descripcion_propiedad: 'Casa lista para pruebas e2e',
    precio_publicado_propiedad: 120000,
    superficie_propiedad: 180,
    tipo_operacion_propiedad: 'venta',
    id_usuario_captador: idsPrueba.usuarioOtroAsesor,
    id_usuario_colocador: idsPrueba.usuarioAsesor,
    fecha_captacion_propiedad: fechaHoyLaPazPrueba(),
    porcentaje_captacion_propiedad: 5,
    porcentaje_colocacion_propiedad: 5,
    porcentaje_ganancia_empresa_propiedad: 20,
    ...sobreescritura,
  };
}

export function crearDetallePayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    num_dormitorios: 3,
    num_banos: 2,
    num_ambientes: 5,
    num_pisos: 2,
    piso_propiedad: '0',
    numero_unidad_propiedad: 'A',
    capacidad_estacionamiento: 1,
    superficie_construida: 120,
    tiene_jardin: true,
    tiene_garaje: true,
    estado_construccion: 'bueno',
    ...sobreescritura,
  };
}

export function crearContratoPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    id_propiedad: idsPrueba.propiedad,
    id_cliente: idsPrueba.cliente,
    modalidad_pago_contrato: 'contado',
    precio_cierre_contrato: 120000,
    fecha_inicio_contrato: fechaHoyLaPazPrueba(),
    observaciones_contrato: 'Contrato de prueba',
    ...sobreescritura,
  };
}

export function crearVisitaPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    id_propiedad: idsPrueba.propiedad,
    id_cliente: idsPrueba.cliente,
    id_usuario_asesor: idsPrueba.usuarioAsesor,
    fecha_cita: fechaLaPazDesdeAhora(3),
    hora_inicio_cita: '10:00',
    duracion_minutos_cita: 180,
    lugar_encuentro_cita: 'Recepcion principal',
    estado_cita: 'pendiente',
    ...sobreescritura,
  };
}

export function crearVisitaMovilPayloadE2E(
  sobreescritura: Record<string, any> = {},
) {
  const {
    id_usuario_asesor: idUsuarioAsesor,
    estado_cita: estadoCita,
    ...base
  } = crearVisitaPayloadE2E();
  void idUsuarioAsesor;
  void estadoCita;

  return {
    ...base,
    ...sobreescritura,
  };
}

export function imagenRegistroE2E(sobreescritura: Record<string, any> = {}) {
  return {
    id_imagen: idsE2E.imagen,
    id_propiedad: idsPrueba.propiedad,
    nombre_bucket: 'imagenes-propiedades',
    ruta_archivo: 'propiedades/imagen.webp',
    url_imagen: 'https://storage.test/imagen.webp',
    descripcion_imagen: 'Portada',
    es_portada_imagen: true,
    orden_imagen: 0,
    tipo_mime_imagen: 'image/webp',
    tamano_bytes_imagen: 120 * 1024,
    ...sobreescritura,
  };
}

export function documentoRegistroE2E(sobreescritura: Record<string, any> = {}) {
  return {
    id_documento: idsE2E.documento,
    id_propiedad: idsPrueba.propiedad,
    nombre_archivo_original: 'documento',
    tipo_documento: 'contrato',
    nombre_bucket: 'documentos-propiedades',
    ruta_archivo_documento: 'propiedades/documento.pdf',
    url_publica_documento: 'https://storage.test/documento.pdf',
    tipo_mime_documento: 'application/pdf',
    tamano_bytes_documento: 200 * 1024,
    observaciones_documento: null,
    fecha_subida_documento: new Date().toISOString(),
    ...sobreescritura,
  };
}

export function configuracionSistemaE2E(
  sobreescritura: Record<string, any> = {},
) {
  return {
    tipo_cambio_usd_bob: 7,
    updated_at: new Date().toISOString(),
    ...sobreescritura,
  };
}

export function contratoVigenteConCuotasE2E() {
  return contratoConCuotasPrueba({
    fecha_inicio_contrato: fechaHoyLaPazPrueba(),
    fecha_fin_contrato: fechaHoyLaPazPrueba(),
  });
}

export const datosBaseE2E = {
  cliente: clienteActivoPrueba,
  contrato: contratoPrueba,
  propiedad: propiedadDisponiblePrueba,
  visita: visitaPrueba,
};

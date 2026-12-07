import { ApiError, ErrorCampo } from '@/src/types/api.types';

const ETIQUETAS_CAMPOS: Record<string, string> = {
  ci_empleado: 'CI empleado',
  ci_cliente: 'CI cliente',
  ci_propietario: 'CI propietario',
  nombre_rol: 'Nombre del rol',
  descripcion_rol: 'Descripcion del rol',
  correo_electronico_empleado: 'Correo empleado',
  correo_electronico_cliente: 'Correo cliente',
  correo_electronico_propietario: 'Correo propietario',
  nombres_completo_empleado: 'Nombres del empleado',
  apellidos_completo_empleado: 'Apellidos del empleado',
  nombres_completo_cliente: 'Nombres del cliente',
  apellidos_completo_cliente: 'Apellidos del cliente',
  nombres_completo_propietario: 'Nombres del propietario',
  apellidos_completo_propietario: 'Apellidos del propietario',
  id_rol: 'Rol',
  nombre_usuario: 'Usuario',
  contrasenia_usuario: 'Contraseña',
  url_foto_usuario: 'Foto de perfil',
  tipo_mime_foto_usuario: 'Tipo de foto',
  tamano_bytes_foto_usuario: 'Peso de la foto',
  fecha_actualizacion_foto_usuario: 'Actualizacion de la foto',
  departamento_direccion: 'Departamento',
  ciudad_direccion: 'Ciudad',
  zona_direccion: 'Zona',
  calle_direccion: 'Calle o referencia',
  latitud_direccion: 'Latitud',
  longitud_direccion: 'Longitud',
  codigo_catastral_propiedad: 'Codigo catastral',
  titulo_propiedad: 'Titulo',
  descripcion_propiedad: 'Descripcion',
  precio_publicado_propiedad: 'Precio publicado',
  superficie_propiedad: 'Superficie del terreno',
  tipo_operacion_propiedad: 'Tipo de operacion',
  estado_propiedad: 'Estado de la propiedad',
  fecha_captacion_propiedad: 'Fecha de captacion',
  fecha_publicacion_propiedad: 'Fecha de publicacion',
  porcentaje_captacion_propiedad: 'Porcentaje de captacion',
  porcentaje_colocacion_propiedad: 'Porcentaje de colocacion',
  porcentaje_ganancia_empresa_propiedad: 'Porcentaje de ganancia de la empresa',
  id_direccion: 'Direccion',
  id_propietario: 'Propietario',
  id_usuario_captador: 'Usuario captador',
  id_usuario_colocador: 'Usuario colocador',
  num_dormitorios: 'Numero de dormitorios',
  num_banos: 'Numero de banos',
  num_ambientes: 'Numero de ambientes',
  num_pisos: 'Numero de pisos',
  piso_propiedad: 'Piso o ubicacion interna',
  numero_unidad_propiedad: 'Numero de unidad',
  capacidad_estacionamiento: 'Capacidad de estacionamiento',
  superficie_construida: 'Superficie construida',
  antiguedad_anios: 'Antiguedad',
  estado_construccion: 'Estado de construccion',
  archivo: 'Archivo',
  descripcion_imagen: 'Descripcion de la imagen',
  es_portada_imagen: 'Portada',
  orden_imagen: 'Orden de imagen',
  tipo_mime_imagen: 'Tipo de imagen',
  tamano_bytes_imagen: 'Peso de la imagen',
  id_imagen: 'Imagen',
  nombre_archivo_original: 'Nombre del documento',
  tipo_documento: 'Tipo de documento',
  ruta_archivo_documento: 'Ruta del documento',
  url_publica_documento: 'URL del documento',
  tipo_mime_documento: 'Tipo de documento',
  tamano_bytes_documento: 'Peso del documento',
  observaciones_documento: 'Observaciones del documento',
  fecha_subida_documento: 'Fecha de subida',
  id_documento: 'Documento',
  id_cita: 'Cita',
  id_usuario_asesor: 'Usuario asesor',
  fecha_cita: 'Fecha de la cita',
  hora_inicio_cita: 'Hora de inicio',
  fecha_inicio_cita: 'Fecha de inicio',
  fecha_fin_cita: 'Fecha de fin',
  duracion_minutos_cita: 'Duracion de la cita',
  lugar_encuentro_cita: 'Lugar de encuentro',
  estado_cita: 'Estado de la cita',
  nota_cita: 'Nota de la cita',
  motivo_cancelacion_cita: 'Motivo de cancelacion',
  observacion_resultado_cita: 'Observacion del resultado',
  recordatorio_minutos_cita: 'Recordatorio',
  es_activo_cita: 'Registro activo de la cita',
  id_contrato_operacion: 'Contrato',
  modalidad_pago_contrato: 'Modalidad de pago',
  numero_cuotas_contrato: 'Numero de cuotas',
  precio_cierre_contrato: 'Precio de cierre',
  fecha_inicio_contrato: 'Fecha de inicio del contrato',
  fecha_fin_contrato: 'Fecha de fin del contrato',
  fecha_cierre_contrato: 'Fecha de cierre del contrato',
  estado_contrato: 'Estado del contrato',
  observaciones_contrato: 'Observaciones del contrato',
  id_pago: 'Pago',
  numero_cuota_pago: 'Numero de cuota',
  monto_pago: 'Monto del pago',
  fecha_programada_pago: 'Fecha programada del pago',
  fecha_realizada_pago: 'Fecha realizada del pago',
  estado_pago: 'Estado del pago',
  observaciones_pago: 'Observaciones del pago',
  valor: 'Valor configurado',
};

function esErrorCampo(valor: unknown): valor is ErrorCampo {
  if (!valor || typeof valor !== 'object') {
    return false;
  }

  const posibleError = valor as Record<string, unknown>;

  return (
    typeof posibleError.campo === 'string' &&
    Array.isArray(posibleError.mensajes) &&
    posibleError.mensajes.every((mensaje) => typeof mensaje === 'string')
  );
}

export function obtenerMensajeError(
  error: unknown,
  mensajeDefecto: string,
) {
  return error instanceof Error ? error.message : mensajeDefecto;
}

export function obtenerErroresCampo(error: unknown) {
  if (!(error instanceof ApiError) || !Array.isArray(error.errores)) {
    return [];
  }

  return error.errores.filter(esErrorCampo);
}

function capitalizarTexto(valor: string) {
  return valor.charAt(0).toUpperCase() + valor.slice(1);
}

export function formatearCampoError(campo: string) {
  const partes = campo.split('.');

  return partes
    .map((parte) => {
      const etiqueta = ETIQUETAS_CAMPOS[parte];

      if (etiqueta) {
        return etiqueta;
      }

      return capitalizarTexto(parte.replace(/_/g, ' '));
    })
    .join(' / ');
}

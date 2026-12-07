import type { UsuarioJwt } from '../../src/common/interfaces/usuario-jwt.interface';
import { convertirFechaHoraLaPazAUTC } from '../../src/common/utils/fechas.util';
import type { UsuarioAutenticacion } from '../../src/modules/auth/interfaces/sesion-activa.interface';
import type {
  ContratoOperacionRegistro,
  EstadoContrato,
  EstadoPago,
  ModalidadPagoContrato,
  PagoRegistro,
} from '../../src/modules/pagos/interfaces/pago.interface';
import type { TipoOperacionPropiedad } from '../../src/modules/propiedades/interfaces/propiedad.interface';
import type {
  EstadoCita,
  OpcionDisponibilidadVisita,
  VisitaRegistro,
} from '../../src/modules/visitas/interfaces/visita.interface';

export const idsPrueba = {
  empleadoAdmin: '11111111-1111-4111-8111-111111111111',
  empleadoAsesor: '22222222-2222-4222-8222-222222222222',
  usuarioAdmin: '33333333-3333-4333-8333-333333333333',
  usuarioBroker: '44444444-4444-4444-8444-444444444444',
  usuarioAsesor: '55555555-5555-4555-8555-555555555555',
  usuarioOtroAsesor: '66666666-6666-4666-8666-666666666666',
  propiedad: '77777777-7777-4777-8777-777777777777',
  cliente: '88888888-8888-4888-8888-888888888888',
  contrato: '99999999-9999-4999-8999-999999999999',
  pago: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  pagoDos: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  cita: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
};

export function fechaLaPazDesdeAhora(dias: number) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(Date.now() + dias * 24 * 60 * 60 * 1000));
  const valorPorTipo = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  return `${valorPorTipo.year}-${valorPorTipo.month}-${valorPorTipo.day}`;
}

export function fechaHoyLaPazPrueba() {
  return fechaLaPazDesdeAhora(0);
}

export function usuarioJwtPrueba(
  rol: 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR' = 'ASESOR',
  idUsuario = rol === 'ASESOR'
    ? idsPrueba.usuarioAsesor
    : idsPrueba.usuarioAdmin,
): UsuarioJwt {
  const ahoraSegundos = Math.floor(Date.now() / 1000);

  return {
    sub: idUsuario,
    id_usuario: idUsuario,
    id_empleado:
      rol === 'ASESOR' ? idsPrueba.empleadoAsesor : idsPrueba.empleadoAdmin,
    nombre_usuario: rol === 'ASESOR' ? 'ASESORPRUEBA' : 'ADMINPRUEBA',
    id_rol:
      rol === 'ADMINISTRADOR'
        ? 1
        : rol === 'BROKER'
          ? 2
          : rol === 'SECRETARIA'
            ? 3
            : 4,
    nombre_rol: rol,
    iat: ahoraSegundos,
    exp: ahoraSegundos + 1800,
  };
}

export function usuarioAutenticacionPrueba(
  rol: 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR' = 'ASESOR',
  sobreescritura: Partial<UsuarioAutenticacion> = {},
): UsuarioAutenticacion {
  const idUsuario =
    sobreescritura.id_usuario ??
    (rol === 'ASESOR' ? idsPrueba.usuarioAsesor : idsPrueba.usuarioAdmin);

  return {
    id_usuario: idUsuario,
    id_rol:
      rol === 'ADMINISTRADOR'
        ? 1
        : rol === 'BROKER'
          ? 2
          : rol === 'SECRETARIA'
            ? 3
            : 4,
    nombre_usuario: rol === 'ASESOR' ? 'ASESORPRUEBA' : 'ADMINPRUEBA',
    contrasenia_usuario: 'hash-no-debe-salir',
    ultima_sesion_usuario: null,
    nombre_bucket_foto_usuario: null,
    ruta_foto_usuario: null,
    url_foto_usuario: null,
    tipo_mime_foto_usuario: null,
    tamano_bytes_foto_usuario: null,
    fecha_actualizacion_foto_usuario: null,
    es_activo_usuario: true,
    deleted_at: null,
    empleado: {
      id_empleado:
        rol === 'ASESOR' ? idsPrueba.empleadoAsesor : idsPrueba.empleadoAdmin,
      ci_empleado: rol === 'ASESOR' ? '20202020' : '10101010',
      nombres_completo_empleado: rol === 'ASESOR' ? 'ASESOR' : 'ADMIN',
      apellidos_completo_empleado: 'PRUEBA',
      correo_electronico_empleado: 'prueba@agencia.com',
      telefono_empleado: '59170000000',
      es_activo_empleado: true,
      deleted_at: null,
    },
    rol: {
      id_rol:
        rol === 'ADMINISTRADOR'
          ? 1
          : rol === 'BROKER'
            ? 2
            : rol === 'SECRETARIA'
              ? 3
              : 4,
      nombre_rol: rol,
      descripcion_rol: null,
      es_activo_rol: true,
    },
    ...sobreescritura,
  };
}

export function asesorDisponiblePrueba(idUsuario = idsPrueba.usuarioAsesor) {
  return {
    id_usuario: idUsuario,
    nombre_usuario: 'ASESORPRUEBA',
    es_activo_usuario: true,
    deleted_at: null,
    rol: {
      nombre_rol: 'ASESOR',
    },
  };
}

export function clienteActivoPrueba() {
  return {
    id_cliente: idsPrueba.cliente,
    ci_cliente: '1234567',
    nombres_completo_cliente: 'CLIENTE',
    apellidos_completo_cliente: 'PRUEBA',
    telefono_cliente: '59170000000',
    correo_electronico_cliente: 'cliente@agencia.com',
    es_activo_cliente: true,
  };
}

export function propiedadDisponiblePrueba(
  sobreescritura: Record<string, unknown> = {},
) {
  return {
    id_propiedad: idsPrueba.propiedad,
    codigo_publico_propiedad: 'VENTA-1',
    codigo_catastral_propiedad: null,
    titulo_propiedad: 'Casa de prueba',
    precio_publicado_propiedad: 120000,
    superficie_propiedad: 180,
    tipo_operacion_propiedad: 'venta' as TipoOperacionPropiedad,
    estado_propiedad: 'disponible',
    es_activo_propiedad: true,
    id_usuario_captador: idsPrueba.usuarioOtroAsesor,
    id_usuario_colocador: idsPrueba.usuarioAsesor,
    fecha_cierre_propiedad: null,
    direccion: {
      id_direccion: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      departamento_direccion: 'CHUQUISACA',
      ciudad_direccion: 'Sucre',
      zona_direccion: 'Centro',
      calle_direccion: 'Calle prueba 123',
      latitud_direccion: -19.0473,
      longitud_direccion: -65.2592,
    },
    colocador: {
      id_usuario: idsPrueba.usuarioAsesor,
      nombre_usuario: 'ASESORPRUEBA',
      empleado: {
        ci_empleado: '20202020',
        nombres_completo_empleado: 'ASESOR',
        apellidos_completo_empleado: 'PRUEBA',
      },
      rol: {
        nombre_rol: 'ASESOR',
      },
    },
    ...sobreescritura,
  };
}

export function contratoPrueba(
  sobreescritura: Partial<ContratoOperacionRegistro> = {},
): ContratoOperacionRegistro {
  return {
    id_contrato_operacion: idsPrueba.contrato,
    id_propiedad: idsPrueba.propiedad,
    id_cliente: idsPrueba.cliente,
    id_usuario_colocador: idsPrueba.usuarioAsesor,
    tipo_operacion_contrato: 'venta',
    modalidad_pago_contrato: 'contado',
    numero_cuotas_contrato: 1,
    precio_cierre_contrato: 120000,
    fecha_inicio_contrato: fechaHoyLaPazPrueba(),
    fecha_fin_contrato: fechaHoyLaPazPrueba(),
    fecha_cierre_contrato: null,
    estado_contrato: 'vigente',
    observaciones_contrato: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    propiedad: propiedadDisponiblePrueba(),
    cliente: clienteActivoPrueba(),
    colocador: propiedadDisponiblePrueba().colocador,
    ...sobreescritura,
  };
}

export function contratoConCuotasPrueba(
  sobreescritura: Partial<ContratoOperacionRegistro> = {},
) {
  return contratoPrueba({
    modalidad_pago_contrato: 'cuotas' as ModalidadPagoContrato,
    numero_cuotas_contrato: 12,
    fecha_inicio_contrato: '2025-01-01',
    fecha_fin_contrato: '2026-01-01',
    estado_contrato: 'vigente' as EstadoContrato,
    ...sobreescritura,
  });
}

export function pagoPrueba(
  sobreescritura: Partial<PagoRegistro> = {},
): PagoRegistro {
  return {
    id_pago: idsPrueba.pago,
    id_contrato_operacion: idsPrueba.contrato,
    numero_cuota_pago: 1,
    monto_pago: 120000,
    fecha_programada_pago: fechaHoyLaPazPrueba(),
    fecha_realizada_pago: null,
    estado_pago: 'pendiente',
    observaciones_pago: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...sobreescritura,
  };
}

export function pagosPagadosPrueba(cantidad: number) {
  return Array.from({ length: cantidad }, (_, indice) =>
    pagoPrueba({
      id_pago: `${String(indice + 1).padStart(8, '0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      numero_cuota_pago: indice + 1,
      monto_pago: 1000,
      fecha_programada_pago: '2025-01-01',
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
      estado_pago: 'pagado' as EstadoPago,
    }),
  );
}

export function visitaPrueba(
  sobreescritura: Partial<VisitaRegistro> = {},
): VisitaRegistro {
  const fechaCita = fechaLaPazDesdeAhora(3);
  const fechaInicio = convertirFechaHoraLaPazAUTC(fechaCita, '10:00');
  const fechaFin = convertirFechaHoraLaPazAUTC(fechaCita, '13:00');

  return {
    id_cita: idsPrueba.cita,
    id_propiedad: idsPrueba.propiedad,
    id_cliente: idsPrueba.cliente,
    id_usuario_asesor: idsPrueba.usuarioAsesor,
    fecha_inicio_cita: fechaInicio,
    fecha_fin_cita: fechaFin,
    duracion_minutos_cita: 180,
    lugar_encuentro_cita: 'Recepcion principal',
    estado_cita: 'pendiente',
    nota_cita: null,
    motivo_cancelacion_cita: null,
    observacion_resultado_cita: null,
    recordatorio_minutos_cita: 30,
    es_activo_cita: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    propiedad: propiedadDisponiblePrueba(),
    cliente: clienteActivoPrueba(),
    asesor: asesorDisponiblePrueba(),
    ...sobreescritura,
  };
}

export function cruceVisitaPrueba(
  sobreescritura: Partial<OpcionDisponibilidadVisita> = {},
): OpcionDisponibilidadVisita {
  const fechaCita = fechaLaPazDesdeAhora(3);

  return {
    id_cita: idsPrueba.cita,
    id_propiedad: idsPrueba.propiedad,
    id_usuario_asesor: idsPrueba.usuarioAsesor,
    fecha_inicio_cita: convertirFechaHoraLaPazAUTC(fechaCita, '10:00'),
    fecha_fin_cita: convertirFechaHoraLaPazAUTC(fechaCita, '13:00'),
    estado_cita: 'confirmada' as EstadoCita,
    propiedad: {
      id_propiedad: idsPrueba.propiedad,
      codigo_publico_propiedad: 'VENTA-1',
      titulo_propiedad: 'Casa de prueba',
    },
    ...sobreescritura,
  };
}

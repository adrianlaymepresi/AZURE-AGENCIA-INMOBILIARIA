import { CARACTERISTICAS_BOOLEANAS_PROPIEDAD } from '@/src/lib/constants/propiedades';
import { limpiarTexto, normalizarDecimalNoNegativo } from '@/src/lib/utils/formularios';
import {
  DetallePropiedad,
  DireccionPropiedad,
  EstadoPropiedad,
  Propiedad,
  PropietarioPropiedad,
  TipoOperacionPropiedad,
  UsuarioPropiedad,
} from '@/src/types/propiedades.types';

export function normalizarCodigoCatastral(valor: string, maximo = 50) {
  return limpiarTexto(
    valor
      .toLocaleUpperCase('es-BO')
      .replace(/[^A-Z0-9./\-_ ]/g, '')
      .replace(/\s+/g, ' ')
      .trimStart(),
    maximo,
  );
}

export function normalizarTextoUnidad(valor: string, maximo = 30) {
  return limpiarTexto(
    valor
      .toLocaleUpperCase('es-BO')
      .replace(/[^A-Z0-9./\-_ ]/g, '')
      .replace(/\s+/g, ' ')
      .trimStart(),
    maximo,
  );
}

export function normalizarTituloPropiedad(valor: string, maximo = 160) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarDescripcionPropiedad(valor: string, maximo = 1000) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarNumeroPropiedad(valor: string) {
  return normalizarDecimalNoNegativo(valor, 8);
}

export function formatearTipoOperacionPropiedad(
  valor: TipoOperacionPropiedad,
) {
  const etiquetas: Record<TipoOperacionPropiedad, string> = {
    venta: 'Venta',
    alquiler: 'Alquiler',
    anticretico: 'Anticretico',
  };

  return etiquetas[valor];
}

export function formatearEstadoPropiedad(valor: EstadoPropiedad) {
  const etiquetas: Record<EstadoPropiedad, string> = {
    disponible: 'Disponible',
    reservada: 'Reservada',
    vendida: 'Vendida',
    alquilada: 'Alquilada',
    anticretada: 'Anticretada',
    inactiva: 'Inactiva',
  };

  return etiquetas[valor];
}

export function construirResumenDireccion(
  direccion?: DireccionPropiedad | null,
) {
  if (!direccion) {
    return 'Sin direccion asignada';
  }

  return [
    direccion.departamento_direccion,
    direccion.ciudad_direccion,
    direccion.zona_direccion,
    direccion.calle_direccion,
  ]
    .filter(Boolean)
    .join(' / ');
}

export function construirResumenPropietario(
  propietario?: PropietarioPropiedad | null,
) {
  if (!propietario) {
    return 'Sin propietario asignado';
  }

  return `${propietario.ci_propietario} - ${propietario.nombres_completo_propietario} ${propietario.apellidos_completo_propietario}`;
}

export function construirResumenUsuario(usuario?: UsuarioPropiedad | null) {
  if (!usuario) {
    return 'Sin asignar';
  }

  const nombreEmpleado = usuario.empleado
    ? `${usuario.empleado.ci_empleado} - ${usuario.empleado.nombres_completo_empleado} ${usuario.empleado.apellidos_completo_empleado}`
    : usuario.nombre_usuario;

  return `${usuario.nombre_usuario} / ${nombreEmpleado}`;
}

export function obtenerCaracteristicasDisponibles(
  detalle?: DetallePropiedad | null,
) {
  if (!detalle) {
    return [];
  }

  return CARACTERISTICAS_BOOLEANAS_PROPIEDAD.filter(
    ({ campo }) => detalle[campo],
  ).map(({ etiqueta }) => etiqueta);
}

export function construirNombreArchivoPropiedad(propiedad: Propiedad) {
  const base = propiedad.codigo_publico_propiedad
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `propiedad-${base || 'registro'}`;
}

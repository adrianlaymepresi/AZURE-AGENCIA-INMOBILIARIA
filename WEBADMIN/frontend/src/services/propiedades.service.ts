import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarDetallePropiedadPayload,
  ActualizarPropiedadPayload,
  CrearDetallePropiedadPayload,
  CrearPropiedadPayload,
  Propiedad,
} from '@/src/types/propiedades.types';

export function listarPropiedades(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<Propiedad>>('/propiedades', {
    parametros,
  });
}

export function obtenerPropiedad(idPropiedad: string) {
  return solicitarApi<Propiedad>(`/propiedades/${idPropiedad}`);
}

export function buscarPropiedadesParaCopiar(codigo: string) {
  return solicitarApi<Propiedad[]>('/propiedades/copias', {
    parametros: { codigo },
  });
}

export function crearPropiedad(datos: CrearPropiedadPayload) {
  return solicitarApi<Propiedad, CrearPropiedadPayload>('/propiedades', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarPropiedad(
  idPropiedad: string,
  datos: ActualizarPropiedadPayload,
) {
  return solicitarApi<Propiedad, ActualizarPropiedadPayload>(
    `/propiedades/${idPropiedad}`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function crearDetallePropiedad(
  idPropiedad: string,
  datos: CrearDetallePropiedadPayload,
) {
  return solicitarApi<Propiedad, CrearDetallePropiedadPayload>(
    `/propiedades/${idPropiedad}/detalle`,
    {
      metodo: 'POST',
      cuerpo: datos,
    },
  );
}

export function actualizarDetallePropiedad(
  idPropiedad: string,
  datos: ActualizarDetallePropiedadPayload,
) {
  return solicitarApi<Propiedad, ActualizarDetallePropiedadPayload>(
    `/propiedades/${idPropiedad}/detalle`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function archivarPropiedad(idPropiedad: string) {
  return solicitarApi<Propiedad>(`/propiedades/${idPropiedad}/archivar`, {
    metodo: 'PATCH',
  });
}

export function reactivarPropiedad(idPropiedad: string) {
  return solicitarApi<Propiedad>(`/propiedades/${idPropiedad}/reactivar`, {
    metodo: 'PATCH',
  });
}

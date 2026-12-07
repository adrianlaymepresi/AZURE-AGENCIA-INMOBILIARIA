import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarImagenPropiedadPayload,
  CrearImagenPropiedadPayload,
  ImagenPropiedad,
  ReordenarImagenesPropiedadPayload,
} from '@/src/types/imagenes-propiedad.types';

function construirFormularioImagen(
  datos: CrearImagenPropiedadPayload | ActualizarImagenPropiedadPayload,
) {
  const formulario = new FormData();

  if ('archivo' in datos && datos.archivo) {
    formulario.append('archivo', datos.archivo);
  }

  if (datos.descripcion_imagen !== undefined) {
    formulario.append('descripcion_imagen', datos.descripcion_imagen);
  }

  return formulario;
}

export function listarImagenesPropiedad(
  idPropiedad: string,
  parametros: ParametrosPaginacion,
) {
  return solicitarApi<RespuestaPaginada<ImagenPropiedad>>(
    `/propiedades/${idPropiedad}/imagenes`,
    {
      parametros,
    },
  );
}

export function obtenerImagenPropiedad(idPropiedad: string, idImagen: string) {
  return solicitarApi<ImagenPropiedad>(
    `/propiedades/${idPropiedad}/imagenes/${idImagen}`,
  );
}

export function crearImagenPropiedad(
  idPropiedad: string,
  datos: CrearImagenPropiedadPayload,
) {
  return solicitarApi<ImagenPropiedad, FormData>(
    `/propiedades/${idPropiedad}/imagenes`,
    {
      metodo: 'POST',
      cuerpo: construirFormularioImagen(datos),
    },
  );
}

export function actualizarImagenPropiedad(
  idPropiedad: string,
  idImagen: string,
  datos: ActualizarImagenPropiedadPayload,
) {
  return solicitarApi<ImagenPropiedad, FormData>(
    `/propiedades/${idPropiedad}/imagenes/${idImagen}`,
    {
      metodo: 'PATCH',
      cuerpo: construirFormularioImagen(datos),
    },
  );
}

export function marcarImagenPortada(idPropiedad: string, idImagen: string) {
  return solicitarApi<ImagenPropiedad>(
    `/propiedades/${idPropiedad}/imagenes/${idImagen}/portada`,
    {
      metodo: 'PATCH',
    },
  );
}

export function reordenarImagenesPropiedad(
  idPropiedad: string,
  datos: ReordenarImagenesPropiedadPayload,
) {
  return solicitarApi<ImagenPropiedad[], ReordenarImagenesPropiedadPayload>(
    `/propiedades/${idPropiedad}/imagenes/reordenar`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function eliminarImagenPropiedad(idPropiedad: string, idImagen: string) {
  return solicitarApi<{ id_imagen: string }>(
    `/propiedades/${idPropiedad}/imagenes/${idImagen}`,
    {
      metodo: 'DELETE',
    },
  );
}


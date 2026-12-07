import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarDocumentoPropiedadPayload,
  CrearDocumentoPropiedadPayload,
  DescargaDocumentoPropiedad,
  DocumentoPropiedad,
} from '@/src/types/documentos-propiedad.types';

function construirFormularioDocumento(
  datos:
    | CrearDocumentoPropiedadPayload
    | ActualizarDocumentoPropiedadPayload,
) {
  const formulario = new FormData();

  if ('archivo' in datos && datos.archivo) {
    formulario.append('archivo', datos.archivo);
  }

  if (datos.nombre_archivo_original !== undefined) {
    formulario.append('nombre_archivo_original', datos.nombre_archivo_original);
  }

  if (datos.tipo_documento !== undefined) {
    formulario.append('tipo_documento', datos.tipo_documento);
  }

  if (datos.observaciones_documento !== undefined) {
    formulario.append(
      'observaciones_documento',
      datos.observaciones_documento,
    );
  }

  return formulario;
}

export function listarDocumentosPropiedad(
  idPropiedad: string,
  parametros: ParametrosPaginacion,
) {
  return solicitarApi<RespuestaPaginada<DocumentoPropiedad>>(
    `/propiedades/${idPropiedad}/documentos`,
    {
      parametros,
    },
  );
}

export function obtenerDocumentoPropiedad(
  idPropiedad: string,
  idDocumento: string,
) {
  return solicitarApi<DocumentoPropiedad>(
    `/propiedades/${idPropiedad}/documentos/${idDocumento}`,
  );
}

export function crearDocumentoPropiedad(
  idPropiedad: string,
  datos: CrearDocumentoPropiedadPayload,
) {
  return solicitarApi<DocumentoPropiedad, FormData>(
    `/propiedades/${idPropiedad}/documentos`,
    {
      metodo: 'POST',
      cuerpo: construirFormularioDocumento(datos),
    },
  );
}

export function actualizarDocumentoPropiedad(
  idPropiedad: string,
  idDocumento: string,
  datos: ActualizarDocumentoPropiedadPayload,
) {
  return solicitarApi<DocumentoPropiedad, FormData>(
    `/propiedades/${idPropiedad}/documentos/${idDocumento}`,
    {
      metodo: 'PATCH',
      cuerpo: construirFormularioDocumento(datos),
    },
  );
}

export function obtenerDescargaDocumentoPropiedad(
  idPropiedad: string,
  idDocumento: string,
) {
  return solicitarApi<DescargaDocumentoPropiedad>(
    `/propiedades/${idPropiedad}/documentos/${idDocumento}/descarga`,
  );
}

export function eliminarDocumentoPropiedad(
  idPropiedad: string,
  idDocumento: string,
) {
  return solicitarApi<{ id_documento: string }>(
    `/propiedades/${idPropiedad}/documentos/${idDocumento}`,
    {
      metodo: 'DELETE',
    },
  );
}

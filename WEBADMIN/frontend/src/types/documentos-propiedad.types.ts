export type TipoDocumentoPropiedad =
  | 'exclusividad'
  | 'contrato'
  | 'titulo'
  | 'plano'
  | 'otro';

export interface DocumentoPropiedad {
  id_documento: string;
  id_propiedad: string;
  nombre_archivo_original: string | null;
  tipo_documento: TipoDocumentoPropiedad;
  nombre_bucket: string;
  ruta_archivo_documento: string;
  url_publica_documento: string | null;
  tipo_mime_documento: string | null;
  tamano_bytes_documento: number | null;
  observaciones_documento: string | null;
  fecha_subida_documento: string;
  created_at: string;
  updated_at: string;
}

export interface CrearDocumentoPropiedadPayload {
  archivo: File;
  nombre_archivo_original: string;
  tipo_documento: TipoDocumentoPropiedad;
  observaciones_documento?: string;
}

export interface ActualizarDocumentoPropiedadPayload {
  archivo?: File | null;
  nombre_archivo_original?: string;
  tipo_documento?: TipoDocumentoPropiedad;
  observaciones_documento?: string;
}

export interface DescargaDocumentoPropiedad {
  url_descarga: string;
  nombre_descarga: string;
}


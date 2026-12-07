import { limpiarTexto } from '@/src/lib/utils/formularios';
import {
  DocumentoPropiedad,
  TipoDocumentoPropiedad,
} from '@/src/types/documentos-propiedad.types';

export const LIMITE_DOCUMENTO_MB = 5;
export const LIMITE_DOCUMENTO_BYTES = LIMITE_DOCUMENTO_MB * 1024 * 1024;
export const TIPOS_DOCUMENTO_ACEPTADOS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const ETIQUETAS_TIPO_DOCUMENTO: Record<TipoDocumentoPropiedad, string> = {
  exclusividad: 'Exclusividad',
  contrato: 'Contrato',
  titulo: 'Titulo',
  plano: 'Plano',
  otro: 'Otro',
};

export function formatearTipoDocumentoPropiedad(
  tipoDocumento: TipoDocumentoPropiedad,
) {
  return ETIQUETAS_TIPO_DOCUMENTO[tipoDocumento] ?? 'Otro';
}

export function obtenerNombreBaseDocumento(nombreArchivo: string) {
  const nombreLimpio = nombreArchivo.trim();
  const partes = nombreLimpio.split('.');

  if (partes.length <= 1) {
    return nombreLimpio;
  }

  partes.pop();
  return partes.join('.');
}

export function normalizarNombreDocumento(valor: string, maximo = 255) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarObservacionesDocumento(
  valor: string,
  maximo = 400,
) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function formatearTamanoDocumento(
  tamanoBytes: number | null | undefined,
) {
  if (!tamanoBytes || tamanoBytes <= 0) {
    return 'Sin dato';
  }

  if (tamanoBytes >= 1024 * 1024) {
    return `${(tamanoBytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return `${(tamanoBytes / 1024).toFixed(2)} KB`;
}

export function obtenerPesoBusquedaKb(tamanoBytes: number | null | undefined) {
  if (!tamanoBytes || tamanoBytes <= 0) {
    return 0;
  }

  return Math.floor(tamanoBytes / 1024);
}

export function obtenerExtensionDocumento(
  rutaArchivo: string,
  tipoMime?: string | null,
) {
  const coincidencia = rutaArchivo.match(/\.([a-z0-9]+)$/i);

  if (coincidencia?.[1]) {
    return coincidencia[1].toLowerCase();
  }

  const mapaMime: Record<string, string> = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      'docx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      'xlsx',
  };

  return mapaMime[tipoMime ?? ''] ?? 'bin';
}

export function construirNombreArchivoDocumento(
  propiedadCodigo: string,
  documento: DocumentoPropiedad,
) {
  const codigo = propiedadCodigo
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const nombreDocumento = (documento.nombre_archivo_original || 'documento')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `documento-${codigo || 'propiedad'}-${nombreDocumento || 'archivo'}`;
}

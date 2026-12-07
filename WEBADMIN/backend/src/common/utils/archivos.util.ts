import { ApiException } from '../exceptions/api.exception';
import { crearErrorCampo } from './validacion.util';

export interface ArchivoSubido {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export const LIMITE_IMAGEN_BYTES = 300 * 1024;
export const LIMITE_IMAGEN_PERFIL_MOVIL_BYTES = 1024 * 1024;
export const LIMITE_DOCUMENTO_BYTES = 5 * 1024 * 1024;
export const TIPOS_MIME_IMAGEN_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;
export const TIPOS_MIME_DOCUMENTO_PERMITIDOS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const;

const EXTENSIONES_POR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

export function validarArchivoImagen(
  archivo: ArchivoSubido | undefined,
  esObligatorio = true,
  limiteBytes = LIMITE_IMAGEN_BYTES,
) {
  if (!archivo) {
    if (!esObligatorio) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'Debes seleccionar una imagen para continuar',
      crearErrorCampo('archivo', 'Debes seleccionar una imagen para continuar'),
    );
  }

  if (!TIPOS_MIME_IMAGEN_PERMITIDOS.includes(archivo.mimetype as never)) {
    throw ApiException.solicitudInvalida(
      'El formato de la imagen no esta permitido',
      crearErrorCampo(
        'archivo',
        'Solo se permiten imagenes JPG, PNG, WEBP o AVIF',
      ),
    );
  }

  if (archivo.size > limiteBytes) {
    const limiteKb = Math.round(limiteBytes / 1024);
    throw ApiException.solicitudInvalida(
      `La imagen supera el limite de ${limiteKb} KB`,
      crearErrorCampo(
        'archivo',
        `La imagen supera el limite de ${limiteKb} KB permitido`,
      ),
    );
  }
}

export function validarArchivoDocumento(
  archivo: ArchivoSubido | undefined,
  esObligatorio = true,
) {
  if (!archivo) {
    if (!esObligatorio) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'Debes seleccionar un documento para continuar',
      crearErrorCampo(
        'archivo',
        'Debes seleccionar un documento antes de continuar',
      ),
    );
  }

  if (!TIPOS_MIME_DOCUMENTO_PERMITIDOS.includes(archivo.mimetype as never)) {
    throw ApiException.solicitudInvalida(
      'El formato del documento no esta permitido',
      crearErrorCampo(
        'archivo',
        'Solo se permiten archivos PDF, DOC, DOCX, XLS o XLSX',
      ),
    );
  }

  if (archivo.size > LIMITE_DOCUMENTO_BYTES) {
    throw ApiException.solicitudInvalida(
      'El documento supera el limite de 5 MB',
      crearErrorCampo(
        'archivo',
        'El documento supera el limite de 5 MB permitido',
      ),
    );
  }
}

export function obtenerExtensionArchivo(
  nombreOriginal: string,
  tipoMime: string,
) {
  const partes = nombreOriginal.split('.');
  const extensionOriginal = partes.length > 1 ? partes.pop() : '';
  const extensionNormalizada = extensionOriginal?.toLowerCase() ?? '';

  if (/^[a-z0-9]+$/.test(extensionNormalizada)) {
    return extensionNormalizada;
  }

  return EXTENSIONES_POR_MIME[tipoMime] ?? 'bin';
}

export function obtenerNombreArchivoSinExtension(nombreOriginal: string) {
  const partes = nombreOriginal.split('.');

  if (partes.length <= 1) {
    return nombreOriginal;
  }

  partes.pop();
  return partes.join('.');
}

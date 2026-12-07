import { limpiarTexto } from '@/src/lib/utils/formularios';
import { ImagenPropiedad } from '@/src/types/imagenes-propiedad.types';
export {
  LIMITE_IMAGEN_BYTES,
  LIMITE_IMAGEN_KB,
  TIPOS_IMAGEN_ACEPTADOS,
  formatearTamanoImagen,
} from './imagenes';

export function normalizarDescripcionImagen(valor: string, maximo = 200) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function obtenerPesoBusquedaKb(tamanoBytes: number | null | undefined) {
  if (!tamanoBytes || tamanoBytes <= 0) {
    return 0;
  }

  return Math.floor(tamanoBytes / 1024);
}

export function construirNombreArchivoImagen(
  propiedadCodigo: string,
  imagen: ImagenPropiedad,
) {
  const codigo = propiedadCodigo
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `imagen-${codigo || 'propiedad'}-${imagen.orden_imagen}`;
}

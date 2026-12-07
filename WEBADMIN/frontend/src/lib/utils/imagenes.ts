export const LIMITE_IMAGEN_KB = 300;
export const LIMITE_IMAGEN_BYTES = LIMITE_IMAGEN_KB * 1024;
export const TIPOS_IMAGEN_ACEPTADOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
];

export function formatearTamanoImagen(tamanoBytes: number | null | undefined) {
  if (!tamanoBytes || tamanoBytes <= 0) {
    return 'Sin dato';
  }

  return `${(tamanoBytes / 1024).toFixed(2)} KB`;
}

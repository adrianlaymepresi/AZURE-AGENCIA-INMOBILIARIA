type EntornoEntrada = Record<string, string | undefined>;

const variablesObligatorias = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_STORAGE_BUCKET_IMAGENES',
  'SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS',
  'SUPABASE_STORAGE_BUCKET_DOCUMENTOS',
  'SUPABASE_STORAGE_BUCKET_CONFIGURACIONES',
  'GOOGLE_MAPS_API_KEY',
];

export function validarEntorno(configuracion: EntornoEntrada) {
  const faltantes = variablesObligatorias.filter(
    (variable) => !configuracion[variable],
  );

  if (faltantes.length > 0) {
    throw new Error(
      `Faltan variables de entorno requeridas: ${faltantes.join(', ')}`,
    );
  }

  if (configuracion.JWT_ACCESS_SECRET === configuracion.JWT_REFRESH_SECRET) {
    throw new Error(
      'JWT_ACCESS_SECRET y JWT_REFRESH_SECRET deben ser diferentes',
    );
  }

  return configuracion;
}

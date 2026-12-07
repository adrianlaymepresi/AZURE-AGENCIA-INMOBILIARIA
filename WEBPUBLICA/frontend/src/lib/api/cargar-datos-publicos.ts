import 'server-only';

import { ApiError } from '@/types/api.types';

type ResultadoPublico<TDatos> =
  | { disponible: true; datos: TDatos }
  | { disponible: false; status: number };

// El fallo de una consulta se representa separado de una colección válida vacía.
export async function cargarDatosPublicos<TDatos>(
  consultar: () => Promise<TDatos>,
): Promise<ResultadoPublico<TDatos>> {
  try {
    return { disponible: true, datos: await consultar() };
  } catch (error) {
    return {
      disponible: false,
      status: error instanceof ApiError ? error.status : 503,
    };
  }
}

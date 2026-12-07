import 'server-only';

import { ApiError, RespuestaApi } from '@/types/api.types';

type ValorParametro = string | number | boolean | undefined;

interface OpcionesSolicitud {
  parametros?: Record<string, ValorParametro>;
}

function obtenerApiUrlBase() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error(
      'No se encontro la variable NEXT_PUBLIC_API_URL para consumir el backend publico.',
    );
  }

  return apiUrl;
}

async function leerRespuesta<TDatos>(respuesta: Response) {
  const texto = await respuesta.text();

  if (!texto) {
    return null;
  }

  try {
    return JSON.parse(texto) as RespuestaApi<TDatos>;
  } catch {
    throw new ApiError(
      'La API pública devolvió una respuesta no válida.',
      respuesta.ok ? 502 : respuesta.status,
    );
  }
}

export async function solicitarApi<TDatos>(
  ruta: string,
  opciones: OpcionesSolicitud = {},
) {
  const url = new URL(`${obtenerApiUrlBase()}${ruta}`);

  Object.entries(opciones.parametros ?? {}).forEach(([clave, valor]) => {
    if (valor !== undefined) {
      url.searchParams.set(clave, String(valor));
    }
  });

  const respuesta = await fetch(url.toString(), {
    method: 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
    headers: {
      Accept: 'application/json',
    },
  });

  const contenido = await leerRespuesta<TDatos>(respuesta);

  if (!respuesta.ok || !contenido?.exito || contenido.datos == null) {
    throw new ApiError(
      contenido?.mensaje ?? 'No se pudo completar la solicitud publica',
      respuesta.ok ? 502 : respuesta.status,
      contenido?.errores,
    );
  }

  return contenido.datos;
}

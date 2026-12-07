import { ApiError, RespuestaApi } from '@/src/types/api.types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
const RUTAS_SIN_REFRESCO = [
  '/auth/iniciar-sesion',
  '/auth/refrescar',
  '/auth/cerrar-sesion',
] as const;

type MetodoHttp = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface OpcionesSolicitud<TCuerpo> {
  metodo?: MetodoHttp;
  cuerpo?: TCuerpo;
  parametros?: Record<string, string | number | boolean | undefined>;
}

let solicitudRefrescoActiva: Promise<boolean> | null = null;

async function obtenerRespuesta<TDatos>(respuesta: Response) {
  const texto = await respuesta.text();

  if (!texto) {
    return null as RespuestaApi<TDatos> | null;
  }

  return JSON.parse(texto) as RespuestaApi<TDatos>;
}

function debeIntentarRefrescar(ruta: string) {
  return (
    typeof window !== 'undefined' &&
    !RUTAS_SIN_REFRESCO.some((rutaSinRefresco) =>
      ruta.startsWith(rutaSinRefresco),
    )
  );
}

function redirigirLogin() {
  if (typeof window === 'undefined' || window.location.pathname === '/login') {
    return;
  }

  window.location.href = '/login';
}

async function refrescarSesion() {
  if (!solicitudRefrescoActiva) {
    solicitudRefrescoActiva = fetch(`${API_URL}/auth/refrescar`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    })
      .then(async (respuesta) => {
        if (!respuesta.ok) {
          return false;
        }

        const contenido = await obtenerRespuesta<unknown>(respuesta);
        return contenido?.exito === true;
      })
      .catch(() => false)
      .finally(() => {
        solicitudRefrescoActiva = null;
      });
  }

  return solicitudRefrescoActiva;
}

async function ejecutarSolicitud<TCuerpo>(
  ruta: string,
  opciones: OpcionesSolicitud<TCuerpo> = {},
) {
  const url = new URL(
    `${API_URL}${ruta}`,
    typeof window !== 'undefined'
      ? window.location.origin
      : undefined,
  );
  const esFormulario =
    typeof FormData !== 'undefined' && opciones.cuerpo instanceof FormData;

  Object.entries(opciones.parametros ?? {}).forEach(([clave, valor]) => {
    if (valor !== undefined) {
      url.searchParams.set(clave, String(valor));
    }
  });

  return fetch(url.toString(), {
    method: opciones.metodo ?? 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: esFormulario
      ? undefined
      : {
          'Content-Type': 'application/json',
        },
    body:
      opciones.cuerpo !== undefined
        ? esFormulario
          ? (opciones.cuerpo as BodyInit)
          : JSON.stringify(opciones.cuerpo)
        : undefined,
  });
}

export async function solicitarApi<TDatos, TCuerpo = unknown>(
  ruta: string,
  opciones: OpcionesSolicitud<TCuerpo> = {},
) {
  let respuesta = await ejecutarSolicitud(ruta, opciones);
  let contenido = await obtenerRespuesta<TDatos>(respuesta);

  if (respuesta.status === 401 && debeIntentarRefrescar(ruta)) {
    const sesionRenovada = await refrescarSesion();

    if (sesionRenovada) {
      respuesta = await ejecutarSolicitud(ruta, opciones);
      contenido = await obtenerRespuesta<TDatos>(respuesta);
    } else {
      redirigirLogin();
    }
  }

  if (respuesta.status === 401 && debeIntentarRefrescar(ruta)) {
    redirigirLogin();
  }

  if (!respuesta.ok || !contenido?.exito) {
    throw new ApiError(
      contenido?.mensaje ?? 'No se pudo completar la solicitud',
      respuesta.status,
      contenido?.errores,
    );
  }

  return contenido.datos;
}

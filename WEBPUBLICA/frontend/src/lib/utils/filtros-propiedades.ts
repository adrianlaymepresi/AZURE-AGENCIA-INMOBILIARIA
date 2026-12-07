import { obtenerCapitalPorDepartamento } from '@/lib/constants/ubicaciones-bolivia';
import { FiltrosPropiedadesPublicas } from '@/types/publico.types';

type SearchParamsEntrada =
  | Record<string, string | string[] | undefined>
  | URLSearchParams;

const FILTROS_VACIOS: FiltrosPropiedadesPublicas = {
  busqueda: '',
  tipoOperacion: '',
  precioMin: '',
  precioMax: '',
  dormitoriosMin: '',
  banosMin: '',
  ambientesMin: '',
  superficieMin: '',
  departamento: '',
  ciudadSeleccionada: '',
  otraCiudad: '',
  ciudad: '',
  tienePiscina: false,
  tieneGaraje: false,
  tieneJardin: false,
  tieneTerraza: false,
  tieneAmoblado: false,
  aceptaMascotas: false,
};

function leerValor(
  searchParams: SearchParamsEntrada,
  clave: string,
): string | undefined {
  if (searchParams instanceof URLSearchParams) {
    return searchParams.get(clave) ?? undefined;
  }

  const valor = searchParams[clave];

  if (Array.isArray(valor)) {
    return valor[0];
  }

  return valor;
}

function leerBooleano(searchParams: SearchParamsEntrada, clave: string) {
  return leerValor(searchParams, clave) === 'true';
}

function resolverCiudadFiltro(
  departamento: string,
  ciudadSeleccionada: string,
  otraCiudad: string,
  ciudadActual?: string,
) {
  if (ciudadSeleccionada === 'capital') {
    return obtenerCapitalPorDepartamento(departamento) ?? '';
  }

  if (ciudadSeleccionada === 'otra') {
    return otraCiudad.trim();
  }

  return ciudadActual?.trim() ?? '';
}

export function obtenerFiltrosPropiedades(
  searchParams: SearchParamsEntrada,
): FiltrosPropiedadesPublicas {
  const departamento =
    leerValor(searchParams, 'departamento') ?? FILTROS_VACIOS.departamento;
  const ciudadSeleccionada =
    leerValor(searchParams, 'ciudadSeleccionada') ??
    FILTROS_VACIOS.ciudadSeleccionada;
  const otraCiudad =
    leerValor(searchParams, 'otraCiudad') ?? FILTROS_VACIOS.otraCiudad;
  const ciudadActual = leerValor(searchParams, 'ciudad');

  return {
    busqueda: leerValor(searchParams, 'busqueda') ?? FILTROS_VACIOS.busqueda,
    tipoOperacion:
      (leerValor(searchParams, 'tipoOperacion') as
        | FiltrosPropiedadesPublicas['tipoOperacion']
        | undefined) ?? FILTROS_VACIOS.tipoOperacion,
    precioMin: leerValor(searchParams, 'precioMin') ?? FILTROS_VACIOS.precioMin,
    precioMax: leerValor(searchParams, 'precioMax') ?? FILTROS_VACIOS.precioMax,
    dormitoriosMin:
      leerValor(searchParams, 'dormitoriosMin') ??
      FILTROS_VACIOS.dormitoriosMin,
    banosMin: leerValor(searchParams, 'banosMin') ?? FILTROS_VACIOS.banosMin,
    ambientesMin:
      leerValor(searchParams, 'ambientesMin') ?? FILTROS_VACIOS.ambientesMin,
    superficieMin:
      leerValor(searchParams, 'superficieMin') ?? FILTROS_VACIOS.superficieMin,
    departamento,
    ciudadSeleccionada,
    otraCiudad,
    ciudad: resolverCiudadFiltro(
      departamento,
      ciudadSeleccionada,
      otraCiudad,
      ciudadActual,
    ),
    tienePiscina: leerBooleano(searchParams, 'tienePiscina'),
    tieneGaraje: leerBooleano(searchParams, 'tieneGaraje'),
    tieneJardin: leerBooleano(searchParams, 'tieneJardin'),
    tieneTerraza: leerBooleano(searchParams, 'tieneTerraza'),
    tieneAmoblado: leerBooleano(searchParams, 'tieneAmoblado'),
    aceptaMascotas: leerBooleano(searchParams, 'aceptaMascotas'),
  };
}

export function construirParametrosPropiedades(
  filtros: FiltrosPropiedadesPublicas,
  extras?: Record<string, string | number | boolean | undefined>,
) {
  return {
    ...(filtros.busqueda ? { busqueda: filtros.busqueda } : {}),
    ...(filtros.tipoOperacion ? { tipoOperacion: filtros.tipoOperacion } : {}),
    ...(filtros.precioMin ? { precioMin: filtros.precioMin } : {}),
    ...(filtros.precioMax ? { precioMax: filtros.precioMax } : {}),
    ...(filtros.dormitoriosMin
      ? { dormitoriosMin: filtros.dormitoriosMin }
      : {}),
    ...(filtros.banosMin ? { banosMin: filtros.banosMin } : {}),
    ...(filtros.ambientesMin ? { ambientesMin: filtros.ambientesMin } : {}),
    ...(filtros.superficieMin
      ? { superficieMin: filtros.superficieMin }
      : {}),
    ...(filtros.departamento ? { departamento: filtros.departamento } : {}),
    ...(filtros.ciudad ? { ciudad: filtros.ciudad } : {}),
    ...(filtros.tienePiscina ? { tienePiscina: true } : {}),
    ...(filtros.tieneGaraje ? { tieneGaraje: true } : {}),
    ...(filtros.tieneJardin ? { tieneJardin: true } : {}),
    ...(filtros.tieneTerraza ? { tieneTerraza: true } : {}),
    ...(filtros.tieneAmoblado ? { tieneAmoblado: true } : {}),
    ...(filtros.aceptaMascotas ? { aceptaMascotas: true } : {}),
    ...extras,
  };
}

export function construirQueryStringPropiedades(
  filtros: FiltrosPropiedadesPublicas,
) {
  const parametros = new URLSearchParams();

  Object.entries({
    ...construirParametrosPropiedades(filtros),
    ...(filtros.ciudadSeleccionada
      ? { ciudadSeleccionada: filtros.ciudadSeleccionada }
      : {}),
    ...(filtros.otraCiudad ? { otraCiudad: filtros.otraCiudad } : {}),
  }).forEach(
    ([clave, valor]) => {
      if (valor !== undefined) {
        parametros.set(clave, String(valor));
      }
    },
  );

  return parametros.toString();
}

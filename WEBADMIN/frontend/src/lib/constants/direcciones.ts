import type { DepartamentoDireccion } from '@/src/types/direcciones.types';

export const OPCION_CIUDAD_OTRA = '__OTRA_CIUDAD__';

export const COORDENADAS_BOLIVIA = {
  latitud: -16.290154,
  longitud: -63.588653,
};

export const OPCIONES_DEPARTAMENTO_DIRECCION: Array<{
  valor: DepartamentoDireccion;
  etiqueta: string;
  capital: string;
}> = [
  {
    valor: 'CHUQUISACA',
    etiqueta: 'CHUQUISACA: Sucre',
    capital: 'Sucre',
  },
  {
    valor: 'LA PAZ',
    etiqueta: 'LA PAZ: La Paz',
    capital: 'La Paz',
  },
  {
    valor: 'COCHABAMBA',
    etiqueta: 'COCHABAMBA: Cochabamba',
    capital: 'Cochabamba',
  },
  {
    valor: 'ORURO',
    etiqueta: 'ORURO: Oruro',
    capital: 'Oruro',
  },
  {
    valor: 'POTOSI',
    etiqueta: 'POTOSI: Potosi',
    capital: 'Potosi',
  },
  {
    valor: 'TARIJA',
    etiqueta: 'TARIJA: Tarija',
    capital: 'Tarija',
  },
  {
    valor: 'SANTA CRUZ',
    etiqueta: 'SANTA CRUZ: Santa Cruz',
    capital: 'Santa Cruz',
  },
  {
    valor: 'BENI',
    etiqueta: 'BENI: Trinidad',
    capital: 'Trinidad',
  },
  {
    valor: 'PANDO',
    etiqueta: 'PANDO: Cobija',
    capital: 'Cobija',
  },
];

export const CAPITALES_DIRECCION = Object.fromEntries(
  OPCIONES_DEPARTAMENTO_DIRECCION.map((opcion) => [
    opcion.valor,
    opcion.capital,
  ]),
) as Record<DepartamentoDireccion, string>;

function normalizarComparacion(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function obtenerCapitalDepartamento(
  departamento: DepartamentoDireccion,
) {
  return CAPITALES_DIRECCION[departamento];
}

export function obtenerSelectorCiudad(
  departamento: DepartamentoDireccion,
  ciudad: string,
) {
  const capital = obtenerCapitalDepartamento(departamento);

  return normalizarComparacion(ciudad) === normalizarComparacion(capital)
    ? capital
    : OPCION_CIUDAD_OTRA;
}

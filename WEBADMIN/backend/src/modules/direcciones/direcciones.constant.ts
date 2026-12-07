export const DEPARTAMENTOS_DIRECCION = [
  'CHUQUISACA',
  'LA PAZ',
  'COCHABAMBA',
  'ORURO',
  'POTOSI',
  'TARIJA',
  'SANTA CRUZ',
  'BENI',
  'PANDO',
] as const;

export type DepartamentoDireccion = (typeof DEPARTAMENTOS_DIRECCION)[number];

export const CAPITALES_DIRECCION: Record<DepartamentoDireccion, string> = {
  CHUQUISACA: 'Sucre',
  'LA PAZ': 'La Paz',
  COCHABAMBA: 'Cochabamba',
  ORURO: 'Oruro',
  POTOSI: 'Potosi',
  TARIJA: 'Tarija',
  'SANTA CRUZ': 'Santa Cruz',
  BENI: 'Trinidad',
  PANDO: 'Cobija',
};

export const REGEX_CIUDAD_DIRECCION = /^[\p{L}\s.'-]+$/u;
export const REGEX_ZONA_DIRECCION = /^[\p{L}0-9\s.,#/-]+$/u;
export const REGEX_CALLE_DIRECCION = /^[\p{L}0-9\s.,#/-]+$/u;

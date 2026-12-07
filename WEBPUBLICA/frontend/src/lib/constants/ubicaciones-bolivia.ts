export const DEPARTAMENTOS_BOLIVIA = [
  { valor: 'CHUQUISACA', etiqueta: 'Chuquisaca', capital: 'Sucre' },
  { valor: 'LA PAZ', etiqueta: 'La Paz', capital: 'La Paz' },
  { valor: 'COCHABAMBA', etiqueta: 'Cochabamba', capital: 'Cochabamba' },
  { valor: 'ORURO', etiqueta: 'Oruro', capital: 'Oruro' },
  { valor: 'POTOSI', etiqueta: 'Potosi', capital: 'Potosi' },
  { valor: 'TARIJA', etiqueta: 'Tarija', capital: 'Tarija' },
  { valor: 'SANTA CRUZ', etiqueta: 'Santa Cruz', capital: 'Santa Cruz' },
  { valor: 'BENI', etiqueta: 'Beni', capital: 'Trinidad' },
  { valor: 'PANDO', etiqueta: 'Pando', capital: 'Cobija' },
] as const;

export type DepartamentoBolivia =
  (typeof DEPARTAMENTOS_BOLIVIA)[number]['valor'];

export function obtenerCapitalPorDepartamento(
  departamento: string,
): string | null {
  const coincidencia = DEPARTAMENTOS_BOLIVIA.find(
    (item) => item.valor === departamento,
  );

  return coincidencia?.capital ?? null;
}

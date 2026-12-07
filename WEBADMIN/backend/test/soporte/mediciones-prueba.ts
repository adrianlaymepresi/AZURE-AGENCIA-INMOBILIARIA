import { performance } from 'perf_hooks';

export async function medirMilisegundos<TResultado>(
  operacion: () => Promise<TResultado> | TResultado,
) {
  const inicio = performance.now();
  const resultado = await operacion();
  const duracionMs = performance.now() - inicio;

  return {
    resultado,
    duracionMs,
  };
}

export function crearColeccionLiviana(cantidad: number) {
  return Array.from({ length: cantidad }, (_, indice) => ({
    id: indice + 1,
    codigo: `REG-${String(indice + 1).padStart(5, '0')}`,
    titulo: `Registro controlado ${indice + 1}`,
    estado: indice % 3 === 0 ? 'archivado' : 'activo',
  }));
}

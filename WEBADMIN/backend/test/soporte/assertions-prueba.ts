import { expect } from '@jest/globals';

type ErrorApiPrueba = {
  getStatus?: () => number;
  getResponse?: () => unknown;
};

export async function esperarFalloApi(
  promesa: Promise<unknown>,
  estadoEsperado: number,
  mensajeEsperado?: string,
) {
  try {
    await promesa;
  } catch (error) {
    const errorApi = error as ErrorApiPrueba;
    const respuesta = errorApi.getResponse?.();

    expect(errorApi.getStatus?.()).toBe(estadoEsperado);

    if (mensajeEsperado) {
      expect(respuesta).toMatchObject({
        mensaje: mensajeEsperado,
      });
    }

    return respuesta;
  }

  throw new Error('Se esperaba que la operacion sea rechazada');
}

export function esperarFalloApiSincrono(
  operacion: () => unknown,
  estadoEsperado: number,
  mensajeEsperado?: string,
) {
  try {
    operacion();
  } catch (error) {
    const errorApi = error as ErrorApiPrueba;
    expect(errorApi.getStatus?.()).toBe(estadoEsperado);
    if (mensajeEsperado) {
      expect(errorApi.getResponse?.()).toMatchObject({
        mensaje: mensajeEsperado,
      });
    }
    return errorApi.getResponse?.();
  }

  throw new Error('Se esperaba que la operacion sea rechazada');
}

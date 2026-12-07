import { describe, expect, it, jest } from '@jest/globals';

describe('Arranque del backend (main.ts)', () => {
  const ejecutarArranque = async (puertoConfigurado: number | undefined) => {
    const listen = jest.fn(async () => undefined);
    const configurarAplicacion = jest.fn();
    const appFalsa = {
      get: jest.fn(() => ({ get: () => puertoConfigurado })),
      listen,
    };
    const create = jest.fn(async () => appFalsa);

    jest.resetModules();
    jest.doMock('@nestjs/core', () => ({ NestFactory: { create } }));
    jest.doMock('../../../src/app.module', () => ({
      AppModule: class AppModuleFalso {},
    }));
    jest.doMock('../../../src/configurar-aplicacion', () => ({
      configurarAplicacion,
    }));

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../../../src/main');
    });
    await new Promise((resolver) => setImmediate(resolver));

    return { create, listen, configurarAplicacion, appFalsa };
  };

  it('POSITIVO: crea la aplicacion, aplica la configuracion global y escucha en el puerto configurado', async () => {
    const { create, listen, configurarAplicacion, appFalsa } =
      await ejecutarArranque(4100);

    expect(create).toHaveBeenCalledTimes(1);
    expect(configurarAplicacion).toHaveBeenCalledWith(appFalsa);
    expect(listen).toHaveBeenCalledWith(4100);
  });

  it('LIMITE: sin puerto configurado escucha en 3001', async () => {
    const { listen } = await ejecutarArranque(undefined);

    expect(listen).toHaveBeenCalledWith(3001);
  });
});

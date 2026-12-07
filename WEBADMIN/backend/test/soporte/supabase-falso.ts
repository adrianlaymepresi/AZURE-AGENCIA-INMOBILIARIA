import { jest } from '@jest/globals';

export interface OperacionRegistrada {
  metodo: string;
  argumentos: unknown[];
}

export interface ConsultaRegistrada {
  tabla: string;
  operaciones: OperacionRegistrada[];
}

export interface ResultadoFalso {
  data?: unknown;
  error?: { code?: string; message: string; details?: string } | null;
  count?: number | null;
}

export type Respondedor = (consulta: ConsultaRegistrada) => ResultadoFalso;

type FuncionStorage = (...argumentos: unknown[]) => unknown;

export const ERROR_SUPABASE_SIMULADO = {
  code: 'XX000',
  message: 'Fallo de persistencia simulado',
  details: 'detalle tecnico simulado',
};

export function tieneOperacion(
  consulta: ConsultaRegistrada,
  metodo: string,
  primerArgumento?: unknown,
) {
  return consulta.operaciones.some(
    (operacion) =>
      operacion.metodo === metodo &&
      (primerArgumento === undefined ||
        operacion.argumentos[0] === primerArgumento),
  );
}

export function crearSupabaseFalso(
  respondedor: Respondedor = () => ({}),
  storage: Partial<
    Record<
      'upload' | 'download' | 'remove' | 'getPublicUrl' | 'createSignedUrl',
      FuncionStorage
    >
  > = {},
) {
  const consultas: ConsultaRegistrada[] = [];

  const resolver = (consulta: ConsultaRegistrada) =>
    Promise.resolve({
      data: null,
      error: null,
      count: null,
      ...respondedor(consulta),
    });

  const crearConsulta = (tabla: string) => {
    const consulta: ConsultaRegistrada = { tabla, operaciones: [] };
    consultas.push(consulta);

    const constructor: Record<string | symbol, unknown> = new Proxy(
      {},
      {
        get(_objetivo, propiedad) {
          if (propiedad === 'then') {
            return (
              exito: (valor: unknown) => unknown,
              fallo?: (error: unknown) => unknown,
            ) => resolver(consulta).then(exito, fallo);
          }
          if (propiedad === 'single' || propiedad === 'maybeSingle') {
            return () => {
              consulta.operaciones.push({ metodo: propiedad, argumentos: [] });
              return resolver(consulta);
            };
          }
          return (...argumentos: unknown[]) => {
            consulta.operaciones.push({
              metodo: String(propiedad),
              argumentos,
            });
            return constructor;
          };
        },
      },
    );

    return constructor;
  };

  const almacenamiento = {
    upload: jest.fn(
      storage.upload ?? (async () => ({ data: { path: 'ruta' }, error: null })),
    ),
    download: jest.fn(
      storage.download ??
        (async () => ({ data: null, error: { message: 'Object not found' } })),
    ),
    remove: jest.fn(
      storage.remove ?? (async () => ({ data: [], error: null })),
    ),
    getPublicUrl: jest.fn(
      storage.getPublicUrl ??
        ((ruta: unknown) => ({
          data: { publicUrl: `https://storage.falso/${String(ruta)}` },
        })),
    ),
    createSignedUrl: jest.fn(
      storage.createSignedUrl ??
        (async () => ({
          data: { signedUrl: 'https://storage.falso/firmada' },
          error: null,
        })),
    ),
  };

  const cliente = {
    from: jest.fn((tabla: string) => crearConsulta(tabla)),
    rpc: jest.fn((nombre: string, argumentos: unknown) => {
      const consulta: ConsultaRegistrada = {
        tabla: `rpc:${nombre}`,
        operaciones: [{ metodo: 'rpc', argumentos: [argumentos] }],
      };
      consultas.push(consulta);
      return resolver(consulta);
    }),
    storage: {
      from: jest.fn((bucket: string) => {
        void bucket;
        return almacenamiento;
      }),
    },
  };

  return {
    supabaseService: { cliente } as never,
    cliente,
    almacenamiento,
    consultas,
  };
}

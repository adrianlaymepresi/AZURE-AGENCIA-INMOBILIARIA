import type { ExecutionContext } from '@nestjs/common';

const patronesSensibles = [
  'contrasenia_usuario',
  'password',
  'hash',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'SUPABASE_SECRET_KEY',
  'token_acceso',
  'token_refresco',
  'stack',
  'PostgrestError',
  'select * from',
];

export function contieneDatoSensible(valor: unknown) {
  const texto = JSON.stringify(valor).toLowerCase();

  return patronesSensibles.some((patron) =>
    texto.includes(patron.toLowerCase()),
  );
}

export function crearContextoHttpPrueba(request: Record<string, unknown>) {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

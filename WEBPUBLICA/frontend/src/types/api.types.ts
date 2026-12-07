export interface RespuestaApi<TDatos> {
  exito: boolean;
  mensaje: string;
  datos: TDatos;
  errores?: unknown;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errores?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

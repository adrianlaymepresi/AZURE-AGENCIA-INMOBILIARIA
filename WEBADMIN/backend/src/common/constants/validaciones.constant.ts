export const REGEX_CI_NUMERICO = /^[0-9]+$/;

export const REGEX_CORREO_ELECTRONICO =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const REGEX_NOMBRE_PERSONA = /^\p{L}+(?:\s+\p{L}+)*$/u;
export const REGEX_TELEFONO_INTERNACIONAL = /^\+[1-9][0-9]{5,18}$/;
export const REGEX_CONTRASENIA_SEGURA =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,72}$/;

export const ESTADOS_REGISTRO = ['activos', 'archivados', 'todos'] as const;

export type EstadoRegistro = (typeof ESTADOS_REGISTRO)[number];

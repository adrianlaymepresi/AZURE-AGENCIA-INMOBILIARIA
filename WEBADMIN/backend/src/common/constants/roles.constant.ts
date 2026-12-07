export const ROLES_SISTEMA = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  BROKER: 'BROKER',
  SECRETARIA: 'SECRETARIA',
  ASESOR: 'ASESOR',
} as const;

export type RolSistema = (typeof ROLES_SISTEMA)[keyof typeof ROLES_SISTEMA];

export const ROLES_WEBADMIN = [
  ROLES_SISTEMA.ADMINISTRADOR,
  ROLES_SISTEMA.BROKER,
  ROLES_SISTEMA.SECRETARIA,
] as const;

export type RolWebadmin = (typeof ROLES_WEBADMIN)[number];

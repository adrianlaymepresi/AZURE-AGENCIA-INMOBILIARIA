import { RolSistema } from '@/src/types/auth.types';

export const ROLES_WEBADMIN = [
  'ADMINISTRADOR',
  'BROKER',
  'SECRETARIA',
] as const;

export type RolWebadmin = (typeof ROLES_WEBADMIN)[number];

function esRolWebadmin(rol?: string | null): rol is RolWebadmin {
  return Boolean(rol && ROLES_WEBADMIN.includes(rol as RolWebadmin));
}

export function puedeAccederRuta(rol: string | null | undefined, ruta: string) {
  if (!esRolWebadmin(rol)) {
    return false;
  }

  if (ruta === '/roles' || ruta.startsWith('/roles/')) {
    return rol === 'ADMINISTRADOR';
  }

  if (ruta === '/empleados' || ruta.startsWith('/empleados/')) {
    return rol === 'ADMINISTRADOR' || rol === 'BROKER';
  }

  return true;
}

export function puedeCrearUsuarios(rol: RolSistema) {
  return rol === 'ADMINISTRADOR' || rol === 'BROKER';
}

export function puedeEditarUsuarios(rol: RolSistema) {
  return rol === 'ADMINISTRADOR' || rol === 'BROKER';
}

export function puedeEliminarUsuarios(rol: RolSistema) {
  return rol === 'ADMINISTRADOR' || rol === 'BROKER';
}

export function puedeCambiarContraseniaUsuario(
  rolActor: RolSistema,
  rolObjetivo?: RolSistema | null,
) {
  if (rolActor === 'ADMINISTRADOR' || rolActor === 'BROKER') {
    return true;
  }

  return rolActor === 'SECRETARIA' && rolObjetivo === 'ASESOR';
}

import { RolSistema } from '@/src/types/auth.types';

export type SexoEmpleado = '0' | '1' | 0 | 1 | boolean | null | undefined;

export function esSexoFemenino(sexoEmpleado: SexoEmpleado) {
  return sexoEmpleado === true || sexoEmpleado === 1 || sexoEmpleado === '1';
}

export function formatearSexoEmpleado(sexoEmpleado: SexoEmpleado) {
  return esSexoFemenino(sexoEmpleado) ? 'Femenino' : 'Masculino';
}

export function formatearRolPorSexo(
  rol: RolSistema | string | null | undefined,
  sexoEmpleado: SexoEmpleado,
) {
  const rolNormalizado = (rol ?? '').trim().toUpperCase();
  const femenino = esSexoFemenino(sexoEmpleado);

  if (rolNormalizado === 'ADMINISTRADOR') {
    return femenino ? 'ADMINISTRADORA' : 'ADMINISTRADOR';
  }

  if (rolNormalizado === 'SECRETARIA') {
    return femenino ? 'SECRETARIA' : 'SECRETARIO';
  }

  if (rolNormalizado === 'ASESOR') {
    return femenino ? 'ASESORA' : 'ASESOR';
  }

  return rolNormalizado || 'Sin rol';
}

import { RolPublicoEquipo } from '@/types/publico.types';

export type SexoEmpleado = '0' | '1' | 0 | 1 | boolean | null | undefined;

export function esSexoFemenino(sexoEmpleado: SexoEmpleado) {
  return sexoEmpleado === true || sexoEmpleado === 1 || sexoEmpleado === '1';
}

export function formatearRolPublicoPorSexo(
  rol: RolPublicoEquipo | string | null | undefined,
  sexoEmpleado: SexoEmpleado,
  opciones?: { inmobiliario?: boolean },
) {
  const rolNormalizado = (rol ?? '').trim().toUpperCase();
  const femenino = esSexoFemenino(sexoEmpleado);

  if (rolNormalizado === 'BROKER') {
    return 'Broker';
  }

  if (rolNormalizado === 'SECRETARIA') {
    return femenino ? 'Secretaria' : 'Secretario';
  }

  if (rolNormalizado === 'ADMINISTRADOR') {
    return femenino ? 'Administradora' : 'Administrador';
  }

  if (rolNormalizado === 'ASESOR') {
    if (opciones?.inmobiliario) {
      return femenino ? 'Asesora inmobiliaria' : 'Asesor inmobiliario';
    }

    return femenino ? 'Asesora' : 'Asesor';
  }

  return rolNormalizado || 'Sin rol';
}

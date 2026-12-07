import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarRolPayload,
  CrearRolPayload,
  Rol,
} from '@/src/types/roles.types';

export function listarRoles(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<Rol>>('/roles', {
    parametros,
  });
}

export function crearRol(datos: CrearRolPayload) {
  return solicitarApi<Rol, CrearRolPayload>('/roles', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarRol(idRol: number, datos: ActualizarRolPayload) {
  return solicitarApi<Rol, ActualizarRolPayload>(`/roles/${idRol}`, {
    metodo: 'PATCH',
    cuerpo: datos,
  });
}

export function desactivarRol(idRol: number) {
  return solicitarApi<Rol>(`/roles/${idRol}`, {
    metodo: 'DELETE',
  });
}

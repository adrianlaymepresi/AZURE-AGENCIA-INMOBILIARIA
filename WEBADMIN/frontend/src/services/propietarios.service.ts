import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarPropietarioPayload,
  CrearPropietarioPayload,
  Propietario,
} from '@/src/types/propietarios.types';

export function listarPropietarios(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<Propietario>>('/propietarios', {
    parametros,
  });
}

export function crearPropietario(datos: CrearPropietarioPayload) {
  return solicitarApi<Propietario, CrearPropietarioPayload>('/propietarios', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarPropietario(
  idPropietario: string,
  datos: ActualizarPropietarioPayload,
) {
  return solicitarApi<Propietario, ActualizarPropietarioPayload>(
    `/propietarios/${idPropietario}`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function archivarPropietario(idPropietario: string) {
  return solicitarApi<Propietario>(`/propietarios/${idPropietario}/archivar`, {
    metodo: 'PATCH',
  });
}

export function reactivarPropietario(idPropietario: string) {
  return solicitarApi<Propietario>(`/propietarios/${idPropietario}/reactivar`, {
    metodo: 'PATCH',
  });
}

export function eliminarPropietario(idPropietario: string) {
  return solicitarApi<{ id_propietario: string }>(
    `/propietarios/${idPropietario}`,
    {
      metodo: 'DELETE',
    },
  );
}

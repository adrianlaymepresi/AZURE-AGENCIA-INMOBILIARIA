import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarDireccionPayload,
  CrearDireccionPayload,
  Direccion,
  DireccionReferenciaMapa,
  ProveedorMapaDireccion,
  RespuestaBusquedaMapaDireccion,
  RespuestaReversaMapaDireccion,
} from '@/src/types/direcciones.types';

export function listarDirecciones(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<Direccion>>('/direcciones', {
    parametros,
  });
}

export function crearDireccion(datos: CrearDireccionPayload) {
  return solicitarApi<Direccion, CrearDireccionPayload>('/direcciones', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarDireccion(
  idDireccion: string,
  datos: ActualizarDireccionPayload,
) {
  return solicitarApi<Direccion, ActualizarDireccionPayload>(
    `/direcciones/${idDireccion}`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function buscarDireccionesMapa(
  texto: string,
  excluirIdDireccion?: string,
  proveedor?: ProveedorMapaDireccion,
) {
  return solicitarApi<RespuestaBusquedaMapaDireccion>('/direcciones/mapa/buscar', {
    parametros: {
      texto,
      proveedor,
      excluirIdDireccion,
    },
  });
}

export function buscarDireccionReversa(
  latitudDireccion: number,
  longitudDireccion: number,
  excluirIdDireccion?: string,
  proveedor?: ProveedorMapaDireccion,
) {
  return solicitarApi<RespuestaReversaMapaDireccion>(
    '/direcciones/mapa/reversa',
    {
      parametros: {
        latitud_direccion: latitudDireccion,
        longitud_direccion: longitudDireccion,
        proveedor,
        excluirIdDireccion,
      },
    },
  );
}

export function listarReferenciasDireccionesMapa(excluirIdDireccion?: string) {
  return solicitarApi<DireccionReferenciaMapa[]>('/direcciones/mapa/referencias', {
    parametros: {
      excluirIdDireccion,
    },
  });
}

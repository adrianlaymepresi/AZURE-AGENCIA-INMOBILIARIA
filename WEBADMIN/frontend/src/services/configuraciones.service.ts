import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ActualizarTipoCambioPayload,
  ConfiguracionSistema,
  TipoCambioSistema,
} from '@/src/types/configuraciones.types';

export function listarConfiguraciones() {
  return solicitarApi<ConfiguracionSistema[]>('/configuraciones');
}

export function obtenerTipoCambioSistema() {
  return solicitarApi<TipoCambioSistema>('/configuraciones/tipo-cambio');
}

export function actualizarTipoCambioSistema(
  datos: ActualizarTipoCambioPayload,
) {
  return solicitarApi<TipoCambioSistema, ActualizarTipoCambioPayload>(
    '/configuraciones/tipo-cambio',
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

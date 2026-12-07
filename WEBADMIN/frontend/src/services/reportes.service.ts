import { solicitarApi } from '@/src/lib/api/cliente-api';
import { ReporteVentas } from '@/src/types/reportes.types';

export function obtenerReporteVentas() {
  return solicitarApi<ReporteVentas>('/reportes/ventas');
}

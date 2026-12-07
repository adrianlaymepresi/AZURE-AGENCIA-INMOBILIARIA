'use client';

import { Ban, CreditCard } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { formatearFechaSimpleDetalle } from '@/src/lib/utils/detalle-registro';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import { formatearEstadoPagoContrato } from '@/src/lib/utils/pagos';
import { CuotaContrato } from '@/src/types/pagos.types';

interface TablaCuotasContratoProps {
  cuotas: CuotaContrato[];
  tipoCambioUsdBob: number;
  idPagoProcesando?: string | null;
  alPagar: (cuota: CuotaContrato) => void;
  alAnular: (cuota: CuotaContrato) => void;
}

export function TablaCuotasContrato({
  cuotas,
  tipoCambioUsdBob,
  idPagoProcesando,
  alPagar,
  alAnular,
}: TablaCuotasContratoProps) {
  if (cuotas.length === 0) {
    return <div className="tabla-vacia">No hay cuotas para este contrato</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Cuota</th>
            <th>Fecha programada</th>
            <th>Fecha realizada</th>
            <th>Monto</th>
            <th>Estado</th>
            <th>Observaciones</th>
            <th>Pagar</th>
            <th>Anular</th>
          </tr>
        </thead>
        <tbody>
          {cuotas.map((cuota) => {
            const estaProcesando = idPagoProcesando === (cuota.id_pago ?? `cuota-${cuota.numero_cuota_pago}`);

            return (
              <tr key={cuota.id_pago ?? `cuota-${cuota.numero_cuota_pago}`}>
                <td>
                  <strong>Cuota {cuota.numero_cuota_pago}</strong>
                </td>
                <td>{formatearFechaSimpleDetalle(cuota.fecha_programada_pago)}</td>
                <td>{formatearFechaSimpleDetalle(cuota.fecha_realizada_pago)}</td>
                <td>{formatearMontoDual(cuota.monto_pago, tipoCambioUsdBob)}</td>
                <td>
                  <span
                    className={`estado ${
                      cuota.estado_pago === 'pagado'
                        ? 'estado--activo'
                        : cuota.estado_pago === 'anulado'
                          ? 'estado--inactivo'
                          : cuota.estado_pago === 'vencido'
                            ? 'estado--reservado'
                            : 'estado--pendiente'
                    }`}
                  >
                    {formatearEstadoPagoContrato(cuota.estado_pago)}
                  </span>
                </td>
                <td>{cuota.observaciones_pago ?? 'Sin observaciones'}</td>
                <td>
                  {cuota.puede_pagar ? (
                    <Boton
                      type="button"
                      variante="secundario"
                      icono={<CreditCard size={16} />}
                      cargando={estaProcesando}
                      onClick={() => alPagar(cuota)}
                    >
                      Pagar
                    </Boton>
                  ) : (
                    <span className="tabla__nota">No habilitado</span>
                  )}
                </td>
                <td>
                  {cuota.puede_anular && cuota.id_pago ? (
                    <Boton
                      type="button"
                      variante="peligro"
                      icono={<Ban size={16} />}
                      cargando={estaProcesando}
                      onClick={() => alAnular(cuota)}
                    >
                      Anular
                    </Boton>
                  ) : cuota.estado_pago === 'pagado' ? (
                    <span className="tabla__nota">No anulable</span>
                  ) : (
                    <span className="tabla__nota">
                      {cuota.estado_pago === 'anulado' ? 'Ya anulado' : 'Sin pago'}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

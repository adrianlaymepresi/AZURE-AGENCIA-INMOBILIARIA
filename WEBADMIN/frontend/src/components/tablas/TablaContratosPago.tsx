'use client';

import { CreditCard, Eye, Pencil, Trash2 } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import {
  construirResumenClienteContrato,
  formatearEstadoContrato,
  formatearModalidadPagoContrato,
} from '@/src/lib/utils/pagos';
import {
  construirResumenPropietario,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { ContratoPago } from '@/src/types/pagos.types';

interface TablaContratosPagoProps {
  contratos: ContratoPago[];
  tipoCambioUsdBob: number;
  alVerDetalle: (contrato: ContratoPago) => void;
  alEditar: (contrato: ContratoPago) => void;
  alGestionarPagos: (contrato: ContratoPago) => void;
  alEliminar: (contrato: ContratoPago) => void;
}

export function TablaContratosPago({
  contratos,
  tipoCambioUsdBob,
  alVerDetalle,
  alEditar,
  alGestionarPagos,
  alEliminar,
}: TablaContratosPagoProps) {
  if (contratos.length === 0) {
    return <div className="tabla-vacia">No hay contratos registrados</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Codigo publico</th>
            <th>Codigo catastral</th>
            <th>Propiedad</th>
            <th>Propietario</th>
            <th>Cliente</th>
            <th>Operacion</th>
            <th>Modalidad</th>
            <th>Precio cierre</th>
            <th>Estado</th>
            <th>Pagos</th>
            <th>Info</th>
            <th>Editar</th>
            <th>Eliminar</th>
          </tr>
        </thead>
        <tbody>
          {contratos.map((contrato) => (
            <tr key={contrato.id_contrato_operacion}>
              <td>
                <strong>
                  {contrato.propiedad?.codigo_publico_propiedad ?? 'Sin dato'}
                </strong>
              </td>
              <td>{contrato.propiedad?.codigo_catastral_propiedad ?? 'Sin dato'}</td>
              <td>{contrato.propiedad?.titulo_propiedad ?? 'Sin dato'}</td>
              <td>{construirResumenPropietario(contrato.propiedad?.propietario)}</td>
              <td>{construirResumenClienteContrato(contrato.cliente)}</td>
              <td>
                {formatearTipoOperacionPropiedad(contrato.tipo_operacion_contrato)}
              </td>
              <td>
                {formatearModalidadPagoContrato(
                  contrato.modalidad_pago_contrato,
                )}
              </td>
              <td>
                {formatearMontoDual(
                  contrato.precio_cierre_contrato,
                  tipoCambioUsdBob,
                )}
              </td>
              <td>
                <span
                  className={`estado ${
                    contrato.estado_contrato === 'vigente'
                      ? 'estado--activo'
                      : contrato.estado_contrato === 'cerrado'
                        ? 'estado--confirmada'
                        : 'estado--inactivo'
                  }`}
                >
                  {formatearEstadoContrato(contrato.estado_contrato)}
                </span>
              </td>
              <td>
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<CreditCard size={16} />}
                  onClick={() => alGestionarPagos(contrato)}
                >
                  Gestionar pagos
                </Boton>
              </td>
              <td>
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(contrato)}
                >
                  Ver info
                </Boton>
              </td>
              <td>
                <Boton
                  type="button"
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(contrato)}
                >
                  Editar
                </Boton>
              </td>
              <td>
                {(contrato.total_pagos_pagados ?? 0) === 0 ? (
                  <Boton
                    type="button"
                    variante="peligro"
                    icono={<Trash2 size={16} />}
                    onClick={() => alEliminar(contrato)}
                  >
                    Eliminar
                  </Boton>
                ) : (
                  <span className="tabla__nota">No eliminable</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

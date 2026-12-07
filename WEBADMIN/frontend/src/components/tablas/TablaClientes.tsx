'use client';

import { Archive, Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import { Cliente } from '@/src/types/clientes.types';

interface TablaClientesProps {
  clientes: Cliente[];
  tipoCambioUsdBob: number;
  alVerDetalle: (cliente: Cliente) => void;
  alEditar: (cliente: Cliente) => void;
  alCambiarEstado: (cliente: Cliente) => void;
  alEliminar: (cliente: Cliente) => void;
}

export function TablaClientes({
  clientes,
  tipoCambioUsdBob,
  alVerDetalle,
  alEditar,
  alCambiarEstado,
  alEliminar,
}: TablaClientesProps) {
  if (clientes.length === 0) {
    return <div className="tabla-vacia">No hay clientes registrados</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>CI</th>
            <th>Cliente</th>
            <th>Telefono</th>
            <th>Presupuesto</th>
            <th>Origen</th>
            <th>Estado</th>
            <th>Info</th>
            <th>Editar</th>
            <th>Estado</th>
            <th>Eliminar</th>
          </tr>
        </thead>
        <tbody>
          {clientes.map((cliente) => (
            <tr key={cliente.id_cliente}>
              <td>{cliente.ci_cliente}</td>
              <td>
                <strong>
                  {cliente.nombres_completo_cliente}{' '}
                  {cliente.apellidos_completo_cliente}
                </strong>
              </td>
              <td>{cliente.telefono_cliente ?? 'Sin telefono'}</td>
              <td>
                {cliente.presupuesto_max_cliente !== null
                  ? formatearMontoDual(
                      cliente.presupuesto_max_cliente,
                      tipoCambioUsdBob,
                    )
                  : 'Sin dato'}
              </td>
              <td>{cliente.origen_cliente ?? 'Sin origen'}</td>
              <td>
                <span
                  className={`estado ${
                    cliente.es_activo_cliente
                      ? 'estado--activo'
                      : 'estado--inactivo'
                  }`}
                >
                  {cliente.es_activo_cliente ? 'Activo' : 'Archivado'}
                </span>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(cliente)}
                  type="button"
                >
                  Ver info
                </Boton>
              </td>
              <td>
                <Boton
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(cliente)}
                  type="button"
                >
                  Editar
                </Boton>
              </td>
              <td>
                <Boton
                  variante={
                    cliente.es_activo_cliente ? 'fantasma' : 'secundario'
                  }
                  icono={
                    cliente.es_activo_cliente ? (
                      <Archive size={16} />
                    ) : (
                      <RotateCcw size={16} />
                    )
                  }
                  onClick={() => alCambiarEstado(cliente)}
                  type="button"
                >
                  {cliente.es_activo_cliente ? 'Archivar' : 'Reactivar'}
                </Boton>
              </td>
              <td>
                <Boton
                  variante="peligro"
                  icono={<Trash2 size={16} />}
                  onClick={() => alEliminar(cliente)}
                  type="button"
                >
                  Eliminar
                </Boton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

'use client';

import { Eye, Pencil } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { Direccion } from '@/src/types/direcciones.types';

interface TablaDireccionesProps {
  direcciones: Direccion[];
  alVerDetalle: (direccion: Direccion) => void;
  alEditar: (direccion: Direccion) => void;
}

function formatearCoordenadas(direccion: Direccion) {
  return `${direccion.latitud_direccion.toFixed(6)} / ${direccion.longitud_direccion.toFixed(6)}`;
}

export function TablaDirecciones({
  direcciones,
  alVerDetalle,
  alEditar,
}: TablaDireccionesProps) {
  if (direcciones.length === 0) {
    return <div className="tabla-vacia">No hay direcciones registradas</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Departamento</th>
            <th>Ciudad</th>
            <th>Zona</th>
            <th>Calle</th>
            <th>Coordenadas</th>
            <th>Info</th>
            <th>Editar</th>
          </tr>
        </thead>
        <tbody>
          {direcciones.map((direccion) => (
            <tr key={direccion.id_direccion}>
              <td>
                <strong>{direccion.departamento_direccion}</strong>
              </td>
              <td>{direccion.ciudad_direccion}</td>
              <td>{direccion.zona_direccion ?? 'Sin zona'}</td>
              <td>{direccion.calle_direccion}</td>
              <td>{formatearCoordenadas(direccion)}</td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(direccion)}
                  type="button"
                >
                  Ver info
                </Boton>
              </td>
              <td>
                <Boton
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(direccion)}
                  type="button"
                >
                  Editar
                </Boton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

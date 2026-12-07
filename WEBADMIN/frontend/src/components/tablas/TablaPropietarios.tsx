'use client';

import { Archive, Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { Propietario } from '@/src/types/propietarios.types';

interface TablaPropietariosProps {
  propietarios: Propietario[];
  alVerDetalle: (propietario: Propietario) => void;
  alEditar: (propietario: Propietario) => void;
  alCambiarEstado: (propietario: Propietario) => void;
  alEliminar: (propietario: Propietario) => void;
}

export function TablaPropietarios({
  propietarios,
  alVerDetalle,
  alEditar,
  alCambiarEstado,
  alEliminar,
}: TablaPropietariosProps) {
  if (propietarios.length === 0) {
    return <div className="tabla-vacia">No hay propietarios registrados</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>CI</th>
            <th>Propietario</th>
            <th>Correo</th>
            <th>Telefono</th>
            <th>Estado</th>
            <th>Info</th>
            <th>Editar</th>
            <th>Estado</th>
            <th>Eliminar</th>
          </tr>
        </thead>
        <tbody>
          {propietarios.map((propietario) => (
            <tr key={propietario.id_propietario}>
              <td>{propietario.ci_propietario}</td>
              <td>
                <strong>
                  {propietario.nombres_completo_propietario}{' '}
                  {propietario.apellidos_completo_propietario}
                </strong>
              </td>
              <td>
                {propietario.correo_electronico_propietario ?? 'Sin correo'}
              </td>
              <td>{propietario.telefono_propietario ?? 'Sin telefono'}</td>
              <td>
                <span
                  className={`estado ${
                    propietario.es_activo_propietario
                      ? 'estado--activo'
                      : 'estado--inactivo'
                  }`}
                >
                  {propietario.es_activo_propietario ? 'Activo' : 'Archivado'}
                </span>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(propietario)}
                  type="button"
                >
                  Ver info
                </Boton>
              </td>
              <td>
                <Boton
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(propietario)}
                  type="button"
                >
                  Editar
                </Boton>
              </td>
              <td>
                <Boton
                  variante={
                    propietario.es_activo_propietario
                      ? 'fantasma'
                      : 'secundario'
                  }
                  icono={
                    propietario.es_activo_propietario ? (
                      <Archive size={16} />
                    ) : (
                      <RotateCcw size={16} />
                    )
                  }
                  onClick={() => alCambiarEstado(propietario)}
                  type="button"
                >
                  {propietario.es_activo_propietario
                    ? 'Archivar'
                    : 'Reactivar'}
                </Boton>
              </td>
              <td>
                <Boton
                  variante="peligro"
                  icono={<Trash2 size={16} />}
                  onClick={() => alEliminar(propietario)}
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

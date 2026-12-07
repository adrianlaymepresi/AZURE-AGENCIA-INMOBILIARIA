'use client';

import { Pencil, Power, RotateCcw } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { formatearFechaSimpleZonaHoraria } from '@/src/lib/utils/fechas';
import { Rol } from '@/src/types/roles.types';

interface TablaRolesProps {
  roles: Rol[];
  alCambiarEstado: (rol: Rol) => Promise<void>;
  alEditar: (rol: Rol) => void;
  procesandoId?: number | null;
}

export function TablaRoles({
  roles,
  alCambiarEstado,
  alEditar,
  procesandoId,
}: TablaRolesProps) {
  if (roles.length === 0) {
    return (
      <div className="tabla-vacia">
        <strong>No hay roles registrados</strong>
        <span>Crea el primer rol para validar la conexion con el backend.</span>
      </div>
    );
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>ID</th>
            <th>Rol</th>
            <th>Descripcion</th>
            <th>Estado</th>
            <th>Actualizado</th>
            <th>Editar</th>
            <th>Cambiar estado</th>
          </tr>
        </thead>
        <tbody>
          {roles.map((rol) => (
            <tr key={rol.id_rol}>
              <td>{rol.id_rol}</td>
              <td>
                <strong>{rol.nombre_rol}</strong>
              </td>
              <td>{rol.descripcion_rol ?? 'Sin descripcion'}</td>
              <td>
                <span
                  className={`estado ${
                    rol.es_activo_rol ? 'estado--activo' : 'estado--inactivo'
                  }`}
                >
                  {rol.es_activo_rol ? 'Activo' : 'Inactivo'}
                </span>
              </td>
              <td>{formatearFechaSimpleZonaHoraria(rol.updated_at)}</td>
              <td>
                <Boton
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(rol)}
                  type="button"
                >
                  Editar
                </Boton>
              </td>
              <td>
                <Boton
                  variante={rol.es_activo_rol ? 'fantasma' : 'secundario'}
                  icono={
                    rol.es_activo_rol ? (
                      <Power size={16} />
                    ) : (
                      <RotateCcw size={16} />
                    )
                  }
                  cargando={procesandoId === rol.id_rol}
                  onClick={() => alCambiarEstado(rol)}
                  type="button"
                >
                  {rol.es_activo_rol ? 'Desactivar' : 'Activar'}
                </Boton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

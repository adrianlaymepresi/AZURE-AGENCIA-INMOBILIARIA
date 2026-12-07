'use client';

import {
  Archive,
  Eye,
  KeyRound,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';
import { Usuario } from '@/src/types/usuarios.types';

interface TablaUsuariosProps {
  usuarios: Usuario[];
  puedeEditar: boolean;
  puedeCambiarEstado: boolean;
  puedeEliminar: boolean;
  puedeCambiarContrasenia: (usuario: Usuario) => boolean;
  alVerDetalle: (usuario: Usuario) => void;
  alEditar: (usuario: Usuario) => void;
  alCambiarEstado: (usuario: Usuario) => void;
  alEliminar: (usuario: Usuario) => void;
  alCambiarContrasenia: (usuario: Usuario) => void;
}

export function TablaUsuarios({
  usuarios,
  puedeEditar,
  puedeCambiarEstado,
  puedeEliminar,
  puedeCambiarContrasenia,
  alVerDetalle,
  alEditar,
  alCambiarEstado,
  alEliminar,
  alCambiarContrasenia,
}: TablaUsuariosProps) {
  if (usuarios.length === 0) {
    return <div className="tabla-vacia">No hay usuarios registrados</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Empleado</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Info</th>
            <th>Contraseña</th>
            <th>Editar</th>
            <th>Estado</th>
            <th>Eliminar</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((usuario) => (
            <tr key={usuario.id_usuario}>
              <td>
                <strong>{usuario.nombre_usuario}</strong>
              </td>
              <td>{usuario.empleado?.ci_empleado ?? 'Sin empleado'}</td>
              <td>
                {formatearRolPorSexo(
                  usuario.rol?.nombre_rol ?? `Rol ${usuario.id_rol}`,
                  usuario.empleado?.sexo_empleado,
                )}
              </td>
              <td>
                <span
                  className={`estado ${
                    usuario.es_activo_usuario
                      ? 'estado--activo'
                      : 'estado--inactivo'
                  }`}
                >
                  {usuario.es_activo_usuario ? 'Activo' : 'Archivado'}
                </span>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(usuario)}
                  type="button"
                >
                  Ver info
                </Boton>
              </td>
              <td>
                {puedeCambiarContrasenia(usuario) ? (
                  <Boton
                    variante="secundario"
                    icono={<KeyRound size={16} />}
                    onClick={() => alCambiarContrasenia(usuario)}
                    type="button"
                  >
                    Contraseña
                  </Boton>
                ) : (
                  <span className="tabla__texto-accion">No aplica</span>
                )}
              </td>
              <td>
                {puedeEditar ? (
                  <Boton
                    variante="secundario"
                    icono={<Pencil size={16} />}
                    onClick={() => alEditar(usuario)}
                    type="button"
                  >
                    Editar
                  </Boton>
                ) : (
                  <span className="tabla__texto-accion">No editable</span>
                )}
              </td>
              <td>
                {puedeCambiarEstado ? (
                  <Boton
                    variante={
                      usuario.es_activo_usuario ? 'fantasma' : 'secundario'
                    }
                    icono={
                      usuario.es_activo_usuario ? (
                        <Archive size={16} />
                      ) : (
                        <RotateCcw size={16} />
                      )
                    }
                    onClick={() => alCambiarEstado(usuario)}
                    type="button"
                  >
                    {usuario.es_activo_usuario ? 'Archivar' : 'Reactivar'}
                  </Boton>
                ) : (
                  <span className="tabla__texto-accion">No aplica</span>
                )}
              </td>
              <td>
                {puedeEliminar ? (
                  <Boton
                    variante="peligro"
                    icono={<Trash2 size={16} />}
                    onClick={() => alEliminar(usuario)}
                    type="button"
                  >
                    Eliminar
                  </Boton>
                ) : (
                  <span className="tabla__texto-accion">No aplica</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

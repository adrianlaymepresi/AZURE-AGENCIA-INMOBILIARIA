'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputContrasenia } from '@/src/components/comunes/InputContrasenia';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { SelectorEmpleadoModal } from '@/src/components/seleccion/SelectorEmpleadoModal';
import {
  construirContraseniaUsuario,
  construirNombreUsuario,
} from '@/src/lib/utils/usuarios';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';
import { listarUsuarios } from '@/src/services/usuarios.service';
import { Empleado } from '@/src/types/empleados.types';
import { Rol } from '@/src/types/roles.types';
import {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  Usuario,
} from '@/src/types/usuarios.types';

type EmpleadoSeleccionado = Pick<
  Empleado,
  | 'ci_empleado'
  | 'sexo_empleado'
  | 'nombres_completo_empleado'
  | 'apellidos_completo_empleado'
>;

interface FormularioUsuarioProps {
  usuarioEdicion?: Usuario | null;
  roles: Rol[];
  alCrear: (datos: CrearUsuarioPayload) => Promise<void>;
  alActualizar: (
    idUsuario: string,
    datos: ActualizarUsuarioPayload,
  ) => Promise<void>;
  alCancelarEdicion: () => void;
}

function obtenerEmpleadoInicial(
  usuario?: Usuario | null,
): EmpleadoSeleccionado | null {
  if (!usuario?.empleado) {
    return null;
  }

  return {
    ci_empleado: usuario.empleado.ci_empleado,
    sexo_empleado: usuario.empleado.sexo_empleado ?? '0',
    nombres_completo_empleado: usuario.empleado.nombres_completo_empleado,
    apellidos_completo_empleado: usuario.empleado.apellidos_completo_empleado,
  };
}

function obtenerInicial(usuario?: Usuario | null) {
  return {
    ci_empleado: usuario?.empleado?.ci_empleado ?? '',
    id_rol: usuario ? String(usuario.id_rol) : '',
  };
}

export function FormularioUsuario({
  usuarioEdicion,
  roles,
  alCrear,
  alActualizar,
  alCancelarEdicion,
}: FormularioUsuarioProps) {
  const [formulario, setFormulario] = useState(obtenerInicial(usuarioEdicion));
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState<
    EmpleadoSeleccionado | null
  >(obtenerEmpleadoInicial(usuarioEdicion));
  const [enviando, setEnviando] = useState(false);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [idsRolesOcupados, setIdsRolesOcupados] = useState<Set<number>>(
    new Set(),
  );
  const [cargandoRolesEmpleado, setCargandoRolesEmpleado] = useState(false);
  const estaEditando = Boolean(usuarioEdicion);

  const rolesDisponibles = useMemo(
    () =>
      roles.filter((rol) => {
        if (!rol.es_activo_rol && rol.id_rol !== usuarioEdicion?.id_rol) {
          return false;
        }

        return (
          !idsRolesOcupados.has(rol.id_rol) ||
          rol.id_rol === usuarioEdicion?.id_rol
        );
      }),
    [idsRolesOcupados, roles, usuarioEdicion?.id_rol],
  );

  const rolSeleccionado = useMemo(
    () =>
      roles.find((rol) => String(rol.id_rol) === formulario.id_rol) ?? null,
    [formulario.id_rol, roles],
  );

  const rolVisibleSeleccionado =
    empleadoSeleccionado && rolSeleccionado
      ? formatearRolPorSexo(
          rolSeleccionado.nombre_rol,
          empleadoSeleccionado.sexo_empleado,
        )
      : '';

  const debeAgregarRolAlUsuario =
    !estaEditando && idsRolesOcupados.size > 0 && Boolean(rolSeleccionado);

  const nombreUsuarioGenerado = empleadoSeleccionado
    ? construirNombreUsuario(
        empleadoSeleccionado.nombres_completo_empleado,
        empleadoSeleccionado.apellidos_completo_empleado,
        empleadoSeleccionado.ci_empleado,
        debeAgregarRolAlUsuario ? rolVisibleSeleccionado : '',
      )
    : '';

  const contraseniaGenerada =
    empleadoSeleccionado && rolSeleccionado
      ? construirContraseniaUsuario(
          empleadoSeleccionado.ci_empleado,
          rolVisibleSeleccionado,
        )
      : '';

  function asignarEmpleado(empleado: Empleado) {
    setEmpleadoSeleccionado({
      ci_empleado: empleado.ci_empleado,
      sexo_empleado: empleado.sexo_empleado,
      nombres_completo_empleado: empleado.nombres_completo_empleado,
      apellidos_completo_empleado: empleado.apellidos_completo_empleado,
    });
    setFormulario((actual) => ({
      ...actual,
      ci_empleado: empleado.ci_empleado,
      id_rol: '',
    }));
  }

  useEffect(() => {
    if (!empleadoSeleccionado?.ci_empleado) {
      setIdsRolesOcupados(new Set());
      return;
    }

    const ciEmpleadoSeleccionado = empleadoSeleccionado.ci_empleado;
    let activo = true;
    setCargandoRolesEmpleado(true);

    async function cargarRolesOcupados() {
      try {
        const respuesta = await listarUsuarios({
          pagina: 1,
          limite: 50,
          busqueda: ciEmpleadoSeleccionado,
          campoBusqueda: 'ci_empleado',
          estadoRegistro: 'todos',
        });

        if (!activo) {
          return;
        }

        setIdsRolesOcupados(
          new Set(
            respuesta.registros
              .filter(
                (usuario) =>
                  usuario.empleado?.ci_empleado === ciEmpleadoSeleccionado &&
                  usuario.id_usuario !== usuarioEdicion?.id_usuario,
              )
              .map((usuario) => usuario.id_rol),
          ),
        );
      } catch {
        if (activo) {
          setIdsRolesOcupados(new Set());
        }
      } finally {
        if (activo) {
          setCargandoRolesEmpleado(false);
        }
      }
    }

    void cargarRolesOcupados();

    return () => {
      activo = false;
    };
  }, [empleadoSeleccionado?.ci_empleado, usuarioEdicion?.id_usuario]);

  useEffect(() => {
    if (!formulario.id_rol) {
      return;
    }

    const rolAunDisponible = rolesDisponibles.some(
      (rol) => String(rol.id_rol) === formulario.id_rol,
    );

    if (!rolAunDisponible) {
      setFormulario((actual) => ({ ...actual, id_rol: '' }));
    }
  }, [formulario.id_rol, rolesDisponibles]);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);

    try {
      if (estaEditando && usuarioEdicion) {
        const datos: ActualizarUsuarioPayload = {
          id_rol: Number(formulario.id_rol),
        };

        if (
          empleadoSeleccionado &&
          empleadoSeleccionado.ci_empleado !== usuarioEdicion.empleado?.ci_empleado
        ) {
          datos.ci_empleado = empleadoSeleccionado.ci_empleado;
        }

        await alActualizar(usuarioEdicion.id_usuario, datos);
        alCancelarEdicion();
        return;
      }

      if (!empleadoSeleccionado || !rolSeleccionado || !contraseniaGenerada) {
        return;
      }

      await alCrear({
        ci_empleado: empleadoSeleccionado.ci_empleado,
        id_rol: rolSeleccionado.id_rol,
        nombre_usuario: nombreUsuarioGenerado,
        contrasenia_usuario: contraseniaGenerada,
      });
      setFormulario(obtenerInicial());
      setEmpleadoSeleccionado(null);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <form className="formulario formulario-grid" onSubmit={manejarEnvio}>
        <InputTexto
          etiqueta={estaEditando ? 'CI empleado asignado' : 'CI empleado'}
          ayuda={
            estaEditando
              ? 'Opcional. Puedes cambiar la relacion con el buscador.'
              : 'Obligatorio. Asigna un empleado activo.'
          }
          name="ci_empleado"
          value={formulario.ci_empleado}
          maxLength={10}
          placeholder="12345678"
          required={!estaEditando}
          readOnly
        />
        <div className="formulario__accion-campo">
          <Boton
            type="button"
            variante="secundario"
            icono={<Search size={17} />}
            onClick={() => setSelectorAbierto(true)}
          >
            Buscar empleado
          </Boton>
        </div>
        <InputTexto
          etiqueta="Empleado"
          ayuda="Solo informativo."
          value={
            empleadoSeleccionado
              ? `${empleadoSeleccionado.nombres_completo_empleado} ${empleadoSeleccionado.apellidos_completo_empleado}`
              : 'Sin asignar'
          }
          readOnly
        />
        <label className="campo">
          <span className="campo__etiqueta">
            Rol
            <small>Obligatorio</small>
          </span>
          <select
            className="campo__control"
            name="id_rol"
            value={formulario.id_rol}
            required
            disabled={!empleadoSeleccionado || cargandoRolesEmpleado}
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                id_rol: evento.target.value,
              }))
            }
          >
            <option value="">
              {empleadoSeleccionado
                ? cargandoRolesEmpleado
                  ? 'Cargando roles disponibles'
                  : 'Selecciona un rol'
                : 'Primero selecciona un empleado'}
            </option>
            {rolesDisponibles.map((rol) => (
              <option key={rol.id_rol} value={rol.id_rol}>
                {formatearRolPorSexo(
                  rol.nombre_rol,
                  empleadoSeleccionado?.sexo_empleado,
                )}
              </option>
            ))}
          </select>
          <span className="campo__ayuda">
            {empleadoSeleccionado
              ? rolesDisponibles.length
                ? 'Obligatorio. Solo se muestran roles que el empleado aun no tiene.'
                : 'Este empleado ya tiene usuarios registrados con todos los roles disponibles.'
              : 'Primero selecciona un empleado para habilitar los roles.'}
          </span>
        </label>
        <InputTexto
          etiqueta="Usuario"
          ayuda="Se genera automaticamente con primer nombre, primer apellido y CI. Si el empleado ya tiene otra cuenta, se agrega el rol para mantenerlo unico."
          name="nombre_usuario"
          value={nombreUsuarioGenerado || usuarioEdicion?.nombre_usuario || ''}
          placeholder="JUANPEREZ12345678"
          readOnly
          required
        />
        {estaEditando ? null : (
          <InputContrasenia
            etiqueta="Contraseña inicial"
            ayuda="Se genera automaticamente con CI + nombre del rol en mayusculas."
            name="contrasenia_usuario"
            value={contraseniaGenerada}
            placeholder="12345678BROKER"
            readOnly
            required
          />
        )}
        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={estaEditando ? <Pencil size={18} /> : <Plus size={18} />}
            cargando={enviando}
          >
            {estaEditando ? 'Guardar usuario' : 'Crear usuario'}
          </Boton>
          {estaEditando ? (
            <Boton
              variante="fantasma"
              type="button"
              icono={<X size={18} />}
              onClick={alCancelarEdicion}
            >
              Cancelar
            </Boton>
          ) : null}
        </div>
      </form>
      <SelectorEmpleadoModal
        abierto={selectorAbierto}
        alCerrar={() => setSelectorAbierto(false)}
        alSeleccionar={(empleado) => {
          asignarEmpleado(empleado);
          setSelectorAbierto(false);
        }}
      />
    </>
  );
}

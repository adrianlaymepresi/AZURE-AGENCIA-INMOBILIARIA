'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioRol } from '@/src/components/formularios/FormularioRol';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaRoles } from '@/src/components/tablas/TablaRoles';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  actualizarRol,
  crearRol,
  desactivarRol,
  listarRoles,
} from '@/src/services/roles.service';
import { MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarRolPayload,
  CrearRolPayload,
  Rol,
} from '@/src/types/roles.types';

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

export function RolesPageClient() {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [rolEdicion, setRolEdicion] = useState<Rol | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('nombre_rol');
  const erroresFormulario = useErroresFormulario();

  async function cargarRoles(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
  ) {
    setCargando(true);
    setError(null);

    try {
      const rolesRespuesta = await listarRoles({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
      });
      setRoles(rolesRespuesta.registros);
      setPaginacion(rolesRespuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de roles',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrearRol(datos: CrearRolPayload) {
    setError(null);

    try {
      await crearRol(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarRoles(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(errorDesconocido, 'No se pudo crear el rol');
      throw errorDesconocido;
    }
  }

  async function manejarActualizarRol(
    idRol: number,
    datos: ActualizarRolPayload,
  ) {
    setError(null);

    try {
      await actualizarRol(idRol, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setRolEdicion(null);
      await cargarRoles(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el rol',
      );
      throw errorDesconocido;
    }
  }

  async function manejarCambiarEstado(rol: Rol) {
    setProcesandoId(rol.id_rol);
    setError(null);

    try {
      const rolActualizado = rol.es_activo_rol
        ? await desactivarRol(rol.id_rol)
        : await actualizarRol(rol.id_rol, { es_activo_rol: true });

      setRoles((actuales) =>
        actuales.map((rolActual) =>
          rolActual.id_rol === rolActualizado.id_rol
            ? rolActualizado
            : rolActual,
        ),
      );
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo actualizar el estado del rol',
        ),
      );
    } finally {
      setProcesandoId(null);
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarRolesIniciales() {
      try {
        const rolesRespuesta = await listarRoles({ pagina: 1, limite: 10 });

        if (estaMontado) {
          setRoles(rolesRespuesta.registros);
          setPaginacion(rolesRespuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de roles',
            ),
          );
        }
      } finally {
        if (estaMontado) {
          setCargando(false);
        }
      }
    }

    void cargarRolesIniciales();

    return () => {
      estaMontado = false;
    };
  }, []);

  return (
    <ContenedorPagina
      titulo="Roles"
      descripcion="Crea y consulta roles desde el backend NestJS."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setRolEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nuevo rol
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => cargarRoles(paginacion.pagina)}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'nombre_rol', etiqueta: 'Nombre' },
          { valor: 'descripcion_rol', etiqueta: 'Descripcion' },
        ]}
        campoInicial="nombre_rol"
        placeholder="Buscar rol"
        alBuscar={(valor, campo) => {
          setBusqueda(valor);
          setCampoBusqueda(campo);
          void cargarRoles(1, valor, campo);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('nombre_rol');
          void cargarRoles(1, '', 'nombre_rol');
        }}
      />
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando roles" />
        ) : (
          <>
            <TablaRoles
              roles={roles}
              alEditar={(rol) => {
                erroresFormulario.limpiar();
                setRolEdicion(rol);
                setModalFormularioAbierto(true);
              }}
              alCambiarEstado={manejarCambiarEstado}
              procesandoId={procesandoId}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={cargarRoles}
            />
          </>
        )}
      </section>
      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={rolEdicion ? 'Editar rol' : 'Nuevo rol'}
        descripcion="Completa la informacion del rol."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setRolEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioRol
          key={rolEdicion?.id_rol ?? 'nuevo'}
          rolEdicion={rolEdicion}
          alCrear={manejarCrearRol}
          alActualizar={manejarActualizarRol}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setRolEdicion(null);
            setModalFormularioAbierto(false);
          }}
        />
      </ModalFormulario>
      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />
    </ContenedorPagina>
  );
}

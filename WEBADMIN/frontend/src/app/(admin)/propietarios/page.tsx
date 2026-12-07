'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioPropietario } from '@/src/components/formularios/FormularioPropietario';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaPropietarios } from '@/src/components/tablas/TablaPropietarios';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearEstadoRegistro,
  formatearFechaDetalle,
  formatearFechaSimpleDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  actualizarPropietario,
  archivarPropietario,
  crearPropietario,
  eliminarPropietario,
  listarPropietarios,
  reactivarPropietario,
} from '@/src/services/propietarios.service';
import {
  EstadoRegistro,
  MetadatosPaginacion,
} from '@/src/types/api.types';
import {
  ActualizarPropietarioPayload,
  CrearPropietarioPayload,
  Propietario,
} from '@/src/types/propietarios.types';

type AccionConfirmacion = 'archivar' | 'reactivar' | 'eliminar';

interface ConfirmacionPendiente {
  accion: AccionConfirmacion;
  propietario: Propietario;
}

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

export default function PropietariosPage() {
  const [propietarios, setPropietarios] = useState<Propietario[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [propietarioEdicion, setPropietarioEdicion] =
    useState<Propietario | null>(null);
  const [propietarioDetalle, setPropietarioDetalle] =
    useState<Propietario | null>(null);
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('ci_propietario');
  const [estadoRegistro, setEstadoRegistro] =
    useState<EstadoRegistro>('activos');
  const erroresFormulario = useErroresFormulario();

  async function cargarPropietarios(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    estadoActual = estadoRegistro,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarPropietarios({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
        estadoRegistro: estadoActual,
      });
      setPropietarios(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de propietarios',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearPropietarioPayload) {
    try {
      await crearPropietario(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarPropietarios(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear el propietario',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idPropietario: string,
    datos: ActualizarPropietarioPayload,
  ) {
    try {
      await actualizarPropietario(idPropietario, datos);
      erroresFormulario.limpiar();
      setPropietarioEdicion(null);
      setModalFormularioAbierto(false);
      await cargarPropietarios(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el propietario',
      );
      throw errorDesconocido;
    }
  }

  async function confirmarAccion() {
    if (!confirmacion) {
      return;
    }

    setProcesando(true);

    try {
      if (confirmacion.accion === 'archivar') {
        await archivarPropietario(confirmacion.propietario.id_propietario);
      }

      if (confirmacion.accion === 'reactivar') {
        await reactivarPropietario(confirmacion.propietario.id_propietario);
      }

      if (confirmacion.accion === 'eliminar') {
        await eliminarPropietario(confirmacion.propietario.id_propietario);
      }

      setConfirmacion(null);
      await cargarPropietarios(paginacion.pagina);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(errorDesconocido, 'No se pudo completar la accion'),
      );
    } finally {
      setProcesando(false);
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarPropietarios({
          pagina: 1,
          limite: 10,
          campoBusqueda: 'ci_propietario',
          estadoRegistro: 'activos',
        });

        if (estaMontado) {
          setPropietarios(respuesta.registros);
          setPaginacion(respuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de propietarios',
            ),
          );
        }
      } finally {
        if (estaMontado) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      estaMontado = false;
    };
  }, []);

  return (
    <ContenedorPagina
      titulo="Propietarios"
      descripcion="Gestion de propietarios con filtros por estado, detalle, exportacion y reactivacion."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setPropietarioEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nuevo propietario
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => cargarPropietarios(paginacion.pagina)}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'ci_propietario', etiqueta: 'CI' },
          { valor: 'nombres', etiqueta: 'Nombres' },
          { valor: 'apellidos', etiqueta: 'Apellidos' },
          { valor: 'correo', etiqueta: 'Correo' },
          { valor: 'telefono', etiqueta: 'Telefono' },
        ]}
        campoInicial="ci_propietario"
        estadoInicial="activos"
        mostrarFiltroEstado
        placeholder="Buscar propietario"
        alBuscar={(valor, campo, estado) => {
          const estadoActual = estado ?? 'activos';
          setBusqueda(valor);
          setCampoBusqueda(campo);
          setEstadoRegistro(estadoActual);
          void cargarPropietarios(1, valor, campo, estadoActual);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('ci_propietario');
          setEstadoRegistro('activos');
          void cargarPropietarios(1, '', 'ci_propietario', 'activos');
        }}
      />
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando propietarios" />
        ) : (
          <>
            <TablaPropietarios
              propietarios={propietarios}
              alVerDetalle={setPropietarioDetalle}
              alEditar={(propietario) => {
                erroresFormulario.limpiar();
                setPropietarioEdicion(propietario);
                setModalFormularioAbierto(true);
              }}
              alCambiarEstado={(propietario) =>
                setConfirmacion({
                  accion: propietario.es_activo_propietario
                    ? 'archivar'
                    : 'reactivar',
                  propietario,
                })
              }
              alEliminar={(propietario) =>
                setConfirmacion({ accion: 'eliminar', propietario })
              }
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarPropietarios(
                  pagina,
                  busqueda,
                  campoBusqueda,
                  estadoRegistro,
                )
              }
            />
          </>
        )}
      </section>
      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={propietarioEdicion ? 'Editar propietario' : 'Nuevo propietario'}
        descripcion="Completa la informacion del propietario."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setPropietarioEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioPropietario
          key={propietarioEdicion?.id_propietario ?? 'nuevo'}
          propietarioEdicion={propietarioEdicion}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setPropietarioEdicion(null);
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
      <ModalDetalleRegistro
        abierto={Boolean(propietarioDetalle)}
        titulo={
          propietarioDetalle
            ? `Propietario ${propietarioDetalle.ci_propietario}`
            : 'Detalle propietario'
        }
        nombreArchivo={
          propietarioDetalle
            ? `propietario-${propietarioDetalle.ci_propietario}`
            : 'propietario'
        }
        secciones={
          propietarioDetalle
            ? [
                {
                  titulo: 'Datos principales',
                  items: [
                    {
                      etiqueta: 'CI',
                      valor: propietarioDetalle.ci_propietario,
                    },
                    {
                      etiqueta: 'Nombres',
                      valor: propietarioDetalle.nombres_completo_propietario,
                    },
                    {
                      etiqueta: 'Apellidos',
                      valor:
                        propietarioDetalle.apellidos_completo_propietario,
                    },
                    {
                      etiqueta: 'Correo',
                      valor:
                        propietarioDetalle.correo_electronico_propietario ??
                        'Sin dato',
                    },
                    {
                      etiqueta: 'Telefono',
                      valor:
                        propietarioDetalle.telefono_propietario ?? 'Sin dato',
                    },
                    {
                      etiqueta: 'Fecha nacimiento',
                      valor: formatearFechaSimpleDetalle(
                        propietarioDetalle.fecha_nacimiento_propietario,
                      ),
                    },
                  ],
                },
                {
                  titulo: 'Estado y auditoria',
                  items: [
                    {
                      etiqueta: 'Estado',
                      valor: formatearEstadoRegistro(
                        propietarioDetalle.es_activo_propietario,
                      ),
                    },
                    {
                      etiqueta: 'Creado',
                      valor: formatearFechaDetalle(
                        propietarioDetalle.created_at,
                      ),
                    },
                    {
                      etiqueta: 'Actualizado',
                      valor: formatearFechaDetalle(
                        propietarioDetalle.updated_at,
                      ),
                    },
                    {
                      etiqueta: 'Archivado',
                      valor: formatearFechaDetalle(
                        propietarioDetalle.deleted_at,
                      ),
                    },
                  ],
                },
              ]
            : []
        }
        alCerrar={() => setPropietarioDetalle(null)}
      />
      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={
          confirmacion?.accion === 'archivar'
            ? 'Archivar propietario'
            : confirmacion?.accion === 'reactivar'
              ? 'Reactivar propietario'
              : 'Eliminar propietario'
        }
        mensaje={
          confirmacion?.accion === 'archivar'
            ? 'Seguro que deseas archivar este registro? Dejara de estar disponible en las listas activas, pero se conservara el historial.'
            : confirmacion?.accion === 'reactivar'
              ? 'Seguro que deseas reactivar este registro? Volvera a mostrarse en las listas activas.'
              : 'Seguro que deseas eliminar este registro de forma permanente? Esta accion no se puede deshacer y podrias perder informacion relacionada.'
        }
        textoConfirmar={
          confirmacion?.accion === 'archivar'
            ? 'Archivar'
            : confirmacion?.accion === 'reactivar'
              ? 'Reactivar'
              : 'Eliminar'
        }
        variante={
          confirmacion?.accion === 'eliminar' ? 'peligro' : 'secundario'
        }
        cargando={procesando}
        alCancelar={() => setConfirmacion(null)}
        alConfirmar={confirmarAccion}
      />
    </ContenedorPagina>
  );
}

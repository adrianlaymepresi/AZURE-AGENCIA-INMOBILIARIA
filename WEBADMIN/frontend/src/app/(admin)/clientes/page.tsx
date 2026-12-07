'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioCliente } from '@/src/components/formularios/FormularioCliente';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaClientes } from '@/src/components/tablas/TablaClientes';
import { useConfiguracionSistema } from '@/src/context/ConfiguracionSistemaContext';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearEstadoRegistro,
  formatearFechaDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import {
  actualizarCliente,
  archivarCliente,
  crearCliente,
  eliminarCliente,
  listarClientes,
  reactivarCliente,
} from '@/src/services/clientes.service';
import {
  EstadoRegistro,
  MetadatosPaginacion,
} from '@/src/types/api.types';
import {
  ActualizarClientePayload,
  Cliente,
  CrearClientePayload,
} from '@/src/types/clientes.types';

type AccionConfirmacion = 'archivar' | 'reactivar' | 'eliminar';

interface ConfirmacionPendiente {
  accion: AccionConfirmacion;
  cliente: Cliente;
}

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

export default function ClientesPage() {
  const { tipoCambioUsdBob } = useConfiguracionSistema();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [clienteEdicion, setClienteEdicion] = useState<Cliente | null>(null);
  const [clienteDetalle, setClienteDetalle] = useState<Cliente | null>(null);
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('ci_cliente');
  const [estadoRegistro, setEstadoRegistro] =
    useState<EstadoRegistro>('activos');
  const erroresFormulario = useErroresFormulario();

  async function cargarClientes(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    estadoActual = estadoRegistro,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarClientes({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
        estadoRegistro: estadoActual,
      });
      setClientes(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de clientes',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearClientePayload) {
    try {
      await crearCliente(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarClientes(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear el cliente',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idCliente: string,
    datos: ActualizarClientePayload,
  ) {
    try {
      await actualizarCliente(idCliente, datos);
      erroresFormulario.limpiar();
      setClienteEdicion(null);
      setModalFormularioAbierto(false);
      await cargarClientes(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el cliente',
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
        await archivarCliente(confirmacion.cliente.id_cliente);
      }

      if (confirmacion.accion === 'reactivar') {
        await reactivarCliente(confirmacion.cliente.id_cliente);
      }

      if (confirmacion.accion === 'eliminar') {
        await eliminarCliente(confirmacion.cliente.id_cliente);
      }

      setConfirmacion(null);
      await cargarClientes(paginacion.pagina);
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
        const respuesta = await listarClientes({
          pagina: 1,
          limite: 10,
          campoBusqueda: 'ci_cliente',
          estadoRegistro: 'activos',
        });

        if (estaMontado) {
          setClientes(respuesta.registros);
          setPaginacion(respuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de clientes',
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
      titulo="Clientes"
      descripcion="Gestion comercial de clientes con detalle, exportacion y reactivacion."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setClienteEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nuevo cliente
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => cargarClientes(paginacion.pagina)}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'ci_cliente', etiqueta: 'CI' },
          { valor: 'nombres', etiqueta: 'Nombres' },
          { valor: 'apellidos', etiqueta: 'Apellidos' },
          { valor: 'telefono', etiqueta: 'Telefono' },
          { valor: 'origen', etiqueta: 'Origen' },
        ]}
        campoInicial="ci_cliente"
        estadoInicial="activos"
        mostrarFiltroEstado
        placeholder="Buscar cliente"
        alBuscar={(valor, campo, estado) => {
          const estadoActual = estado ?? 'activos';
          setBusqueda(valor);
          setCampoBusqueda(campo);
          setEstadoRegistro(estadoActual);
          void cargarClientes(1, valor, campo, estadoActual);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('ci_cliente');
          setEstadoRegistro('activos');
          void cargarClientes(1, '', 'ci_cliente', 'activos');
        }}
      />
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando clientes" />
        ) : (
          <>
            <TablaClientes
              clientes={clientes}
              tipoCambioUsdBob={tipoCambioUsdBob}
              alVerDetalle={setClienteDetalle}
              alEditar={(cliente) => {
                erroresFormulario.limpiar();
                setClienteEdicion(cliente);
                setModalFormularioAbierto(true);
              }}
              alCambiarEstado={(cliente) =>
                setConfirmacion({
                  accion: cliente.es_activo_cliente ? 'archivar' : 'reactivar',
                  cliente,
                })
              }
              alEliminar={(cliente) =>
                setConfirmacion({ accion: 'eliminar', cliente })
              }
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarClientes(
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
        titulo={clienteEdicion ? 'Editar cliente' : 'Nuevo cliente'}
        descripcion="Completa la informacion del cliente."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setClienteEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioCliente
          key={clienteEdicion?.id_cliente ?? 'nuevo'}
          clienteEdicion={clienteEdicion}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setClienteEdicion(null);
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
        abierto={Boolean(clienteDetalle)}
        titulo={
          clienteDetalle
            ? `Cliente ${clienteDetalle.ci_cliente}`
            : 'Detalle cliente'
        }
        nombreArchivo={
          clienteDetalle ? `cliente-${clienteDetalle.ci_cliente}` : 'cliente'
        }
        secciones={
          clienteDetalle
            ? [
                {
                  titulo: 'Datos principales',
                  items: [
                    { etiqueta: 'CI', valor: clienteDetalle.ci_cliente },
                    {
                      etiqueta: 'Nombres',
                      valor: clienteDetalle.nombres_completo_cliente,
                    },
                    {
                      etiqueta: 'Apellidos',
                      valor: clienteDetalle.apellidos_completo_cliente,
                    },
                    {
                      etiqueta: 'Telefono',
                      valor: clienteDetalle.telefono_cliente ?? 'Sin dato',
                    },
                    {
                      etiqueta: 'Correo',
                      valor:
                        clienteDetalle.correo_electronico_cliente ?? 'Sin dato',
                    },
                    {
                      etiqueta: 'Zona preferida',
                      valor:
                        clienteDetalle.preferencia_zona_cliente ?? 'Sin dato',
                    },
                  ],
                },
                {
                  titulo: 'Seguimiento comercial',
                  items: [
                    {
                      etiqueta: 'Presupuesto maximo',
                      valor: formatearMontoDual(
                        clienteDetalle.presupuesto_max_cliente,
                        tipoCambioUsdBob,
                      ),
                    },
                    {
                      etiqueta: 'Origen',
                      valor: clienteDetalle.origen_cliente ?? 'Sin dato',
                    },
                    {
                      etiqueta: 'Fecha registro',
                      valor: formatearFechaDetalle(
                        clienteDetalle.fecha_registro_cliente,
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
                        clienteDetalle.es_activo_cliente,
                      ),
                    },
                    {
                      etiqueta: 'Creado',
                      valor: formatearFechaDetalle(clienteDetalle.created_at),
                    },
                    {
                      etiqueta: 'Actualizado',
                      valor: formatearFechaDetalle(clienteDetalle.updated_at),
                    },
                    {
                      etiqueta: 'Archivado',
                      valor: formatearFechaDetalle(clienteDetalle.deleted_at),
                    },
                  ],
                },
              ]
            : []
        }
        alCerrar={() => setClienteDetalle(null)}
      />
      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={
          confirmacion?.accion === 'archivar'
            ? 'Archivar cliente'
            : confirmacion?.accion === 'reactivar'
              ? 'Reactivar cliente'
              : 'Eliminar cliente'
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

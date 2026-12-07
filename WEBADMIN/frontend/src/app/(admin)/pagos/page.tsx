'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioContrato } from '@/src/components/formularios/FormularioContrato';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaContratosPago } from '@/src/components/tablas/TablaContratosPago';
import { useConfiguracionSistema } from '@/src/context/ConfiguracionSistemaContext';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  construirNombreArchivoContrato,
  construirSeccionesDetalleContrato,
} from '@/src/lib/utils/pagos';
import {
  actualizarContratoPago,
  crearContratoPago,
  eliminarContratoPago,
  listarContratosPago,
} from '@/src/services/pagos.service';
import { MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarContratoPayload,
  ContratoPago,
  CrearContratoPayload,
} from '@/src/types/pagos.types';

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

export default function PagosPage() {
  const router = useRouter();
  const { tipoCambioUsdBob } = useConfiguracionSistema();
  const [contratos, setContratos] = useState<ContratoPago[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('codigo_publico');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [contratoEdicion, setContratoEdicion] = useState<ContratoPago | null>(
    null,
  );
  const [contratoDetalle, setContratoDetalle] = useState<ContratoPago | null>(
    null,
  );
  const [contratoEliminar, setContratoEliminar] = useState<ContratoPago | null>(
    null,
  );
  const [procesando, setProcesando] = useState(false);
  const erroresFormulario = useErroresFormulario();

  async function cargarContratos(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarContratosPago({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
      });
      setContratos(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de contratos',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearContratoPayload) {
    try {
      await crearContratoPago(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarContratos(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear el contrato',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idContrato: string,
    datos: ActualizarContratoPayload,
  ) {
    try {
      await actualizarContratoPago(idContrato, datos);
      erroresFormulario.limpiar();
      setContratoEdicion(null);
      setModalFormularioAbierto(false);
      await cargarContratos(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el contrato',
      );
      throw errorDesconocido;
    }
  }

  async function confirmarEliminacion() {
    if (!contratoEliminar) {
      return;
    }

    setProcesando(true);

    try {
      await eliminarContratoPago(contratoEliminar.id_contrato_operacion);
      setContratoEliminar(null);
      await cargarContratos(
        contratos.length === 1 && paginacion.pagina > 1
          ? paginacion.pagina - 1
          : paginacion.pagina,
      );
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo eliminar el contrato seleccionado',
        ),
      );
    } finally {
      setProcesando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarContratosPago({
          pagina: 1,
          limite: 10,
          campoBusqueda: 'codigo_publico',
        });

        if (!activo) {
          return;
        }

        setContratos(respuesta.registros);
        setPaginacion(respuesta.paginacion);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo obtener la lista de contratos',
          ),
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      activo = false;
    };
  }, []);

  return (
    <ContenedorPagina
      titulo="Pagos"
      descripcion="Gestion de contratos y cuotas programadas por propiedad."
      acciones={
        <>
          <Boton
            type="button"
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setContratoEdicion(null);
              setModalFormularioAbierto(true);
            }}
          >
            Nuevo contrato
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarContratos(paginacion.pagina)}
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'codigo_publico', etiqueta: 'Codigo publico' },
          { valor: 'codigo_catastral', etiqueta: 'Codigo catastral' },
          { valor: 'titulo', etiqueta: 'Titulo propiedad' },
          { valor: 'propietario', etiqueta: 'Propietario' },
        ]}
        campoInicial="codigo_publico"
        placeholder="Buscar contrato por propiedad"
        alBuscar={(valor, campo) => {
          setBusqueda(valor);
          setCampoBusqueda(campo);
          void cargarContratos(1, valor, campo);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('codigo_publico');
          void cargarContratos(1, '', 'codigo_publico');
        }}
      />

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando contratos de pago" />
        ) : (
          <>
            <div className="mensaje-validacion">
              <strong>Reglas del apartado de contratos</strong>
              <ul>
                <li>Una propiedad solo puede tener un contrato de pagos registrado a la vez.</li>
                <li>Al crear el contrato, el estado de la propiedad cambia automaticamente a vendida, alquilada o anticretada segun la operacion.</li>
                <li>Si eliminas un contrato que nunca tuvo pagos con estado pagado, la propiedad vuelve a estado disponible.</li>
                <li>Si el contrato ya tiene al menos un pago pagado, la modalidad de pago queda bloqueada.</li>
                <li>El usuario colocador y el tipo de operacion se recuperan desde la propiedad y no se redefinen aqui.</li>
              </ul>
            </div>
            <TablaContratosPago
              contratos={contratos}
              tipoCambioUsdBob={tipoCambioUsdBob}
              alVerDetalle={setContratoDetalle}
              alEditar={(contrato) => {
                erroresFormulario.limpiar();
                setContratoEdicion(contrato);
                setModalFormularioAbierto(true);
              }}
              alGestionarPagos={(contrato) =>
                router.push(`/pagos/${contrato.id_contrato_operacion}`)
              }
              alEliminar={setContratoEliminar}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarContratos(pagina, busqueda, campoBusqueda)
              }
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={contratoEdicion ? 'Editar contrato' : 'Nuevo contrato'}
        descripcion="La propiedad solo puede tener un contrato activo en el sistema de pagos."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setContratoEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioContrato
          contratoEdicion={contratoEdicion}
          tipoCambioUsdBob={tipoCambioUsdBob}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setContratoEdicion(null);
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
        abierto={Boolean(contratoDetalle)}
        titulo={
          contratoDetalle?.propiedad
            ? `Contrato ${contratoDetalle.propiedad.codigo_publico_propiedad}`
            : 'Detalle contrato'
        }
        nombreArchivo={
          contratoDetalle
            ? construirNombreArchivoContrato(contratoDetalle)
            : 'contrato'
        }
        secciones={
          contratoDetalle
            ? construirSeccionesDetalleContrato(
                contratoDetalle,
                tipoCambioUsdBob,
              )
            : []
        }
        alCerrar={() => setContratoDetalle(null)}
      />

      <ModalConfirmacion
        abierto={Boolean(contratoEliminar)}
        titulo="Eliminar contrato"
        mensaje={
          contratoEliminar
            ? `Seguro que deseas eliminar el contrato de ${contratoEliminar.propiedad?.codigo_publico_propiedad ?? 'la propiedad seleccionada'}? Solo se permite si nunca tuvo pagos con estado pagado y la propiedad volvera a estado disponible.`
            : ''
        }
        textoConfirmar="Eliminar contrato"
        variante="peligro"
        cargando={procesando}
        alCancelar={() => setContratoEliminar(null)}
        alConfirmar={() => void confirmarEliminacion()}
      />
    </ContenedorPagina>
  );
}

'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CreditCard, Eye, RefreshCcw, X } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { TablaCuotasContrato } from '@/src/components/tablas/TablaCuotasContrato';
import { useConfiguracionSistema } from '@/src/context/ConfiguracionSistemaContext';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { formatearFechaSimpleDetalle } from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import {
  construirNombreArchivoContrato,
  construirSeccionesDetalleContrato,
  formatearEstadoPagoContrato,
  formatearModalidadPagoContrato,
} from '@/src/lib/utils/pagos';
import {
  construirResumenDireccion,
  construirResumenPropietario,
} from '@/src/lib/utils/propiedades';
import {
  anularPagoContrato,
  obtenerCronogramaPagosContrato,
  registrarPagoContrato,
} from '@/src/services/pagos.service';
import { ApiError } from '@/src/types/api.types';
import { CronogramaPagosContrato, CuotaContrato } from '@/src/types/pagos.types';

type EstadoFiltroCuota =
  | 'todos'
  | 'pendiente'
  | 'vencido'
  | 'pagado'
  | 'anulado'
  | 'pagables';

export default function PagosContratoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { tipoCambioUsdBob } = useConfiguracionSistema();
  const erroresFormulario = useErroresFormulario();
  const idContrato = Array.isArray(params.id) ? params.id[0] : params.id;
  const [cronograma, setCronograma] = useState<CronogramaPagosContrato | null>(
    null,
  );
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'cuota' | 'fecha_programada' | 'fecha_realizada'
  >('cuota');
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltroCuota>('todos');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoAplicado, setCampoAplicado] = useState<
    'cuota' | 'fecha_programada' | 'fecha_realizada'
  >('cuota');
  const [estadoAplicado, setEstadoAplicado] =
    useState<EstadoFiltroCuota>('todos');
  const [cuotaPagar, setCuotaPagar] = useState<CuotaContrato | null>(null);
  const [cuotaAnular, setCuotaAnular] = useState<CuotaContrato | null>(null);
  const [observacionesPago, setObservacionesPago] = useState('');
  const [idPagoProcesando, setIdPagoProcesando] = useState<string | null>(null);
  const [mostrarDetalleContrato, setMostrarDetalleContrato] = useState(false);

  async function cargarCronograma() {
    if (!idContrato) {
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const respuesta = await obtenerCronogramaPagosContrato(idContrato);
      setCronograma(respuesta);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener el cronograma de pagos del contrato',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      if (!idContrato) {
        return;
      }

      try {
        const respuesta = await obtenerCronogramaPagosContrato(idContrato);

        if (!activo) {
          return;
        }

        setCronograma(respuesta);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo obtener el cronograma de pagos del contrato',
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
  }, [idContrato]);

  const cuotasFiltradas = useMemo(() => {
    const cuotas = cronograma?.cuotas ?? [];
    const patron = busquedaAplicada.trim().toUpperCase();

    return cuotas.filter((cuota) => {
      if (estadoAplicado !== 'todos') {
        if (estadoAplicado === 'pagables' && !cuota.puede_pagar) {
          return false;
        }

        if (
          estadoAplicado !== 'pagables' &&
          cuota.estado_pago !== estadoAplicado
        ) {
          return false;
        }
      }

      if (!patron) {
        return true;
      }

      if (campoAplicado === 'cuota') {
        return String(cuota.numero_cuota_pago).includes(patron);
      }

      if (campoAplicado === 'fecha_realizada') {
        return (cuota.fecha_realizada_pago ?? '').includes(patron);
      }

      return cuota.fecha_programada_pago.includes(patron);
    });
  }, [busquedaAplicada, campoAplicado, cronograma?.cuotas, estadoAplicado]);

  const contrato = cronograma?.contrato ?? null;

  async function manejarRegistrarPago() {
    if (!idContrato || !cuotaPagar) {
      return;
    }

    if (!cuotaPagar.puede_pagar) {
      erroresFormulario.mostrar(
        new ApiError('La cuota seleccionada no esta habilitada para pago', 400, [
          {
            campo: 'numero_cuota_pago',
            mensajes: ['La cuota seleccionada no esta habilitada para pago'],
          },
        ]),
        'La cuota seleccionada no esta habilitada para pago',
      );
      return;
    }

    const identificador = `cuota-${cuotaPagar.numero_cuota_pago}`;
    setIdPagoProcesando(identificador);

    try {
      const respuesta = await registrarPagoContrato(idContrato, {
        observaciones_pago: observacionesPago.trim() || undefined,
      });
      setCronograma(respuesta);
      setCuotaPagar(null);
      setObservacionesPago('');
      erroresFormulario.limpiar();
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo registrar el pago de la cuota',
      );
    } finally {
      setIdPagoProcesando(null);
    }
  }

  async function manejarAnularPago() {
    if (!idContrato || !cuotaAnular?.id_pago) {
      return;
    }

    setIdPagoProcesando(cuotaAnular.id_pago);

    try {
      const respuesta = await anularPagoContrato(idContrato, cuotaAnular.id_pago);
      setCronograma(respuesta);
      setCuotaAnular(null);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo anular el pago seleccionado',
      );
    } finally {
      setIdPagoProcesando(null);
    }
  }

  function aplicarFiltros(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setBusquedaAplicada(busqueda.trim());
    setCampoAplicado(campoBusqueda);
    setEstadoAplicado(estadoFiltro);
  }

  function limpiarFiltros() {
    setBusqueda('');
    setCampoBusqueda('cuota');
    setEstadoFiltro('todos');
    setBusquedaAplicada('');
    setCampoAplicado('cuota');
    setEstadoAplicado('todos');
  }

  return (
    <ContenedorPagina
      titulo={
        contrato?.propiedad
          ? `Pagos de ${contrato.propiedad.codigo_publico_propiedad}`
          : 'Pagos del contrato'
      }
      descripcion={
        contrato?.propiedad
          ? `${contrato.propiedad.titulo_propiedad}. Aqui controlas cuotas, pagos y anulaciones dentro del plazo permitido.`
          : 'Cronograma de pagos del contrato seleccionado.'
      }
      acciones={
        <>
          <Boton
            type="button"
            variante="fantasma"
            icono={<ArrowLeft size={17} />}
            onClick={() => router.push('/pagos')}
          >
            Volver a contratos
          </Boton>
          {contrato ? (
            <Boton
              type="button"
              variante="secundario"
              icono={<Eye size={17} />}
              onClick={() => setMostrarDetalleContrato(true)}
            >
              Ver contrato
            </Boton>
          ) : null}
          <Boton
            type="button"
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarCronograma()}
          >
            Actualizar
          </Boton>
        </>
      }
    >
      {contrato ? (
        <section className="panel-tabla">
          <div className="selector-relacion__resumen">
            <strong>
              {contrato.propiedad?.codigo_publico_propiedad ?? 'Sin codigo'}
            </strong>
            <span>{contrato.propiedad?.titulo_propiedad ?? 'Sin titulo'}</span>
            <span>
              {construirResumenPropietario(contrato.propiedad?.propietario)}
            </span>
            <span>
              {construirResumenDireccion(contrato.propiedad?.direccion)}
            </span>
            <span>
              {formatearModalidadPagoContrato(contrato.modalidad_pago_contrato)} /{' '}
              {contrato.numero_cuotas_contrato} cuota(s)
            </span>
            <span>
              {formatearMontoDual(
                contrato.precio_cierre_contrato,
                tipoCambioUsdBob,
              )}
            </span>
          </div>
        </section>
      ) : null}

      <form className="barra-busqueda" onSubmit={aplicarFiltros}>
        <InputTexto
          etiqueta="Buscar cuota"
          ayuda="Opcional. Puedes buscar por numero de cuota o por fecha segun el filtro."
          value={busqueda}
          maxLength={40}
          placeholder="1 o 2026-05-12"
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
        <SelectCampo
          etiqueta="Filtrar por"
          ayuda="Obligatorio."
          value={campoBusqueda}
          required
          onChange={(evento) =>
            setCampoBusqueda(
              evento.target.value as
                | 'cuota'
                | 'fecha_programada'
                | 'fecha_realizada',
            )
          }
        >
          <option value="cuota">Numero de cuota</option>
          <option value="fecha_programada">Fecha programada</option>
          <option value="fecha_realizada">Fecha realizada</option>
        </SelectCampo>
        <SelectCampo
          etiqueta="Estado"
          ayuda="Obligatorio."
          value={estadoFiltro}
          required
          onChange={(evento) =>
            setEstadoFiltro(evento.target.value as EstadoFiltroCuota)
          }
        >
          <option value="todos">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="vencido">Vencidos</option>
          <option value="pagado">Pagados</option>
          <option value="anulado">Anulados</option>
          <option value="pagables">Habilitados para pago</option>
        </SelectCampo>
        <div className="barra-busqueda__acciones">
          <Boton type="submit" icono={<CreditCard size={17} />}>
            Buscar
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<X size={17} />}
            onClick={limpiarFiltros}
          >
            Limpiar
          </Boton>
        </div>
      </form>

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando cronograma de pagos" />
        ) : (
          <>
            <div className="mensaje-validacion">
              <strong>Reglas de pagos</strong>
              <ul>
                <li>Solo se habilita la siguiente cuota pendiente del contrato.</li>
                <li>Si la fecha programada ya paso, la cuota se muestra como vencida pero aun puede pagarse.</li>
                <li>Solo puedes anular el ultimo pago y unicamente el mismo dia en que fue registrado.</li>
                <li>Si existe al menos un pago con estado pagado, el contrato ya no debe eliminarse desde el listado principal.</li>
              </ul>
            </div>
            <TablaCuotasContrato
              cuotas={cuotasFiltradas}
              tipoCambioUsdBob={tipoCambioUsdBob}
              idPagoProcesando={idPagoProcesando}
              alPagar={(cuota) => {
                setObservacionesPago('');
                setCuotaPagar(cuota);
              }}
              alAnular={setCuotaAnular}
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={Boolean(cuotaPagar && contrato)}
        titulo={
          cuotaPagar ? `Registrar pago de cuota ${cuotaPagar.numero_cuota_pago}` : 'Registrar pago'
        }
        descripcion="El pago se registrara con la fecha de hoy segun la zona horaria del sistema."
        alCerrar={() => {
          setCuotaPagar(null);
          setObservacionesPago('');
        }}
      >
        <form
          className="formulario"
          onSubmit={(evento) => {
            evento.preventDefault();
            void manejarRegistrarPago();
          }}
        >
          <InputTexto
            etiqueta="Fecha programada"
            ayuda="Informativo."
            value={
              cuotaPagar
                ? formatearFechaSimpleDetalle(cuotaPagar.fecha_programada_pago)
                : ''
            }
            readOnly
          />
          <InputTexto
            etiqueta="Monto a pagar"
            ayuda="Informativo. El sistema toma el monto exacto de la cuota."
            value={
              cuotaPagar
                ? formatearMontoDual(cuotaPagar.monto_pago, tipoCambioUsdBob)
                : ''
            }
            readOnly
          />
          <InputTexto
            etiqueta="Estado actual"
            ayuda="Informativo."
            value={cuotaPagar ? formatearEstadoPagoContrato(cuotaPagar.estado_pago) : ''}
            readOnly
          />
          <TextareaCampo
            etiqueta="Observaciones del pago"
            ayuda="Opcional. Ejemplo: Pago realizado fuera de la fecha programada."
            value={observacionesPago}
            maxLength={300}
            rows={4}
            placeholder="Pago realizado fuera de la fecha programada."
            onChange={(evento) => setObservacionesPago(evento.target.value.slice(0, 300))}
          />
          <div className="formulario__acciones">
            <Boton
              type="submit"
              icono={<CreditCard size={18} />}
              cargando={
                idPagoProcesando ===
                (cuotaPagar ? `cuota-${cuotaPagar.numero_cuota_pago}` : null)
              }
            >
              Confirmar pago
            </Boton>
            <Boton
              type="button"
              variante="fantasma"
              icono={<X size={18} />}
              onClick={() => {
                setCuotaPagar(null);
                setObservacionesPago('');
              }}
            >
              Cancelar
            </Boton>
          </div>
        </form>
      </ModalFormulario>

      <ModalConfirmacion
        abierto={Boolean(cuotaAnular)}
        titulo="Anular pago"
        mensaje={
          cuotaAnular
            ? `Seguro que deseas anular la cuota ${cuotaAnular.numero_cuota_pago}? Solo se permite anular el ultimo pago y unicamente el mismo dia en que fue registrado.`
            : ''
        }
        textoConfirmar="Anular pago"
        variante="peligro"
        cargando={Boolean(
          cuotaAnular?.id_pago && idPagoProcesando === cuotaAnular.id_pago,
        )}
        alCancelar={() => setCuotaAnular(null)}
        alConfirmar={() => void manejarAnularPago()}
      />

      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />

      <ModalDetalleRegistro
        abierto={Boolean(mostrarDetalleContrato && contrato)}
        titulo={
          contrato?.propiedad
            ? `Contrato ${contrato.propiedad.codigo_publico_propiedad}`
            : 'Detalle contrato'
        }
        nombreArchivo={
          contrato ? construirNombreArchivoContrato(contrato) : 'contrato'
        }
        secciones={
          contrato
            ? construirSeccionesDetalleContrato(contrato, tipoCambioUsdBob)
            : []
        }
        alCerrar={() => setMostrarDetalleContrato(false)}
      />
    </ContenedorPagina>
  );
}

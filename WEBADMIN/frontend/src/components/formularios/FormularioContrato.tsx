'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  DollarSign,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { SelectorClienteContratoModal } from '@/src/components/seleccion/SelectorClienteContratoModal';
import { SelectorPropiedadContratoModal } from '@/src/components/seleccion/SelectorPropiedadContratoModal';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { obtenerFechaActualZonaHoraria } from '@/src/lib/utils/fechas';
import { limpiarTexto, normalizarDecimalNoNegativo } from '@/src/lib/utils/formularios';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import {
  calcularFechaFinContrato,
  calcularMontoCuotaDesdeTotal,
  construirResumenClienteContrato,
  describirReglaModalidad,
  formatearModalidadPagoContrato,
  obtenerFechaMinimaContrato,
  obtenerModalidadesSegunOperacion,
  obtenerNumeroCuotasContrato,
} from '@/src/lib/utils/pagos';
import {
  construirResumenPropietario,
  construirResumenUsuario,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { ApiError } from '@/src/types/api.types';
import { Cliente } from '@/src/types/clientes.types';
import {
  ActualizarContratoPayload,
  ClienteContrato,
  ContratoPago,
  CrearContratoPayload,
  PropiedadContrato,
} from '@/src/types/pagos.types';

interface FormularioContratoProps {
  contratoEdicion?: ContratoPago | null;
  tipoCambioUsdBob: number;
  alCrear: (datos: CrearContratoPayload) => Promise<void>;
  alActualizar: (
    idContrato: string,
    datos: ActualizarContratoPayload,
  ) => Promise<void>;
  alCancelar: () => void;
}

interface FormularioContratoDatos {
  modalidad_pago_contrato: 'contado' | 'cuotas';
  precio_cierre_contrato: string;
  fecha_inicio_contrato: string;
  observaciones_contrato: string;
}

function obtenerInicial(contrato?: ContratoPago | null): FormularioContratoDatos {
  return {
    modalidad_pago_contrato: contrato?.modalidad_pago_contrato ?? 'contado',
    precio_cierre_contrato:
      contrato?.precio_cierre_contrato !== undefined
        ? String(contrato.precio_cierre_contrato)
        : '',
    fecha_inicio_contrato:
      contrato?.fecha_inicio_contrato ?? obtenerFechaActualZonaHoraria(),
    observaciones_contrato: contrato?.observaciones_contrato ?? '',
  };
}

export function FormularioContrato({
  contratoEdicion,
  tipoCambioUsdBob,
  alCrear,
  alActualizar,
  alCancelar,
}: FormularioContratoProps) {
  const [formulario, setFormulario] = useState<FormularioContratoDatos>(
    obtenerInicial(contratoEdicion),
  );
  const [propiedadSeleccionada, setPropiedadSeleccionada] =
    useState<PropiedadContrato | null>(contratoEdicion?.propiedad ?? null);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<
    ClienteContrato | Cliente | null
  >(contratoEdicion?.cliente ?? null);
  const [selectorPropiedadAbierto, setSelectorPropiedadAbierto] = useState(false);
  const [selectorClienteAbierto, setSelectorClienteAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const erroresLocales = useErroresFormulario();
  const estaEditando = Boolean(contratoEdicion);
  const fechaHoy = obtenerFechaActualZonaHoraria();
  const fechaMinima = obtenerFechaMinimaContrato(fechaHoy);
  const tienePagosPagados = (contratoEdicion?.total_pagos_pagados ?? 0) > 0;

  const modalidadesDisponibles: Array<'contado' | 'cuotas'> =
    propiedadSeleccionada
      ? [...obtenerModalidadesSegunOperacion(
          propiedadSeleccionada.tipo_operacion_propiedad,
        )]
      : ['contado', 'cuotas'];

  const modalidadActiva = modalidadesDisponibles.includes(
    formulario.modalidad_pago_contrato,
  )
    ? formulario.modalidad_pago_contrato
    : modalidadesDisponibles[0];

  const numeroCuotas = obtenerNumeroCuotasContrato(modalidadActiva);
  const fechaFinContrato = calcularFechaFinContrato(
    formulario.fecha_inicio_contrato,
    modalidadActiva,
  );
  const montoCuota = formulario.precio_cierre_contrato
    ? calcularMontoCuotaDesdeTotal(
        Number(formulario.precio_cierre_contrato),
        numeroCuotas,
        1,
      )
    : null;

  const resumenPropiedad = useMemo(() => {
    if (!propiedadSeleccionada) {
      return 'Sin propiedad asignada';
    }

    return [
      propiedadSeleccionada.codigo_publico_propiedad,
      propiedadSeleccionada.codigo_catastral_propiedad ?? 'Sin catastral',
      propiedadSeleccionada.titulo_propiedad,
    ].join(' / ');
  }, [propiedadSeleccionada]);

  function mostrarErrorLocal(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function validarFormulario() {
    const errores: Array<{ campo: string; mensajes: string[] }> = [];

    if (!propiedadSeleccionada?.id_propiedad) {
      errores.push({
        campo: 'id_propiedad',
        mensajes: ['Debes asignar una propiedad antes de crear el contrato'],
      });
    }

    if (!clienteSeleccionado?.id_cliente) {
      errores.push({
        campo: 'id_cliente',
        mensajes: ['Debes asignar un cliente antes de continuar'],
      });
    }

    if (!formulario.fecha_inicio_contrato) {
      errores.push({
        campo: 'fecha_inicio_contrato',
        mensajes: ['Debes definir la fecha de inicio del contrato'],
      });
    }

    if (
      !estaEditando &&
      formulario.fecha_inicio_contrato &&
      (formulario.fecha_inicio_contrato < fechaMinima ||
        formulario.fecha_inicio_contrato > fechaHoy)
    ) {
      errores.push({
        campo: 'fecha_inicio_contrato',
        mensajes: [
          'La fecha de inicio debe estar entre hoy y un maximo de 5 dias atras',
        ],
      });
    }

    const precioCierre = Number(formulario.precio_cierre_contrato);
    if (
      !formulario.precio_cierre_contrato ||
      Number.isNaN(precioCierre) ||
      precioCierre <= 0
    ) {
      errores.push({
        campo: 'precio_cierre_contrato',
        mensajes: ['El precio de cierre debe ser mayor a cero'],
      });
    }

    if (errores.length > 0) {
      mostrarErrorLocal(
        'Hay informacion pendiente o invalida en el contrato',
        errores,
      );
      return false;
    }

    return true;
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!validarFormulario()) {
      return;
    }

    setEnviando(true);

    try {
      if (contratoEdicion) {
        await alActualizar(contratoEdicion.id_contrato_operacion, {
          id_cliente: clienteSeleccionado?.id_cliente,
          modalidad_pago_contrato: modalidadActiva,
          precio_cierre_contrato: Number(formulario.precio_cierre_contrato),
          observaciones_contrato: formulario.observaciones_contrato || undefined,
        });
      } else {
        await alCrear({
          id_propiedad: propiedadSeleccionada?.id_propiedad ?? '',
          id_cliente: clienteSeleccionado?.id_cliente ?? '',
          modalidad_pago_contrato: modalidadActiva,
          precio_cierre_contrato: Number(formulario.precio_cierre_contrato),
          fecha_inicio_contrato: formulario.fecha_inicio_contrato,
          observaciones_contrato: formulario.observaciones_contrato || undefined,
        });
        setFormulario(obtenerInicial());
        setPropiedadSeleccionada(null);
        setClienteSeleccionado(null);
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <form className="formulario formulario-grid" onSubmit={manejarEnvio}>
        <div className="formulario__bloque formulario__bloque--amplio">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Relaciones del contrato</h4>
              <p>
                Primero asigna la propiedad y luego el cliente. El usuario
                colocador siempre se recupera desde la propiedad y aqui solo se
                muestra como referencia.
              </p>
            </div>
          </div>

          <InputTexto
            etiqueta="Propiedad asignada"
            ayuda="Obligatorio. Solo se listan propiedades activas, sin contrato y con colocador."
            value={resumenPropiedad}
            readOnly
            required
          />
          <div className="formulario__acciones">
            {!estaEditando ? (
              <Boton
                type="button"
                variante="secundario"
                icono={<Search size={17} />}
                onClick={() => setSelectorPropiedadAbierto(true)}
              >
                {propiedadSeleccionada ? 'Cambiar propiedad' : 'Asignar propiedad'}
              </Boton>
            ) : null}
            {!estaEditando && propiedadSeleccionada ? (
              <Boton
                type="button"
                variante="fantasma"
                icono={<X size={17} />}
                onClick={() => setPropiedadSeleccionada(null)}
              >
                Quitar propiedad
              </Boton>
            ) : null}
          </div>

          {propiedadSeleccionada ? (
            <div className="selector-relacion__resumen">
              <strong>{propiedadSeleccionada.codigo_publico_propiedad}</strong>
              <span>
                {propiedadSeleccionada.codigo_catastral_propiedad ?? 'Sin catastral'} /{' '}
                {formatearTipoOperacionPropiedad(
                  propiedadSeleccionada.tipo_operacion_propiedad,
                )}
              </span>
              <span>{propiedadSeleccionada.titulo_propiedad}</span>
              <span>
                {construirResumenPropietario(propiedadSeleccionada.propietario)}
              </span>
            </div>
          ) : null}

          <InputTexto
            etiqueta="Cliente asignado"
            ayuda="Obligatorio. Busca el cliente correcto antes de guardar."
            value={construirResumenClienteContrato(clienteSeleccionado)}
            readOnly
            required
          />
          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              icono={<Search size={17} />}
              onClick={() => setSelectorClienteAbierto(true)}
            >
              {clienteSeleccionado ? 'Cambiar cliente' : 'Asignar cliente'}
            </Boton>
            {clienteSeleccionado ? (
              <Boton
                type="button"
                variante="fantasma"
                icono={<X size={17} />}
                onClick={() => setClienteSeleccionado(null)}
              >
                Quitar cliente
              </Boton>
            ) : null}
          </div>

          <InputTexto
            etiqueta="Usuario colocador"
            ayuda="Informativo. Si deseas cambiarlo, primero actualiza la propiedad."
            value={construirResumenUsuario(
              contratoEdicion?.colocador ?? propiedadSeleccionada?.colocador,
            )}
            readOnly
          />

          <InputTexto
            etiqueta="Tipo de operacion"
            ayuda="Informativo. Se recupera desde la propiedad seleccionada."
            value={
              propiedadSeleccionada
                ? formatearTipoOperacionPropiedad(
                    propiedadSeleccionada.tipo_operacion_propiedad,
                  )
                : 'Pendiente'
            }
            readOnly
          />
        </div>

        <div className="formulario__bloque formulario__bloque--amplio">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Condiciones economicas</h4>
              <p>
                El precio se guarda en dolares, pero tambien veras el calculo
                auxiliar en bolivianos usando el tipo de cambio configurado.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <DollarSign size={18} aria-hidden="true" />
            </span>
          </div>

          <InputTexto
            etiqueta="Precio base de la propiedad"
            ayuda="Informativo. Se recupera desde la propiedad antes de definir el precio de cierre."
            value={
              propiedadSeleccionada
                ? formatearMontoDual(
                    propiedadSeleccionada.precio_publicado_propiedad,
                    tipoCambioUsdBob,
                  )
                : 'Pendiente'
            }
            readOnly
          />

          <InputTexto
            etiqueta="Precio de cierre"
            ayuda="Obligatorio. Puedes ajustarlo luego de recuperar el precio base."
            value={formulario.precio_cierre_contrato}
            inputMode="decimal"
            maxLength={13}
            placeholder="120000.00"
            required
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                precio_cierre_contrato: normalizarDecimalNoNegativo(
                  evento.target.value,
                ),
              }))
            }
          />

          <InputTexto
            etiqueta="Equivalente referencial"
            ayuda="Informativo. Usa el tipo de cambio configurado en el sistema."
            value={
              formulario.precio_cierre_contrato
                ? formatearMontoDual(
                    Number(formulario.precio_cierre_contrato),
                    tipoCambioUsdBob,
                  )
                : 'Pendiente'
            }
            readOnly
          />

          <SelectCampo
            etiqueta="Modalidad de pago"
            ayuda={
              tienePagosPagados
                ? 'Informativo. La modalidad ya no puede cambiarse porque el contrato tiene al menos un pago pagado.'
                : propiedadSeleccionada
                ? describirReglaModalidad(
                    propiedadSeleccionada.tipo_operacion_propiedad,
                  )
                : 'Obligatorio. Primero selecciona la propiedad.'
            }
            value={modalidadActiva}
            required
            disabled={!propiedadSeleccionada || tienePagosPagados}
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                modalidad_pago_contrato: evento.target.value as 'contado' | 'cuotas',
              }))
            }
          >
            {modalidadesDisponibles.map((modalidad) => (
              <option key={modalidad} value={modalidad}>
                {formatearModalidadPagoContrato(modalidad)}
              </option>
            ))}
          </SelectCampo>

          <InputTexto
            etiqueta="Numero de cuotas"
            ayuda={
              tienePagosPagados
                ? 'Informativo. Se mantiene segun la modalidad ya consolidada por los pagos realizados.'
                : 'Informativo. El sistema lo define automaticamente segun la modalidad.'
            }
            value={String(numeroCuotas)}
            readOnly
          />

          <InputTexto
            etiqueta="Monto por cuota"
            ayuda="Informativo. Si es pago unico, se muestra el monto completo."
            value={
              montoCuota !== null
                ? formatearMontoDual(montoCuota, tipoCambioUsdBob)
                : 'Pendiente'
            }
            readOnly
          />
        </div>

        <div className="formulario__bloque formulario__bloque--amplio">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Fechas y seguimiento</h4>
              <p>
                La fecha de inicio solo se define al crear el contrato. La
                fecha de fin se calcula automaticamente.
              </p>
            </div>
          </div>

          <InputTexto
            etiqueta="Fecha de inicio"
            ayuda={
              estaEditando
                ? 'Informativo. Una vez creado el contrato, esta fecha no se puede modificar.'
                : 'Obligatorio. Debe ser hoy o hasta 5 dias atras.'
            }
            type="date"
            value={formulario.fecha_inicio_contrato}
            min={fechaMinima}
            max={fechaHoy}
            required
            readOnly={estaEditando}
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                fecha_inicio_contrato: evento.target.value,
              }))
            }
          />

          <InputTexto
            etiqueta="Fecha de fin"
            ayuda="Informativo. Se calcula automaticamente segun la modalidad de pago."
            type="date"
            value={fechaFinContrato}
            readOnly
          />

          <TextareaCampo
            etiqueta="Observaciones"
            ayuda="Opcional. Ejemplo: Cliente solicita mantener el cierre en dolares billete."
            value={formulario.observaciones_contrato}
            maxLength={400}
            rows={4}
            placeholder="Cliente solicita mantener el cierre en dolares billete."
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                observaciones_contrato: limpiarTexto(evento.target.value, 400),
              }))
            }
          />
        </div>

        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={estaEditando ? <Pencil size={18} /> : <Check size={18} />}
            cargando={enviando}
          >
            {estaEditando ? 'Guardar contrato' : 'Crear contrato'}
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<X size={18} />}
            onClick={alCancelar}
          >
            Cancelar
          </Boton>
        </div>
      </form>

      <SelectorPropiedadContratoModal
        abierto={selectorPropiedadAbierto}
        alCerrar={() => setSelectorPropiedadAbierto(false)}
        alSeleccionar={(propiedad) => {
          setPropiedadSeleccionada(propiedad);
          setFormulario((actual) => ({
            ...actual,
            modalidad_pago_contrato:
              propiedad.tipo_operacion_propiedad === 'alquiler'
                ? 'cuotas'
                : 'contado',
            precio_cierre_contrato: String(propiedad.precio_publicado_propiedad),
          }));
          setSelectorPropiedadAbierto(false);
        }}
      />

      <SelectorClienteContratoModal
        abierto={selectorClienteAbierto}
        alCerrar={() => setSelectorClienteAbierto(false)}
        alSeleccionar={(cliente) => {
          setClienteSeleccionado(cliente);
          setSelectorClienteAbierto(false);
        }}
      />

      <ModalErroresFormulario
        abierto={erroresLocales.abierto}
        mensaje={erroresLocales.mensaje}
        errores={erroresLocales.errores}
        alCerrar={erroresLocales.limpiar}
      />
    </>
  );
}

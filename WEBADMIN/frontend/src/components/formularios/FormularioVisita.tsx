'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  Pencil,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { SelectorAsesorVisitaModal } from '@/src/components/seleccion/SelectorAsesorVisitaModal';
import { SelectorClienteVisitaModal } from '@/src/components/seleccion/SelectorClienteVisitaModal';
import { SelectorPropiedadVisitaModal } from '@/src/components/seleccion/SelectorPropiedadVisitaModal';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { ApiError } from '@/src/types/api.types';
import {
  ActualizarVisitaPayload,
  AsesorVisita,
  ClienteVisita,
  CrearVisitaPayload,
  DisponibilidadVisita,
  PropiedadVisita,
  Visita,
} from '@/src/types/visitas.types';
import {
  DURACIONES_VISITA,
  ESTADOS_CITA_CREABLES,
  construirDetallePropiedadVisita,
  construirResumenAsesor,
  construirResumenCliente,
  formatearEstadoCita,
  formatearRangoHorarioVisita,
  generarOpcionesHoraDisponibles,
  normalizarLugarEncuentro,
  normalizarNotaVisita,
  obtenerFechaHoraMinimaVisita,
  obtenerFechaMinimaVisita,
  obtenerFechaLocalDesdeIso,
  obtenerHoraLocalDesdeIso,
} from '@/src/lib/utils/visitas';
import { consultarDisponibilidadVisita } from '@/src/services/visitas.service';
import { obtenerMensajeError } from '@/src/lib/utils/errores';

interface FormularioVisitaProps {
  visitaEdicion?: Visita | null;
  alCrear: (datos: CrearVisitaPayload) => Promise<void>;
  alActualizar: (
    idCita: string,
    datos: ActualizarVisitaPayload,
  ) => Promise<void>;
  alCancelarEdicion: () => void;
}

type EstadoCitaEditable = 'pendiente' | 'confirmada';

interface FormularioVisitaDatos {
  fecha_cita: string;
  hora_inicio_cita: string;
  duracion_minutos_cita: 180 | 210 | 240;
  lugar_encuentro_cita: string;
  estado_cita: EstadoCitaEditable;
  nota_cita: string;
}

function obtenerEstadoInicial(visita?: Visita | null): EstadoCitaEditable {
  return visita?.estado_cita === 'confirmada' ? 'confirmada' : 'pendiente';
}

function obtenerDuracionInicial(
  visita?: Visita | null,
): FormularioVisitaDatos['duracion_minutos_cita'] {
  if (
    visita?.duracion_minutos_cita === 180 ||
    visita?.duracion_minutos_cita === 210 ||
    visita?.duracion_minutos_cita === 240
  ) {
    return visita.duracion_minutos_cita;
  }

  return 180;
}

function obtenerClienteAnonimoInicial(visita?: Visita | null) {
  return Boolean(visita && visita.id_cliente === null);
}

function obtenerFormularioInicial(visita?: Visita | null): FormularioVisitaDatos {
  return {
    fecha_cita: visita ? obtenerFechaLocalDesdeIso(visita.fecha_inicio_cita) : '',
    hora_inicio_cita: visita ? obtenerHoraLocalDesdeIso(visita.fecha_inicio_cita) : '',
    duracion_minutos_cita: obtenerDuracionInicial(visita),
    lugar_encuentro_cita: visita?.lugar_encuentro_cita ?? '',
    estado_cita: obtenerEstadoInicial(visita),
    nota_cita: visita?.nota_cita ?? '',
  };
}

export function FormularioVisita({
  visitaEdicion,
  alCrear,
  alActualizar,
  alCancelarEdicion,
}: FormularioVisitaProps) {
  const [formulario, setFormulario] = useState<FormularioVisitaDatos>(
    obtenerFormularioInicial(visitaEdicion),
  );
  const [asesorSeleccionado, setAsesorSeleccionado] = useState<AsesorVisita | null>(
    visitaEdicion?.asesor ?? null,
  );
  const [clienteSeleccionado, setClienteSeleccionado] = useState<ClienteVisita | null>(
    visitaEdicion?.cliente ?? null,
  );
  const [usaClienteAnonimo, setUsaClienteAnonimo] = useState(
    obtenerClienteAnonimoInicial(visitaEdicion),
  );
  const [propiedadSeleccionada, setPropiedadSeleccionada] = useState<PropiedadVisita | null>(
    visitaEdicion?.propiedad ?? null,
  );
  const [selectorAsesorAbierto, setSelectorAsesorAbierto] = useState(false);
  const [selectorClienteAbierto, setSelectorClienteAbierto] = useState(false);
  const [selectorPropiedadAbierto, setSelectorPropiedadAbierto] = useState(false);
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadVisita | null>(
    null,
  );
  const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false);
  const [mensajeDisponibilidad, setMensajeDisponibilidad] = useState<string | null>(
    null,
  );
  const [enviando, setEnviando] = useState(false);
  const erroresLocales = useErroresFormulario();
  const estaEditando = Boolean(visitaEdicion);

  const resumenAsesor = useMemo(
    () => construirResumenAsesor(asesorSeleccionado),
    [asesorSeleccionado],
  );
  const resumenCliente = useMemo(
    () =>
      construirResumenCliente(clienteSeleccionado, {
        clienteAnonimo: usaClienteAnonimo,
      }),
    [clienteSeleccionado, usaClienteAnonimo],
  );
  const resumenPropiedad = useMemo(
    () => construirDetallePropiedadVisita(propiedadSeleccionada),
    [propiedadSeleccionada],
  );
  const idPropiedadSeleccionada = propiedadSeleccionada?.id_propiedad ?? null;
  const tienePropiedadSeleccionada = Boolean(idPropiedadSeleccionada);
  const opcionesHora = useMemo(
    () =>
      formulario.fecha_cita
        ? generarOpcionesHoraDisponibles(
            formulario.fecha_cita,
            formulario.duracion_minutos_cita,
            disponibilidad?.bloques_ocupados ?? [],
          )
        : [],
    [disponibilidad?.bloques_ocupados, formulario.duracion_minutos_cita, formulario.fecha_cita],
  );
  const bloquesMismaPropiedad = idPropiedadSeleccionada
    ? (disponibilidad?.bloques_ocupados ?? []).filter(
        (bloque) => bloque.id_propiedad === idPropiedadSeleccionada,
      )
    : [];
  const bloquesOtrasPropiedades = (disponibilidad?.bloques_ocupados ?? []).filter(
    (bloque) => bloque.id_propiedad !== idPropiedadSeleccionada,
  );
  const estadosDisponibles = ESTADOS_CITA_CREABLES;
  const fechaHoraMinimaVisita = useMemo(() => obtenerFechaHoraMinimaVisita(), []);

  const horaInicioVisible = opcionesHora.some(
    (opcion) => opcion.valor === formulario.hora_inicio_cita,
  )
    ? formulario.hora_inicio_cita
    : '';

  useEffect(() => {
    let activo = true;

    async function cargarDisponibilidad() {
      if (
        !asesorSeleccionado?.id_usuario ||
        !formulario.fecha_cita
      ) {
        setDisponibilidad(null);
        setMensajeDisponibilidad(null);
        return;
      }

      setCargandoDisponibilidad(true);
      setMensajeDisponibilidad(null);

      try {
        const respuesta = await consultarDisponibilidadVisita({
          id_usuario_asesor: asesorSeleccionado.id_usuario,
          id_propiedad: idPropiedadSeleccionada ?? undefined,
          fecha_cita: formulario.fecha_cita,
          id_cita_excluir: visitaEdicion?.id_cita,
        });

        if (!activo) {
          return;
        }

        setDisponibilidad(respuesta);
        if (respuesta.bloques_ocupados.length === 0) {
          setMensajeDisponibilidad(
            tienePropiedadSeleccionada
              ? 'No hay otras citas activas ese dia ni para la propiedad ni para el asesor.'
              : 'El asesor no tiene otras citas activas ese dia. Selecciona una propiedad disponible para validar tambien cruces de la propiedad.',
          );
        } else {
          setMensajeDisponibilidad(
            tienePropiedadSeleccionada
              ? `Se detectaron ${respuesta.bloques_ocupados.length} bloque(s) ocupado(s) ese dia. El horario se filtrara automaticamente para evitar cruces del asesor o de la propiedad.`
              : `El asesor ya tiene ${respuesta.bloques_ocupados.length} bloque(s) ocupado(s) ese dia en otras propiedades. Selecciona una propiedad disponible para completar la validacion.`,
          );
        }
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setDisponibilidad(null);
        setMensajeDisponibilidad(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo consultar la disponibilidad del horario',
          ),
        );
      } finally {
        if (activo) {
          setCargandoDisponibilidad(false);
        }
      }
    }

    void cargarDisponibilidad();

    return () => {
      activo = false;
    };
  }, [
    asesorSeleccionado?.id_usuario,
    formulario.fecha_cita,
    idPropiedadSeleccionada,
    tienePropiedadSeleccionada,
    visitaEdicion?.id_cita,
  ]);

  function mostrarErroresLocales(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function validarFormulario() {
    const errores: Array<{ campo: string; mensajes: string[] }> = [];

    if (!asesorSeleccionado?.id_usuario) {
      errores.push({
        campo: 'id_usuario_asesor',
        mensajes: ['Debes asignar un asesor antes de continuar'],
      });
    }

    if (!propiedadSeleccionada?.id_propiedad) {
      errores.push({
        campo: 'id_propiedad',
        mensajes: ['Debes asignar una propiedad disponible vinculada al asesor'],
      });
    }

    if (!clienteSeleccionado?.id_cliente && !usaClienteAnonimo) {
      errores.push({
        campo: 'id_cliente',
        mensajes: ['Debes asignar un cliente o usar la opcion CLIENTE ANONIMO'],
      });
    }

    if (!formulario.fecha_cita) {
      errores.push({
        campo: 'fecha_cita',
        mensajes: ['Debes seleccionar la fecha de la cita'],
      });
    }

    if (!formulario.hora_inicio_cita) {
      errores.push({
        campo: 'hora_inicio_cita',
        mensajes: ['Debes seleccionar un horario disponible'],
      });
    }

    if (
      formulario.hora_inicio_cita &&
      !opcionesHora.some((opcion) => opcion.valor === formulario.hora_inicio_cita)
    ) {
      errores.push({
        campo: 'hora_inicio_cita',
        mensajes: ['El horario elegido ya no se encuentra disponible'],
      });
    }

    if (errores.length > 0) {
      mostrarErroresLocales(
        'Hay campos pendientes o inconsistentes en la cita',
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
      const idCliente = usaClienteAnonimo
        ? null
        : (clienteSeleccionado?.id_cliente ?? null);

      if (visitaEdicion) {
        await alActualizar(visitaEdicion.id_cita, {
          id_usuario_asesor: asesorSeleccionado?.id_usuario,
          id_propiedad: propiedadSeleccionada?.id_propiedad,
          id_cliente: idCliente,
          fecha_cita: formulario.fecha_cita,
          hora_inicio_cita: formulario.hora_inicio_cita,
          duracion_minutos_cita: formulario.duracion_minutos_cita,
          lugar_encuentro_cita: formulario.lugar_encuentro_cita || undefined,
          estado_cita: formulario.estado_cita,
          nota_cita: formulario.nota_cita || undefined,
        });
      } else {
        await alCrear({
          id_usuario_asesor: asesorSeleccionado?.id_usuario ?? '',
          id_propiedad: propiedadSeleccionada?.id_propiedad ?? '',
          id_cliente: idCliente,
          fecha_cita: formulario.fecha_cita,
          hora_inicio_cita: formulario.hora_inicio_cita,
          duracion_minutos_cita: formulario.duracion_minutos_cita,
          lugar_encuentro_cita: formulario.lugar_encuentro_cita || undefined,
          estado_cita:
            formulario.estado_cita === 'confirmada' ? 'confirmada' : 'pendiente',
          nota_cita: formulario.nota_cita || undefined,
        });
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
              <h4>Relaciones de la cita</h4>
              <p>
                Primero asigna el asesor. A partir de eso podras elegir solo
                propiedades disponibles vinculadas a ese usuario y luego el cliente
                correcto o CLIENTE ANONIMO si aun no tienes sus datos.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <UserRound size={18} aria-hidden="true" />
            </span>
          </div>

          <InputTexto
            etiqueta="Asesor asignado"
            ayuda="Obligatorio. Busca por carnet o nombre."
            value={resumenAsesor}
            readOnly
            required
          />
          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              icono={<Search size={17} />}
              onClick={() => setSelectorAsesorAbierto(true)}
            >
              {asesorSeleccionado ? 'Cambiar asesor' : 'Asignar asesor'}
            </Boton>
            {asesorSeleccionado ? (
              <Boton
                type="button"
                variante="fantasma"
                icono={<X size={17} />}
                onClick={() => {
                  setAsesorSeleccionado(null);
                  setPropiedadSeleccionada(null);
                }}
              >
                Quitar asesor
              </Boton>
            ) : null}
          </div>

          <InputTexto
            etiqueta="Propiedad asignada"
            ayuda="Obligatorio. Solo se mostraran propiedades disponibles donde el asesor sea captador o colocador."
            value={resumenPropiedad}
            readOnly
            required
          />
          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              icono={<Search size={17} />}
              disabled={!asesorSeleccionado}
              onClick={() => setSelectorPropiedadAbierto(true)}
            >
              {propiedadSeleccionada ? 'Cambiar propiedad' : 'Asignar propiedad'}
            </Boton>
            {propiedadSeleccionada ? (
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

          <InputTexto
            etiqueta="Cliente asignado"
            ayuda="Opcional. Puedes asignar un cliente real o registrar la visita como CLIENTE ANONIMO."
            value={resumenCliente}
            readOnly
          />
          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              icono={<Search size={17} />}
              onClick={() => setSelectorClienteAbierto(true)}
            >
              {clienteSeleccionado || usaClienteAnonimo
                ? 'Cambiar cliente'
                : 'Asignar cliente'}
            </Boton>
            {clienteSeleccionado ? (
              <Boton
                type="button"
                variante="fantasma"
                icono={<X size={17} />}
                onClick={() => {
                  setClienteSeleccionado(null);
                  setUsaClienteAnonimo(false);
                }}
              >
                Quitar cliente
              </Boton>
            ) : null}
            {usaClienteAnonimo ? (
              <Boton
                type="button"
                variante="fantasma"
                icono={<X size={17} />}
                onClick={() => setUsaClienteAnonimo(false)}
              >
                Quitar cliente anonimo
              </Boton>
            ) : null}
          </div>
        </div>

        <div className="formulario__bloque formulario__bloque--amplio">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Agenda de la cita</h4>
              <p>
                El sistema trabaja con bloques de media hora y calcula la hora
                fin automaticamente en funcion de duraciones entre 180 y 240
                minutos.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <CalendarClock size={18} aria-hidden="true" />
            </span>
          </div>

          <InputTexto
            etiqueta="Fecha de la cita"
            ayuda={`Obligatorio. Debe respetar una anticipacion minima de 24 horas. Desde ${fechaHoraMinimaVisita.fecha} a las ${fechaHoraMinimaVisita.hora} en horario Bolivia.`}
            type="date"
            min={obtenerFechaMinimaVisita()}
            value={formulario.fecha_cita}
            required
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                fecha_cita: evento.target.value,
              }))
            }
          />

          <SelectCampo
            etiqueta="Duracion"
            ayuda="Obligatorio. Solo se permiten 180, 210 o 240 minutos."
            value={String(formulario.duracion_minutos_cita)}
            required
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                duracion_minutos_cita: Number(evento.target.value) as 180 | 210 | 240,
              }))
            }
          >
            {DURACIONES_VISITA.map((duracion) => (
              <option key={duracion} value={duracion}>
                {duracion} minutos
              </option>
            ))}
          </SelectCampo>

          <SelectCampo
            etiqueta="Hora de inicio"
            ayuda="Obligatorio. Solo se mostraran horarios validos, disponibles y con al menos 24 horas de anticipacion."
            value={horaInicioVisible}
            required
            disabled={!formulario.fecha_cita || !asesorSeleccionado || !propiedadSeleccionada}
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                hora_inicio_cita: evento.target.value,
              }))
            }
          >
            <option value="">Selecciona un horario</option>
            {opcionesHora.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </SelectCampo>

          <InputTexto
            etiqueta="Recordatorio"
            ayuda="Informativo. Se deja por defecto en 30 minutos para el asesor."
            value="30 minutos"
            readOnly
          />

          <InputTexto
            etiqueta="Lugar de encuentro"
            ayuda="Opcional. Ejemplo: Recepcion principal del edificio."
            value={formulario.lugar_encuentro_cita}
            maxLength={200}
            placeholder="Recepcion principal del edificio"
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                lugar_encuentro_cita: normalizarLugarEncuentro(
                  evento.target.value,
                ),
              }))
            }
          />

          {formulario.hora_inicio_cita ? (
            <div className="selector-relacion__resumen">
              <strong>Horario seleccionado</strong>
              <span>
                {`${formulario.fecha_cita} / ${formulario.hora_inicio_cita}`}
              </span>
              <span>
                {opcionesHora.find(
                  (opcion) => opcion.valor === formulario.hora_inicio_cita,
                )?.etiqueta ?? 'Horario pendiente'}
              </span>
            </div>
          ) : null}

          <div className="agenda-disponibilidad">
            <strong>Disponibilidad del dia</strong>
            {cargandoDisponibilidad ? (
              <span>Consultando horarios ocupados...</span>
            ) : (
              <span>
                {mensajeDisponibilidad ??
                  'Selecciona asesor y fecha para revisar la agenda del dia. Cuando elijas la propiedad disponible, la validacion sera completa.'}
              </span>
            )}
            <span>
              La agenda solo habilita citas desde 24 horas despues del momento actual en Bolivia.
            </span>
            {disponibilidad?.bloques_ocupados?.length ? (
              <div className="agenda-disponibilidad__resumen">
                {propiedadSeleccionada ? (
                  <>
                    <span>
                      Misma propiedad ocupada: {bloquesMismaPropiedad.length}
                    </span>
                    <span>
                      Otras propiedades del asesor: {bloquesOtrasPropiedades.length}
                    </span>
                  </>
                ) : (
                  <span>
                    Otras propiedades ocupadas del asesor: {bloquesOtrasPropiedades.length}
                  </span>
                )}
              </div>
            ) : null}
            {disponibilidad?.bloques_ocupados?.length ? (
              <div className="agenda-disponibilidad__bloques">
                {disponibilidad.bloques_ocupados.map((bloque) => (
                  <article
                    className={`agenda-disponibilidad__bloque ${
                      bloque.id_propiedad === propiedadSeleccionada?.id_propiedad
                        ? 'agenda-disponibilidad__bloque--misma-propiedad'
                        : 'agenda-disponibilidad__bloque--otra-propiedad'
                    }`}
                    key={bloque.id_cita}
                  >
                    <strong>
                      {formatearRangoHorarioVisita(
                        bloque.fecha_inicio_cita,
                        bloque.fecha_fin_cita,
                      )}
                    </strong>
                    <span>
                      {bloque.id_propiedad === propiedadSeleccionada?.id_propiedad
                        ? 'Cruce en la misma propiedad'
                        : 'Otra propiedad del mismo asesor'}
                    </span>
                    <span>
                      {bloque.propiedad
                        ? `${bloque.propiedad.codigo_publico_propiedad} / ${bloque.propiedad.titulo_propiedad}`
                        : 'Propiedad ocupada'}
                    </span>
                    <span>{formatearEstadoCita(bloque.estado_cita)}</span>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="formulario__bloque formulario__bloque--amplio">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Estado y seguimiento</h4>
              <p>
                Desde el formulario solo puedes dejar la cita pendiente o
                confirmarla. Las acciones de cancelacion, realizacion o
                inasistencia se controlan desde la tabla segun la fecha y hora
                de la agenda.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <ClipboardCheck size={18} aria-hidden="true" />
            </span>
          </div>

          <SelectCampo
            etiqueta="Estado de la cita"
            ayuda="Obligatorio. En la creacion solo se permite pendiente o confirmada."
            value={formulario.estado_cita}
            required
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                estado_cita: evento.target.value as EstadoCitaEditable,
              }))
            }
          >
            {estadosDisponibles.map((estado) => (
              <option key={estado} value={estado}>
                {formatearEstadoCita(estado)}
              </option>
            ))}
          </SelectCampo>

          <TextareaCampo
            etiqueta="Nota de la cita"
            ayuda="Opcional. Sirve para registrar comentarios generales previos o de coordinacion."
            value={formulario.nota_cita}
            maxLength={400}
            rows={4}
            placeholder="Cliente interesado en ver la distribucion y la iluminacion."
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                nota_cita: normalizarNotaVisita(evento.target.value),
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
            {estaEditando ? 'Guardar cita' : 'Crear cita'}
          </Boton>
          <Boton
            variante="fantasma"
            type="button"
            icono={<X size={18} />}
            onClick={alCancelarEdicion}
          >
            Cancelar
          </Boton>
        </div>
      </form>

      <SelectorAsesorVisitaModal
        abierto={selectorAsesorAbierto}
        alCerrar={() => setSelectorAsesorAbierto(false)}
        alSeleccionar={(asesor) => {
          setAsesorSeleccionado((actual) => {
            if (actual?.id_usuario !== asesor.id_usuario) {
              setPropiedadSeleccionada(null);
            }
            return asesor;
          });
          setSelectorAsesorAbierto(false);
        }}
      />
      <SelectorClienteVisitaModal
        abierto={selectorClienteAbierto}
        alCerrar={() => setSelectorClienteAbierto(false)}
        alSeleccionar={(cliente) => {
          setClienteSeleccionado(cliente);
          setUsaClienteAnonimo(cliente === null);
          setSelectorClienteAbierto(false);
        }}
      />
      <SelectorPropiedadVisitaModal
        abierto={selectorPropiedadAbierto}
        idUsuarioAsesor={asesorSeleccionado?.id_usuario ?? null}
        alCerrar={() => setSelectorPropiedadAbierto(false)}
        alSeleccionar={(propiedad) => {
          setPropiedadSeleccionada(propiedad);
          setSelectorPropiedadAbierto(false);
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

'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Expand, Layers, Pencil, Plus, Search, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeValidacion } from '@/src/components/comunes/MensajeValidacion';
import { MapaSelectorDireccion } from '@/src/components/mapa/MapaSelectorDireccion';
import { MapaSelectorDireccionOsm } from '@/src/components/mapa/MapaSelectorDireccionOsm';
import { ModalAviso } from '@/src/components/modales/ModalAviso';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import {
  obtenerCapitalDepartamento,
  obtenerSelectorCiudad,
  OPCION_CIUDAD_OTRA,
  OPCIONES_DEPARTAMENTO_DIRECCION,
} from '@/src/lib/constants/direcciones';
import {
  limpiarTexto,
  PATRON_CALLE_DIRECCION,
  PATRON_CIUDAD_DIRECCION,
  PATRON_ZONA_DIRECCION,
} from '@/src/lib/utils/formularios';
import {
  buscarDireccionReversa,
  buscarDireccionesMapa,
  listarReferenciasDireccionesMapa,
} from '@/src/services/direcciones.service';
import { ErrorCampo } from '@/src/types/api.types';
import {
  ActualizarDireccionPayload,
  CrearDireccionPayload,
  DepartamentoDireccion,
  Direccion,
  DireccionReferenciaMapa,
  ProveedorMapaDireccion,
  ResultadoMapaDireccion,
} from '@/src/types/direcciones.types';

interface FormularioDireccionProps {
  direccionEdicion?: Direccion | null;
  alCrear: (datos: CrearDireccionPayload) => Promise<void>;
  alActualizar: (
    idDireccion: string,
    datos: ActualizarDireccionPayload,
  ) => Promise<void>;
  alCancelarEdicion: () => void;
}

interface EstadoFormularioDireccion {
  departamento_direccion: DepartamentoDireccion;
  selector_ciudad: string;
  ciudad_direccion: string;
  zona_direccion: string;
  calle_direccion: string;
  latitud_direccion: string;
  longitud_direccion: string;
}

interface AvisoMapa {
  titulo: string;
  mensaje: string;
}

function normalizarCiudadDireccion(valor: string, maximo = 80) {
  return limpiarTexto(
    valor
      .replace(
        /[^A-Za-z\u00C1-\u00DA\u00DC\u00D1\u00E1-\u00FA\u00FC\u00F1.' -]/g,
        '',
      )
      .replace(/\s+/g, ' ')
      .trimStart(),
    maximo,
  );
}

function normalizarZonaDireccion(valor: string, maximo = 80) {
  return limpiarTexto(
    valor
      .replace(
        /[^A-Za-z\u00C1-\u00DA\u00DC\u00D1\u00E1-\u00FA\u00FC\u00F10-9.,#/\- ]/g,
        '',
      )
      .replace(/\s+/g, ' ')
      .trimStart(),
    maximo,
  );
}

function normalizarCalleDireccion(valor: string, maximo = 150) {
  return limpiarTexto(
    valor
      .replace(
        /[^A-Za-z\u00C1-\u00DA\u00DC\u00D1\u00E1-\u00FA\u00FC\u00F10-9.,#/\- ]/g,
        '',
      )
      .replace(/\s+/g, ' ')
      .trimStart(),
    maximo,
  );
}

function normalizarCoordenada(valor: number) {
  return Number(valor.toFixed(8));
}

function formatearCoordenadaTexto(valor: number | null | undefined) {
  return typeof valor === 'number' ? valor.toFixed(8) : '';
}

function obtenerInicial(
  direccion?: Direccion | null,
): EstadoFormularioDireccion {
  const departamento = direccion?.departamento_direccion ?? 'LA PAZ';
  const ciudad =
    direccion?.ciudad_direccion ?? obtenerCapitalDepartamento(departamento);

  return {
    departamento_direccion: departamento,
    selector_ciudad: obtenerSelectorCiudad(departamento, ciudad),
    ciudad_direccion: ciudad,
    zona_direccion: direccion?.zona_direccion ?? '',
    calle_direccion: direccion?.calle_direccion ?? '',
    latitud_direccion: formatearCoordenadaTexto(direccion?.latitud_direccion),
    longitud_direccion: formatearCoordenadaTexto(
      direccion?.longitud_direccion,
    ),
  };
}

function construirResumenDireccionExistente(
  resultado: ResultadoMapaDireccion | null,
): ErrorCampo[] {
  if (!resultado?.direccion_existente) {
    return [];
  }

  const direccion = resultado.direccion_existente;

  return [
    {
      campo: 'calle_direccion',
      mensajes: [
        `${direccion.departamento_direccion}, ${direccion.ciudad_direccion}, ${direccion.zona_direccion ?? 'Sin zona'}, ${direccion.calle_direccion}`,
      ],
    },
  ];
}

function obtenerTituloAvisoMapa(mensaje: string) {
  const mensajeNormalizado = mensaje.toLowerCase();

  if (mensajeNormalizado.includes('facturacion')) {
    return 'Busqueda avanzada de pago';
  }

  if (mensajeNormalizado.includes('api de google maps')) {
    return 'API de Google Maps no disponible';
  }

  if (mensajeNormalizado.includes('openstreetmap')) {
    return 'OpenStreetMap no disponible';
  }

  if (mensajeNormalizado.includes('limite de consultas')) {
    return 'Limite de Google Maps alcanzado';
  }

  return 'Aviso de Google Maps';
}

export function FormularioDireccion({
  direccionEdicion,
  alCrear,
  alActualizar,
  alCancelarEdicion,
}: FormularioDireccionProps) {
  const [formulario, setFormulario] = useState(obtenerInicial(direccionEdicion));
  const [enviando, setEnviando] = useState(false);
  const [proveedorMapa, setProveedorMapa] =
    useState<ProveedorMapaDireccion>('google');
  const [mapaCompletoAbierto, setMapaCompletoAbierto] = useState(false);
  const [busquedaMapa, setBusquedaMapa] = useState('');
  const [buscandoMapa, setBuscandoMapa] = useState(false);
  const [consultandoCoordenadas, setConsultandoCoordenadas] = useState(false);
  const [resultadosMapa, setResultadosMapa] = useState<ResultadoMapaDireccion[]>(
    [],
  );
  const [referenciasMapa, setReferenciasMapa] = useState<DireccionReferenciaMapa[]>(
    [],
  );
  const [avisoMapa, setAvisoMapa] = useState<AvisoMapa | null>(null);
  const [resultadoSeleccionado, setResultadoSeleccionado] =
    useState<ResultadoMapaDireccion | null>(null);
  const estaEditando = Boolean(direccionEdicion);

  const latitud = useMemo(() => {
    if (!formulario.latitud_direccion) {
      return null;
    }

    return Number(formulario.latitud_direccion);
  }, [formulario.latitud_direccion]);

  const longitud = useMemo(() => {
    if (!formulario.longitud_direccion) {
      return null;
    }

    return Number(formulario.longitud_direccion);
  }, [formulario.longitud_direccion]);

  const capitalDepartamento = obtenerCapitalDepartamento(
    formulario.departamento_direccion,
  );
  const requiereCiudadManual =
    formulario.selector_ciudad === OPCION_CIUDAD_OTRA;
  const tieneUbicacionDuplicada = Boolean(resultadoSeleccionado?.ya_registrada);
  const erroresUbicacionDuplicada =
    construirResumenDireccionExistente(resultadoSeleccionado);
  const nombreProveedorMapa =
    proveedorMapa === 'google' ? 'Google Maps' : 'OpenStreetMap';
  const detalleUbicacionRegistrada = resultadoSeleccionado?.direccion_existente
    ? `${resultadoSeleccionado.direccion_existente.ciudad_direccion}, ${resultadoSeleccionado.direccion_existente.calle_direccion}`
    : null;

  function mostrarAvisoMapa(mensaje: string) {
    setAvisoMapa({
      titulo: obtenerTituloAvisoMapa(mensaje),
      mensaje,
    });
  }

  function aplicarResultadoMapa(resultado: ResultadoMapaDireccion) {
    const departamento =
      resultado.departamento_direccion ?? formulario.departamento_direccion;
    const capital = obtenerCapitalDepartamento(departamento);
    const ciudad =
      (resultado.ciudad_direccion ?? formulario.ciudad_direccion) || capital;
    const selectorCiudad = obtenerSelectorCiudad(departamento, ciudad);

    setFormulario((actual) => ({
      ...actual,
      departamento_direccion: departamento,
      selector_ciudad: selectorCiudad,
      ciudad_direccion: ciudad,
      zona_direccion: resultado.zona_direccion ?? actual.zona_direccion,
      calle_direccion: resultado.calle_direccion ?? actual.calle_direccion,
      latitud_direccion: resultado.latitud_direccion.toFixed(8),
      longitud_direccion: resultado.longitud_direccion.toFixed(8),
    }));
    setResultadoSeleccionado(resultado);
    setBusquedaMapa(resultado.direccion_formateada);
  }

  useEffect(() => {
    let activo = true;

    async function cargarReferencias() {
      try {
        const referencias = await listarReferenciasDireccionesMapa(
          direccionEdicion?.id_direccion,
        );

        if (activo) {
          setReferenciasMapa(referencias);
        }
      } catch (errorDesconocido) {
        if (activo) {
          setReferenciasMapa([]);
          mostrarAvisoMapa(
            errorDesconocido instanceof Error
              ? errorDesconocido.message
              : 'No se pudieron cargar las direcciones registradas en el mapa.',
          );
        }
      }
    }

    void cargarReferencias();

    return () => {
      activo = false;
    };
  }, [direccionEdicion]);

  async function consultarCoordenadas(
    latitudDireccion: number,
    longitudDireccion: number,
  ) {
    setConsultandoCoordenadas(true);

    try {
      const respuesta = await buscarDireccionReversa(
        normalizarCoordenada(latitudDireccion),
        normalizarCoordenada(longitudDireccion),
        direccionEdicion?.id_direccion,
        proveedorMapa,
      );

      aplicarResultadoMapa(respuesta.resultado);
    } catch (errorDesconocido) {
      mostrarAvisoMapa(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : 'No se pudo interpretar la ubicacion seleccionada',
      );
      setResultadoSeleccionado(null);
      setFormulario((actual) => ({
        ...actual,
        latitud_direccion: latitudDireccion.toFixed(8),
        longitud_direccion: longitudDireccion.toFixed(8),
      }));
    } finally {
      setConsultandoCoordenadas(false);
    }
  }

  async function manejarBuscarMapa() {
    if (busquedaMapa.trim().length < 3) {
      mostrarAvisoMapa(
        'Escribe al menos 3 caracteres para usar la busqueda avanzada de direcciones.',
      );
      return;
    }

    setBuscandoMapa(true);

    try {
      const respuesta = await buscarDireccionesMapa(
        busquedaMapa.trim(),
        direccionEdicion?.id_direccion,
        proveedorMapa,
      );

      setResultadosMapa(respuesta.resultados);

      if (respuesta.resultados.length > 0) {
        aplicarResultadoMapa(respuesta.resultados[0]);
      }
    } catch (errorDesconocido) {
      mostrarAvisoMapa(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : `No se pudo consultar ${nombreProveedorMapa}`,
      );
      setResultadosMapa([]);
    } finally {
      setBuscandoMapa(false);
    }
  }

  function cambiarProveedorMapa(nuevoProveedor: ProveedorMapaDireccion) {
    setProveedorMapa(nuevoProveedor);
    setResultadosMapa([]);
  }

  function renderizarSelectorProveedorMapa() {
    return (
      <div className="selector-servicio-mapa" aria-label="Servicio de mapa">
        <button
          className={`selector-servicio-mapa__opcion ${
            proveedorMapa === 'google'
              ? 'selector-servicio-mapa__opcion--activa'
              : ''
          }`}
          type="button"
          onClick={() => cambiarProveedorMapa('google')}
        >
          Google Maps
        </button>
        <button
          className={`selector-servicio-mapa__opcion ${
            proveedorMapa === 'openstreetmap'
              ? 'selector-servicio-mapa__opcion--activa'
              : ''
          }`}
          type="button"
          onClick={() => cambiarProveedorMapa('openstreetmap')}
        >
          OpenStreetMap
        </button>
      </div>
    );
  }

  function renderizarBuscadorMapa(sufijo = 'formulario') {
    return (
      <div className="formulario__fila formulario__fila--mapa">
        <InputTexto
          className="formulario__campo-flexible"
          etiqueta="Buscar direccion"
          ayuda={`Opcional. Si no escribes ciudad, ${nombreProveedorMapa} buscara primero en Sucre. Ejemplo: Honduras 102`}
          id={`busqueda_mapa_${sufijo}`}
          name="busqueda_mapa"
          value={busquedaMapa}
          maxLength={160}
          minLength={3}
          placeholder="Honduras 102"
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') {
              evento.preventDefault();
            }
          }}
          onChange={(evento) =>
            setBusquedaMapa(limpiarTexto(evento.target.value, 160))
          }
        />
        <div className="formulario__accion-campo">
          <Boton
            type="button"
            icono={<Search size={17} />}
            cargando={buscandoMapa}
            onClick={() => void manejarBuscarMapa()}
          >
            Buscar en mapa
          </Boton>
        </div>
      </div>
    );
  }

  function renderizarResultadosMapa() {
    if (resultadosMapa.length === 0) {
      return null;
    }

    return (
      <div className="resultados-mapa">
        <strong>Resultados sugeridos</strong>
        <div className="resultados-mapa__lista">
          {resultadosMapa.map((resultado) => (
            <div
              className={`resultados-mapa__item ${
                resultado.ya_registrada ? 'resultados-mapa__item--duplicado' : ''
              }`}
              key={`${resultado.place_id ?? 'sin-place'}-${resultado.latitud_direccion}-${resultado.longitud_direccion}`}
            >
              <div>
                <strong>{resultado.direccion_formateada}</strong>
                <p>
                  {resultado.departamento_direccion ??
                    'Departamento por definir'}{' '}
                  / {resultado.ciudad_direccion ?? 'Ciudad por definir'}
                </p>
                {resultado.ya_registrada ? (
                  <span className="resultados-mapa__aviso">
                    Ubicacion ya registrada
                  </span>
                ) : null}
              </div>
              <Boton
                type="button"
                variante="secundario"
                onClick={() => aplicarResultadoMapa(resultado)}
              >
                Usar ubicacion
              </Boton>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderizarMapaDireccion(modoCompleto = false) {
    const descripcion =
      proveedorMapa === 'google'
        ? 'Haz clic o arrastra el marcador azul para ubicar la direccion. Tambien veras otras direcciones ya registradas.'
        : 'Haz clic o arrastra el mapa para ubicar la direccion con OpenStreetMap. Tambien veras otras direcciones ya registradas.';

    const propiedadesMapa = {
      latitud,
      longitud,
      referencias: referenciasMapa,
      direccionFormateada: resultadoSeleccionado?.direccion_formateada,
      cargandoUbicacion: consultandoCoordenadas,
      ubicacionYaRegistrada: tieneUbicacionDuplicada,
      detalleUbicacionRegistrada,
      descripcion,
      alSeleccionarCoordenadas: (nuevaLatitud: number, nuevaLongitud: number) =>
        void consultarCoordenadas(nuevaLatitud, nuevaLongitud),
    };

    return (
      <div className={modoCompleto ? 'mapa-modal-completo__lienzo' : undefined}>
        {proveedorMapa === 'google' ? (
          <MapaSelectorDireccion
            {...propiedadesMapa}
            alErrorMapa={mostrarAvisoMapa}
          />
        ) : (
          <MapaSelectorDireccionOsm {...propiedadesMapa} />
        )}
      </div>
    );
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);

    try {
      const ciudadFinal =
        formulario.selector_ciudad === OPCION_CIUDAD_OTRA
          ? formulario.ciudad_direccion
          : formulario.selector_ciudad;
      const datos = {
        departamento_direccion: formulario.departamento_direccion,
        ciudad_direccion: ciudadFinal,
        zona_direccion: formulario.zona_direccion || undefined,
        calle_direccion: formulario.calle_direccion,
        latitud_direccion: Number(formulario.latitud_direccion),
        longitud_direccion: Number(formulario.longitud_direccion),
      };

      if (direccionEdicion) {
        await alActualizar(direccionEdicion.id_direccion, datos);
        alCancelarEdicion();
      } else {
        await alCrear(datos);
        setFormulario(obtenerInicial());
        setBusquedaMapa('');
        setResultadosMapa([]);
        setResultadoSeleccionado(null);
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
              <h4>Buscar en mapas</h4>
              <p>
                Usa Google Maps u OpenStreetMap. Si no indicas ciudad, se
                buscara primero en Sucre.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <Layers size={18} aria-hidden="true" />
            </span>
          </div>
          <div className="mapa-herramientas">
            {renderizarSelectorProveedorMapa()}
            <Boton
              type="button"
              variante="secundario"
              icono={<Expand size={17} />}
              onClick={() => setMapaCompletoAbierto(true)}
            >
              Ver mapa completo
            </Boton>
          </div>
          {renderizarBuscadorMapa()}
          {renderizarResultadosMapa()}
          {renderizarMapaDireccion()}
          {resultadoSeleccionado?.requiere_completar_manualmente ? (
            <div className="mensaje-validacion" role="status">
              <strong>Completa la direccion manualmente</strong>
              <ul>
                <li>
                  <span>Ubicacion</span>
                  Google Maps no devolvio todos los datos. Revisa ciudad, zona
                  y calle antes de guardar.
                </li>
              </ul>
            </div>
          ) : null}
          {tieneUbicacionDuplicada ? (
            <MensajeValidacion errores={erroresUbicacionDuplicada} />
          ) : null}
        </div>

        <label className="campo" htmlFor="departamento_direccion">
          <span className="campo__etiqueta">
            Departamento
            <small>Obligatorio</small>
          </span>
          <select
            id="departamento_direccion"
            className="campo__control"
            value={formulario.departamento_direccion}
            onChange={(evento) => {
              const departamento = evento.target.value as DepartamentoDireccion;
              const capital = obtenerCapitalDepartamento(departamento);

              setFormulario((actual) => ({
                ...actual,
                departamento_direccion: departamento,
                selector_ciudad:
                  actual.selector_ciudad === OPCION_CIUDAD_OTRA
                    ? OPCION_CIUDAD_OTRA
                    : capital,
                ciudad_direccion:
                  actual.selector_ciudad === OPCION_CIUDAD_OTRA
                    ? actual.ciudad_direccion
                    : capital,
              }));
            }}
          >
            {OPCIONES_DEPARTAMENTO_DIRECCION.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          <span className="campo__ayuda">
            Obligatorio. Elige uno de los 9 departamentos registrados.
          </span>
        </label>

        <label className="campo" htmlFor="selector_ciudad">
          <span className="campo__etiqueta">
            Ciudad o capital
            <small>Obligatorio</small>
          </span>
          <select
            id="selector_ciudad"
            className="campo__control"
            value={formulario.selector_ciudad}
            onChange={(evento) => {
              const valor = evento.target.value;

              setFormulario((actual) => ({
                ...actual,
                selector_ciudad: valor,
                ciudad_direccion:
                  valor === OPCION_CIUDAD_OTRA
                    ? actual.ciudad_direccion
                    : valor,
              }));
            }}
          >
            <option value={capitalDepartamento}>{capitalDepartamento}</option>
            <option value={OPCION_CIUDAD_OTRA}>Otro</option>
          </select>
          <span className="campo__ayuda">
            Obligatorio. Si no coincide con la capital, elige Otro y escribe el
            nombre real.
          </span>
        </label>

        {requiereCiudadManual ? (
          <InputTexto
            etiqueta="Ciudad, municipio o pueblo"
            ayuda="Obligatorio. Solo letras, espacios, apostrofe, punto o guion."
            name="ciudad_direccion"
            value={formulario.ciudad_direccion}
            minLength={2}
            maxLength={80}
            pattern={PATRON_CIUDAD_DIRECCION}
            placeholder="Samaipata"
            required
            onChange={(evento) =>
              setFormulario((actual) => ({
                ...actual,
                ciudad_direccion: normalizarCiudadDireccion(
                  evento.target.value,
                ),
              }))
            }
          />
        ) : null}

        <InputTexto
          etiqueta="Zona"
          ayuda="Opcional. Ejemplo: Sopocachi"
          name="zona_direccion"
          value={formulario.zona_direccion}
          minLength={2}
          maxLength={80}
          pattern={PATRON_ZONA_DIRECCION}
          placeholder="Sopocachi"
          onChange={(evento) =>
            setFormulario((actual) => ({
              ...actual,
              zona_direccion: normalizarZonaDireccion(evento.target.value),
            }))
          }
        />

        <InputTexto
          etiqueta="Calle o referencia"
          ayuda="Obligatorio. Ejemplo: Avenida Busch 123"
          name="calle_direccion"
          value={formulario.calle_direccion}
          minLength={3}
          maxLength={150}
          pattern={PATRON_CALLE_DIRECCION}
          placeholder="Avenida Busch 123"
          required
          onChange={(evento) =>
            setFormulario((actual) => ({
              ...actual,
              calle_direccion: normalizarCalleDireccion(evento.target.value),
            }))
          }
        />

        <div className="formulario__coordenadas">
          <InputTexto
            etiqueta="Latitud"
            ayuda="Obligatorio. Se completa desde el mapa."
            name="latitud_direccion"
            value={formulario.latitud_direccion}
            placeholder="-16.50012345"
            readOnly
            required
          />
          <InputTexto
            etiqueta="Longitud"
            ayuda="Obligatorio. Se completa desde el mapa."
            name="longitud_direccion"
            value={formulario.longitud_direccion}
            placeholder="-68.15012345"
            readOnly
            required
          />
        </div>

        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={estaEditando ? <Pencil size={18} /> : <Plus size={18} />}
            cargando={enviando}
            disabled={tieneUbicacionDuplicada}
          >
            {estaEditando ? 'Guardar direccion' : 'Crear direccion'}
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
      <ModalFormulario
        abierto={mapaCompletoAbierto}
        titulo={`Vista completa de ${nombreProveedorMapa}`}
        descripcion="Busca una referencia o selecciona el punto exacto. Puedes cerrar esta ventana para volver al formulario sin perder la ubicacion marcada."
        className="modal-formulario--mapa-completo"
        alCerrar={() => setMapaCompletoAbierto(false)}
      >
        <div className="mapa-modal-completo">
          <div className="mapa-modal-completo__cabecera">
            {renderizarSelectorProveedorMapa()}
            {renderizarBuscadorMapa('completo')}
          </div>
          {renderizarResultadosMapa()}
          {renderizarMapaDireccion(true)}
        </div>
      </ModalFormulario>
      <ModalAviso
        abierto={Boolean(avisoMapa)}
        titulo={avisoMapa?.titulo ?? `Aviso de ${nombreProveedorMapa}`}
        mensaje={avisoMapa?.mensaje ?? ''}
        alCerrar={() => setAvisoMapa(null)}
      />
    </>
  );
}

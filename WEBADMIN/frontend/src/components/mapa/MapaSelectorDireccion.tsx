'use client';

import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { COORDENADAS_BOLIVIA } from '@/src/lib/constants/direcciones';
import {
  cargarGoogleMaps,
  EventoMapaGoogle,
  GoogleMapsGlobal,
  MapaGoogle,
  MarcadoresAvanzadosGoogle,
  MarcadorGoogle,
  VentanaInfoGoogle,
} from '@/src/lib/utils/google-maps';
import { DireccionReferenciaMapa } from '@/src/types/direcciones.types';

interface MapaSelectorDireccionProps {
  latitud: number | null;
  longitud: number | null;
  referencias?: DireccionReferenciaMapa[];
  direccionFormateada?: string | null;
  descripcion?: string;
  permitirSeleccionLibre?: boolean;
  referenciaSeleccionadaId?: string | null;
  cargandoUbicacion?: boolean;
  ubicacionYaRegistrada?: boolean;
  detalleUbicacionRegistrada?: string | null;
  alErrorMapa?: (mensaje: string) => void;
  alSeleccionarReferencia?: (referencia: DireccionReferenciaMapa) => void;
  alSeleccionarCoordenadas: (latitud: number, longitud: number) => void;
}

function normalizarCoordenada(valor: number) {
  return Number(valor.toFixed(8));
}

function crearContenidoMarcadorSeleccionado() {
  const contenedor = document.createElement('div');
  contenedor.className = 'mapa-google-pin mapa-google-pin--seleccionado';
  contenedor.setAttribute('aria-label', 'Punto seleccionado');
  return contenedor;
}

function crearContenidoMarcadorReferencia() {
  const contenedor = document.createElement('div');
  contenedor.className = 'mapa-google-pin mapa-google-pin--referencia';
  contenedor.setAttribute('aria-label', 'Direccion registrada');
  return contenedor;
}

function mostrarMarcador(
  marcador: MarcadorGoogle,
  mapa: MapaGoogle,
  posicion: { lat: number; lng: number },
) {
  marcador.position = posicion;
  marcador.map = mapa;
}

function ocultarMarcador(marcador: MarcadorGoogle) {
  marcador.map = null;
}

function escaparHtml(valor: string) {
  return valor
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function construirEtiquetaSeleccionada(
  direccionFormateada?: string | null,
  ubicacionYaRegistrada = false,
  detalleUbicacionRegistrada?: string | null,
) {
  const detalleRegistrado = detalleUbicacionRegistrada
    ? `: ${detalleUbicacionRegistrada}`
    : '';
  const descripcion = ubicacionYaRegistrada
    ? `Lugar ya registrado${detalleRegistrado}`
    : direccionFormateada;

  return `
    <div style="padding:6px 10px;font-family:Arial,sans-serif;color:#123d68;font-size:12px;max-width:220px;">
      <strong style="display:block;color:#0d5ea8;font-size:13px;">Punto seleccionado</strong>
      ${
        descripcion
          ? `<span style="display:block;margin-top:4px;color:#4b6474;">${escaparHtml(descripcion)}</span>`
          : ''
      }
    </div>
  `;
}

export function MapaSelectorDireccion({
  latitud,
  longitud,
  referencias = [],
  direccionFormateada,
  descripcion,
  permitirSeleccionLibre = true,
  referenciaSeleccionadaId,
  cargandoUbicacion = false,
  ubicacionYaRegistrada = false,
  detalleUbicacionRegistrada,
  alErrorMapa,
  alSeleccionarReferencia,
  alSeleccionarCoordenadas,
}: MapaSelectorDireccionProps) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const mapaRef = useRef<MapaGoogle | null>(null);
  const marcadorRef = useRef<MarcadorGoogle | null>(null);
  const etiquetaSeleccionRef = useRef<VentanaInfoGoogle | null>(null);
  const googleMapsRef = useRef<GoogleMapsGlobal | null>(null);
  const marcadoresAvanzadosRef = useRef<MarcadoresAvanzadosGoogle | null>(null);
  const marcadoresReferenciaRef = useRef<MarcadorGoogle[]>([]);
  const etiquetasReferenciaRef = useRef<VentanaInfoGoogle[]>([]);
  const permitirSeleccionLibreRef = useRef(permitirSeleccionLibre);
  const alErrorMapaRef = useRef(alErrorMapa);
  const alSeleccionarReferenciaRef = useRef(alSeleccionarReferencia);
  const alSeleccionarCoordenadasRef = useRef(alSeleccionarCoordenadas);
  const [error, setError] = useState<string | null>(null);
  const [cargandoMapa, setCargandoMapa] = useState(true);
  const [mapaListo, setMapaListo] = useState(false);

  useEffect(() => {
    permitirSeleccionLibreRef.current = permitirSeleccionLibre;
    alErrorMapaRef.current = alErrorMapa;
    alSeleccionarReferenciaRef.current = alSeleccionarReferencia;
    alSeleccionarCoordenadasRef.current = alSeleccionarCoordenadas;
  });

  useEffect(() => {
    let cancelado = false;

    async function inicializarMapa() {
      if (!contenedorRef.current) {
        return;
      }

      try {
        const googleMaps = await cargarGoogleMaps();
        const marcadoresAvanzados =
          await googleMaps.maps.importLibrary('marker');
        googleMapsRef.current = googleMaps;
        marcadoresAvanzadosRef.current = marcadoresAvanzados;

        if (cancelado || !contenedorRef.current) {
          return;
        }

        if (!mapaRef.current) {
          mapaRef.current = new googleMaps.maps.Map(contenedorRef.current, {
            center: {
              lat: COORDENADAS_BOLIVIA.latitud,
              lng: COORDENADAS_BOLIVIA.longitud,
            },
            zoom: 6,
            mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? 'DEMO_MAP_ID',
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            keyboardShortcuts: false,
            clickableIcons: false,
            gestureHandling: 'cooperative',
          });

          mapaRef.current.addListener('click', (evento: EventoMapaGoogle) => {
            if (!permitirSeleccionLibreRef.current || !evento.latLng) {
              return;
            }

            alSeleccionarCoordenadasRef.current(
              normalizarCoordenada(evento.latLng.lat()),
              normalizarCoordenada(evento.latLng.lng()),
            );
          });

          marcadorRef.current = new marcadoresAvanzados.AdvancedMarkerElement({
            map: mapaRef.current,
            gmpDraggable: true,
            content: crearContenidoMarcadorSeleccionado(),
            title: 'Ubicacion seleccionada',
          });

          marcadorRef.current.addListener(
            'dragend',
            (evento: EventoMapaGoogle) => {
              if (!permitirSeleccionLibreRef.current || !evento.latLng) {
                return;
              }

              alSeleccionarCoordenadasRef.current(
                normalizarCoordenada(evento.latLng.lat()),
                normalizarCoordenada(evento.latLng.lng()),
              );
            },
          );
        }

        setError(null);
        setMapaListo(true);
      } catch (errorDesconocido) {
        if (!cancelado) {
          const mensaje =
            errorDesconocido instanceof Error
              ? errorDesconocido.message
              : 'No se pudo cargar el mapa';

          setError(mensaje);
          setMapaListo(false);
          alErrorMapaRef.current?.(mensaje);
        }
      } finally {
        if (!cancelado) {
          setCargandoMapa(false);
        }
      }
    }

    void inicializarMapa();

    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (!mapaListo || !mapaRef.current || !marcadorRef.current) {
      return;
    }

    if (latitud === null || longitud === null) {
      ocultarMarcador(marcadorRef.current);
      etiquetaSeleccionRef.current?.close();
      mapaRef.current.setCenter({
        lat: COORDENADAS_BOLIVIA.latitud,
        lng: COORDENADAS_BOLIVIA.longitud,
      });
      mapaRef.current.setZoom(6);
      return;
    }

    const posicion = { lat: latitud, lng: longitud };
    mostrarMarcador(marcadorRef.current, mapaRef.current, posicion);
    mapaRef.current.panTo(posicion);
    mapaRef.current.setZoom(17);

    if (!etiquetaSeleccionRef.current && googleMapsRef.current) {
      etiquetaSeleccionRef.current = new googleMapsRef.current.maps.InfoWindow({
        disableAutoPan: true,
      });
    }

    etiquetaSeleccionRef.current?.setContent(
      construirEtiquetaSeleccionada(
        direccionFormateada,
        ubicacionYaRegistrada,
        detalleUbicacionRegistrada,
      ),
    );
    etiquetaSeleccionRef.current?.open({
      anchor: marcadorRef.current,
      map: mapaRef.current,
    });
  }, [
    detalleUbicacionRegistrada,
    direccionFormateada,
    latitud,
    longitud,
    mapaListo,
    ubicacionYaRegistrada,
  ]);

  useEffect(() => {
    const mapa = mapaRef.current;

    if (
      !mapaListo ||
      !mapa ||
      !googleMapsRef.current ||
      !marcadoresAvanzadosRef.current
    ) {
      return;
    }

    marcadoresReferenciaRef.current.forEach((marcador) =>
      ocultarMarcador(marcador),
    );
    etiquetasReferenciaRef.current.forEach((etiqueta) => etiqueta.close());
    marcadoresReferenciaRef.current = [];
    etiquetasReferenciaRef.current = [];

    referencias.forEach((referencia) => {
      const marcador =
        new marcadoresAvanzadosRef.current!.AdvancedMarkerElement({
          map: mapa,
          position: {
            lat: referencia.latitud_direccion,
            lng: referencia.longitud_direccion,
          },
          content: crearContenidoMarcadorReferencia(),
          title: `${referencia.calle_direccion} - ${referencia.ciudad_direccion}`,
        });

      const etiqueta = new googleMapsRef.current!.maps.InfoWindow({
        content: `
          <div style="padding:4px 8px;font-family:Arial,sans-serif;color:#17352a;font-size:12px;font-weight:700;max-width:180px;">
            ${escaparHtml(referencia.calle_direccion)}
          </div>
        `,
        disableAutoPan: true,
      });

      etiqueta.open({
        anchor: marcador,
        map: mapa,
      });

      marcador.addListener('click', () => {
        if (alSeleccionarReferenciaRef.current) {
          alSeleccionarReferenciaRef.current(referencia);
          return;
        }

        if (permitirSeleccionLibreRef.current) {
          alSeleccionarCoordenadasRef.current(
            normalizarCoordenada(referencia.latitud_direccion),
            normalizarCoordenada(referencia.longitud_direccion),
          );
        }
      });

      marcadoresReferenciaRef.current.push(marcador);
      etiquetasReferenciaRef.current.push(etiqueta);
    });
  }, [
    mapaListo,
    referenciaSeleccionadaId,
    referencias,
  ]);

  return (
    <div className="mapa-selector">
      <div className="mapa-selector__cabecera">
        <div>
          <h4>Mapa de ubicacion</h4>
          <p>
            {descripcion ??
              'Haz clic o arrastra el marcador para ubicar la direccion. Tambien veras otras direcciones ya registradas.'}
          </p>
        </div>
        <span className="mapa-selector__icono">
          <MapPin size={18} aria-hidden="true" />
        </span>
      </div>
      <div className="mapa-selector__lienzo">
        <div className="mapa-selector__mapa" ref={contenedorRef} />
        {cargandoMapa || cargandoUbicacion || error ? (
          <div className="mapa-selector__overlay">
            <div className="mapa-selector__overlay-contenido">
              <strong>
                {error
                  ? 'Mapa no disponible'
                  : cargandoUbicacion
                    ? 'Obteniendo direccion'
                    : 'Cargando mapa'}
              </strong>
              <p>
                {error
                  ? 'Revisa la configuracion actual de Google Maps.'
                  : 'Estamos preparando la ubicacion para que selecciones el punto exacto.'}
              </p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="mapa-selector__coordenadas">
        <span>
          <strong>Latitud:</strong>{' '}
          {latitud !== null ? latitud.toFixed(8) : 'Pendiente'}
        </span>
        <span>
          <strong>Longitud:</strong>{' '}
          {longitud !== null ? longitud.toFixed(8) : 'Pendiente'}
        </span>
      </div>
      {direccionFormateada ? (
        <p className="mapa-selector__direccion">{direccionFormateada}</p>
      ) : null}
    </div>
  );
}

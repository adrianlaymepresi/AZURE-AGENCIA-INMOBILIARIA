'use client';

import { useEffect, useRef, useState } from 'react';
import {
  construirEnlaceRutaGoogleMaps,
  construirEnlaceUbicacionOpenStreetMap,
} from '@/lib/utils/contacto';
import { cargarGoogleMapsPublico } from '@/lib/utils/google-maps';
import { TipoOperacionPublica } from '@/types/publico.types';
import {
  SelectorServicioMapa,
  ServicioMapaPublico,
} from './SelectorServicioMapa';

interface MapaUbicacionPropiedadProps {
  direccion: string;
  latitud?: number | null;
  longitud?: number | null;
  precioUsd: string;
  precioBob: string;
  tipoOperacion: TipoOperacionPublica;
}

export function MapaUbicacionPropiedad({
  direccion,
  latitud,
  longitud,
  precioUsd,
  precioBob,
  tipoOperacion,
}: MapaUbicacionPropiedadProps) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const [servicioMapa, setServicioMapa] = useState<ServicioMapaPublico>('osm');
  const [mensajeMapa, setMensajeMapa] = useState<string | null>(null);
  const enlaceRuta =
    servicioMapa === 'google'
      ? construirEnlaceRutaGoogleMaps(direccion, latitud, longitud)
      : construirEnlaceUbicacionOpenStreetMap(direccion, latitud, longitud);

  useEffect(() => {
    let mapa: import('leaflet').Map | null = null;
    let desmontado = false;

    async function iniciarMapa() {
      if (servicioMapa !== 'osm') {
        return;
      }

      if (
        desmontado ||
        !contenedorRef.current ||
        latitud === null ||
        latitud === undefined ||
        longitud === null ||
        longitud === undefined
      ) {
        return;
      }

      const L = await import('leaflet');

      if (desmontado || !contenedorRef.current) {
        return;
      }

      contenedorRef.current.replaceChildren();
      setMensajeMapa(null);

      mapa = L.map(contenedorRef.current, {
        scrollWheelZoom: false,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapa);

      const marcador = L.marker([latitud, longitud], {
        icon: L.divIcon({
          className: 'mapa-propiedades__pin mapa-propiedades__pin--detalle',
          html: `<span>${tipoOperacion.slice(0, 1).toUpperCase()}</span>`,
          iconSize: [34, 34],
        }),
      });

      const contenidoTooltip = `
        <div class="mapa-propiedades__tooltip">
          <strong>${precioUsd}</strong>
          <strong>${precioBob}</strong>
          <span>${direccion}</span>
        </div>
      `;

      marcador.bindPopup(contenidoTooltip);
      marcador.bindTooltip(contenidoTooltip, {
        className: 'mapa-propiedades__label',
        direction: 'top',
        offset: [0, -18],
        opacity: 0.96,
        permanent: true,
      });

      marcador.addTo(mapa);
      mapa.setView([latitud, longitud], 16);
    }

    void iniciarMapa();

    return () => {
      desmontado = true;
      mapa?.remove();
      contenedorRef.current?.replaceChildren();
    };
  }, [direccion, latitud, longitud, precioBob, precioUsd, servicioMapa, tipoOperacion]);

  useEffect(() => {
    let desmontado = false;
    let mapa: import('@/lib/utils/google-maps').MapaGoogle | null = null;

    async function iniciarMapaGoogle() {
      if (
        servicioMapa !== 'google' ||
        !contenedorRef.current ||
        latitud === null ||
        latitud === undefined ||
        longitud === null ||
        longitud === undefined
      ) {
        return;
      }

      contenedorRef.current.replaceChildren();
      setMensajeMapa(null);

      try {
        const google = await cargarGoogleMapsPublico();
        const { AdvancedMarkerElement } =
          await google.maps.importLibrary('marker');

        if (desmontado || !contenedorRef.current) {
          return;
        }

        const posicion = { lat: latitud, lng: longitud };
        mapa = new google.maps.Map(contenedorRef.current, {
          center: posicion,
          zoom: 16,
          mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? 'DEMO_MAP_ID',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        const marcador = new AdvancedMarkerElement({
          map: mapa!,
          position: posicion,
          title: direccion,
          content: crearPinGoogleDetalle(tipoOperacion.slice(0, 1).toUpperCase()),
        });
        const ventanaInfo = new google.maps.InfoWindow({
          content: crearContenidoUbicacion(direccion, precioUsd, precioBob),
        });

        ventanaInfo.open({ anchor: marcador, map: mapa! });
      } catch (error) {
        if (!desmontado) {
          setMensajeMapa(
            error instanceof Error
              ? error.message
              : 'No se pudo cargar Google Maps.',
          );
        }
      }
    }

    void iniciarMapaGoogle();

    return () => {
      desmontado = true;
      mapa = null;
      contenedorRef.current?.replaceChildren();
    };
  }, [direccion, latitud, longitud, precioBob, precioUsd, servicioMapa, tipoOperacion]);

  return (
    <section className="propiedad-mapa">
      <div className="propiedad-mapa__etiqueta">
        <div>
          <small>Ubicacion</small>
          <strong>{direccion}</strong>
        </div>
        <div>
          <small>Precio</small>
          <strong>{precioUsd}</strong>
          <span>{precioBob}</span>
        </div>
      </div>

      {latitud !== null &&
      latitud !== undefined &&
      longitud !== null &&
      longitud !== undefined ? (
        <>
          <SelectorServicioMapa
            servicio={servicioMapa}
            onChange={setServicioMapa}
          />
          <div className="propiedad-mapa__marco">
            <div className="mapa-propiedades-wrap">
              <div className="propiedad-mapa__contenedor" ref={contenedorRef} />
              {mensajeMapa ? (
                <div className="mapa-propiedades__aviso">{mensajeMapa}</div>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <div className="propiedad-mapa__sin-configuracion">
          <span>{direccion}</span>
        </div>
      )}

      <a
        className="boton boton--terciario propiedad-mapa__ruta"
        href={enlaceRuta}
        rel="noreferrer"
        target="_blank"
      >
        Como llegar
      </a>
    </section>
  );
}

function crearContenidoUbicacion(
  direccion: string,
  precioUsd: string,
  precioBob: string,
) {
  return `
    <div class="mapa-propiedades__tooltip">
      <strong>${precioUsd}</strong>
      <strong>${precioBob}</strong>
      <span>${direccion}</span>
    </div>
  `;
}

function crearPinGoogleDetalle(texto: string) {
  const pin = document.createElement('span');
  pin.className = 'mapa-propiedades__pin-google mapa-propiedades__pin-google--detalle';
  pin.textContent = texto;
  return pin;
}

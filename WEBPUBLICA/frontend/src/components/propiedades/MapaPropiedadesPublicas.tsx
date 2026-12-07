'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { construirRutaPropiedad, formatearMontoBob, formatearMontoUsd } from '@/lib/utils/formato';
import { cargarGoogleMapsPublico } from '@/lib/utils/google-maps';
import { PuntoMapaPropiedadPublica, TipoCambioPublico } from '@/types/publico.types';
import {
  SelectorServicioMapa,
  ServicioMapaPublico,
} from './SelectorServicioMapa';

interface MapaPropiedadesPublicasProps {
  propiedades: PuntoMapaPropiedadPublica[];
  tipoCambio: TipoCambioPublico;
}

export function MapaPropiedadesPublicas({
  propiedades,
  tipoCambio,
}: MapaPropiedadesPublicasProps) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const [servicioMapa, setServicioMapa] = useState<ServicioMapaPublico>('osm');
  const [mensajeMapa, setMensajeMapa] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let mapa: import('leaflet').Map | null = null;
    let desmontado = false;

    async function iniciarMapa() {
      if (servicioMapa !== 'osm') {
        return;
      }

      const L = await import('leaflet');

      if (desmontado || !contenedorRef.current) {
        return;
      }

      contenedorRef.current.replaceChildren();
      setMensajeMapa(null);

      mapa = L.map(contenedorRef.current, {
        scrollWheelZoom: true,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapa);

      const limites = L.latLngBounds([]);

      propiedades.forEach((propiedad) => {
        const direccion = [
          propiedad.calle_direccion,
          propiedad.zona_direccion,
          propiedad.ciudad_direccion,
          propiedad.departamento_direccion,
        ]
          .filter(Boolean)
          .join(', ');

        const marcador = L.marker(
          [propiedad.latitud_direccion, propiedad.longitud_direccion],
          {
            icon: L.divIcon({
              className: 'mapa-propiedades__pin',
              html: `<span>${propiedad.tipo_operacion_propiedad.slice(0, 1).toUpperCase()}</span>`,
              iconSize: [28, 28],
            }),
          },
        );

        marcador.bindPopup(
          `
            <div class="mapa-propiedades__popup">
              <strong>${propiedad.titulo_propiedad}</strong>
              <span>${direccion}</span>
              <span>${propiedad.codigo_publico_propiedad}</span>
              <span>${formatearMontoUsd(propiedad.precio_publicado_propiedad)}</span>
              <span>${formatearMontoBob(propiedad.precio_publicado_propiedad, tipoCambio)}</span>
            </div>
          `,
        );
        marcador.bindTooltip(
          `
            <div class="mapa-propiedades__tooltip">
              <strong>${formatearMontoUsd(propiedad.precio_publicado_propiedad)}</strong>
              <strong>${formatearMontoBob(propiedad.precio_publicado_propiedad, tipoCambio)}</strong>
              <span>${direccion}</span>
            </div>
          `,
          {
            className: 'mapa-propiedades__label',
            direction: 'top',
            offset: [0, -14],
            opacity: 0.96,
            sticky: true,
          },
        );

        marcador.on('click', () => {
          router.push(construirRutaPropiedad(propiedad.codigo_publico_propiedad));
        });

        marcador.addTo(mapa as import('leaflet').Map);
        limites.extend([propiedad.latitud_direccion, propiedad.longitud_direccion]);
      });

      if (propiedades.length === 1) {
        mapa.setView(
          [propiedades[0].latitud_direccion, propiedades[0].longitud_direccion],
          15,
        );
      } else if (propiedades.length > 1) {
        mapa.fitBounds(limites, {
          padding: [40, 40],
        });
      } else {
        mapa.setView([-19.047, -65.259], 13);
      }
    }

    void iniciarMapa();

    return () => {
      desmontado = true;
      mapa?.remove();
      contenedorRef.current?.replaceChildren();
    };
  }, [propiedades, router, servicioMapa, tipoCambio]);

  useEffect(() => {
    let desmontado = false;
    let mapa: import('@/lib/utils/google-maps').MapaGoogle | null = null;

    async function iniciarMapaGoogle() {
      if (servicioMapa !== 'google' || !contenedorRef.current) {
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

        mapa = new google.maps.Map(contenedorRef.current, {
          center: { lat: -19.047, lng: -65.259 },
          zoom: 13,
          mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? 'DEMO_MAP_ID',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        const limites = new google.maps.LatLngBounds();
        propiedades.forEach((propiedad) => {
          const posicion = {
            lat: propiedad.latitud_direccion,
            lng: propiedad.longitud_direccion,
          };
          const marcador = new AdvancedMarkerElement({
            map: mapa!,
            position: posicion,
            title: propiedad.titulo_propiedad,
            content: crearPinGoogle(
              propiedad.tipo_operacion_propiedad.slice(0, 1).toUpperCase(),
            ),
          });

          marcador.addListener('click', () => {
            router.push(construirRutaPropiedad(propiedad.codigo_publico_propiedad));
          });

          limites.extend(posicion);
        });

        if (propiedades.length === 1) {
          mapa.setCenter({
            lat: propiedades[0].latitud_direccion,
            lng: propiedades[0].longitud_direccion,
          });
          mapa.setZoom(15);
          return;
        }

        if (propiedades.length > 1) {
          mapa.fitBounds(limites, 40);
        }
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
  }, [propiedades, servicioMapa, tipoCambio]);

  return (
    <div className="mapa-publico">
      <SelectorServicioMapa
        servicio={servicioMapa}
        onChange={setServicioMapa}
      />
      <div className="mapa-propiedades-wrap">
        <div className="mapa-propiedades" ref={contenedorRef} />
        {mensajeMapa ? (
          <div className="mapa-propiedades__aviso">{mensajeMapa}</div>
        ) : null}
      </div>
    </div>
  );
}

function crearPinGoogle(texto: string) {
  const pin = document.createElement('span');
  pin.className = 'mapa-propiedades__pin-google';
  pin.textContent = texto;
  return pin;
}

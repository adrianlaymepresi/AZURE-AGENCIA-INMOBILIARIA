'use client';

export type ServicioMapaPublico = 'osm' | 'google';

interface SelectorServicioMapaProps {
  servicio: ServicioMapaPublico;
  onChange: (servicio: ServicioMapaPublico) => void;
}

export function SelectorServicioMapa({
  servicio,
  onChange,
}: SelectorServicioMapaProps) {
  return (
    <div className="mapa-servicio" aria-label="Servicio de mapa">
      <button
        className={
          servicio === 'osm'
            ? 'mapa-servicio__boton activo'
            : 'mapa-servicio__boton'
        }
        type="button"
        onClick={() => onChange('osm')}
      >
        OpenStreetMap
      </button>
      <button
        className={
          servicio === 'google'
            ? 'mapa-servicio__boton activo'
            : 'mapa-servicio__boton'
        }
        type="button"
        onClick={() => onChange('google')}
      >
        Google Maps
      </button>
    </div>
  );
}

'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as EventoPunteroReact,
} from 'react';
import { MapPin, Minus, Plus } from 'lucide-react';
import { COORDENADAS_BOLIVIA } from '@/src/lib/constants/direcciones';
import { DireccionReferenciaMapa } from '@/src/types/direcciones.types';

interface MapaSelectorDireccionOsmProps {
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
  alSeleccionarReferencia?: (referencia: DireccionReferenciaMapa) => void;
  alSeleccionarCoordenadas: (latitud: number, longitud: number) => void;
}

interface PuntoMapa {
  x: number;
  y: number;
}

interface CentroMapa {
  latitud: number;
  longitud: number;
}

interface ArrastreMapa {
  pointerId: number;
  inicioX: number;
  inicioY: number;
  centroInicial: PuntoMapa;
  movido: boolean;
}

interface TileMapa {
  id: string;
  url: string;
  left: number;
  top: number;
}

const TAMANO_TILE = 256;
const ZOOM_MINIMO = 5;
const ZOOM_MAXIMO = 19;
const ZOOM_INICIAL = 6;
const ZOOM_UBICACION = 17;
const UMBRAL_CLICK = 6;

function normalizarCoordenada(valor: number) {
  return Number(valor.toFixed(8));
}

function limitar(valor: number, minimo: number, maximo: number) {
  return Math.min(Math.max(valor, minimo), maximo);
}

function obtenerUrlTile() {
  return (
    process.env.NEXT_PUBLIC_OPEN_STREET_MAP_TILE_URL ??
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
  );
}

function coordenadaAPunto(coordenada: CentroMapa, zoom: number): PuntoMapa {
  const latitudLimitada = limitar(coordenada.latitud, -85.05112878, 85.05112878);
  const senoLatitud = Math.sin((latitudLimitada * Math.PI) / 180);
  const escala = 2 ** zoom * TAMANO_TILE;

  return {
    x: ((coordenada.longitud + 180) / 360) * escala,
    y:
      (0.5 -
        Math.log((1 + senoLatitud) / (1 - senoLatitud)) / (4 * Math.PI)) *
      escala,
  };
}

function puntoACoordenada(punto: PuntoMapa, zoom: number): CentroMapa {
  const escala = 2 ** zoom * TAMANO_TILE;
  const longitud = (punto.x / escala) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * punto.y) / escala;
  const latitud =
    (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));

  return {
    latitud: normalizarCoordenada(latitud),
    longitud: normalizarCoordenada(longitud),
  };
}

function obtenerTiles(
  centro: CentroMapa,
  zoom: number,
  ancho: number,
  alto: number,
): TileMapa[] {
  const centroPunto = coordenadaAPunto(centro, zoom);
  const izquierdaMapa = centroPunto.x - ancho / 2;
  const arribaMapa = centroPunto.y - alto / 2;
  const tileInicialX = Math.floor(izquierdaMapa / TAMANO_TILE) - 1;
  const tileFinalX = Math.floor((izquierdaMapa + ancho) / TAMANO_TILE) + 1;
  const tileInicialY = Math.floor(arribaMapa / TAMANO_TILE) - 1;
  const tileFinalY = Math.floor((arribaMapa + alto) / TAMANO_TILE) + 1;
  const totalTiles = 2 ** zoom;
  const tiles: TileMapa[] = [];

  for (let x = tileInicialX; x <= tileFinalX; x += 1) {
    for (let y = tileInicialY; y <= tileFinalY; y += 1) {
      if (y < 0 || y >= totalTiles) {
        continue;
      }

      const xNormalizado = ((x % totalTiles) + totalTiles) % totalTiles;
      tiles.push({
        id: `${zoom}-${x}-${y}`,
        url: obtenerUrlTile()
          .replace('{z}', String(zoom))
          .replace('{x}', String(xNormalizado))
          .replace('{y}', String(y)),
        left: x * TAMANO_TILE - izquierdaMapa,
        top: y * TAMANO_TILE - arribaMapa,
      });
    }
  }

  return tiles;
}

function obtenerPosicionPantalla(
  latitud: number,
  longitud: number,
  centro: CentroMapa,
  zoom: number,
  ancho: number,
  alto: number,
) {
  const punto = coordenadaAPunto({ latitud, longitud }, zoom);
  const centroPunto = coordenadaAPunto(centro, zoom);

  return {
    left: punto.x - centroPunto.x + ancho / 2,
    top: punto.y - centroPunto.y + alto / 2,
  };
}

export function MapaSelectorDireccionOsm({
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
  alSeleccionarReferencia,
  alSeleccionarCoordenadas,
}: MapaSelectorDireccionOsmProps) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const arrastreRef = useRef<ArrastreMapa | null>(null);
  const [tamano, setTamano] = useState({ ancho: 0, alto: 0 });
  const [zoom, setZoom] = useState(ZOOM_INICIAL);
  const [centro, setCentro] = useState<CentroMapa>({
    latitud: COORDENADAS_BOLIVIA.latitud,
    longitud: COORDENADAS_BOLIVIA.longitud,
  });

  useEffect(() => {
    if (!contenedorRef.current) {
      return;
    }

    const actualizarTamano = () => {
      const rectangulo = contenedorRef.current?.getBoundingClientRect();

      if (!rectangulo) {
        return;
      }

      setTamano({
        ancho: rectangulo.width,
        alto: rectangulo.height,
      });
    };

    actualizarTamano();

    const observador = new ResizeObserver(actualizarTamano);
    observador.observe(contenedorRef.current);

    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (latitud === null || longitud === null) {
      setCentro({
        latitud: COORDENADAS_BOLIVIA.latitud,
        longitud: COORDENADAS_BOLIVIA.longitud,
      });
      setZoom(ZOOM_INICIAL);
      return;
    }

    setCentro({ latitud, longitud });
    setZoom((actual) => Math.max(actual, ZOOM_UBICACION));
  }, [latitud, longitud]);

  const tiles = useMemo(
    () => obtenerTiles(centro, zoom, tamano.ancho, tamano.alto),
    [centro, tamano.alto, tamano.ancho, zoom],
  );

  const posicionSeleccionada = useMemo(() => {
    if (latitud === null || longitud === null || tamano.ancho === 0) {
      return null;
    }

    return obtenerPosicionPantalla(
      latitud,
      longitud,
      centro,
      zoom,
      tamano.ancho,
      tamano.alto,
    );
  }, [centro, latitud, longitud, tamano.alto, tamano.ancho, zoom]);

  function seleccionarDesdeEvento(evento: EventoPunteroReact<HTMLDivElement>) {
    if (!permitirSeleccionLibre || !contenedorRef.current) {
      return;
    }

    const rectangulo = contenedorRef.current.getBoundingClientRect();
    const centroPunto = coordenadaAPunto(centro, zoom);
    const puntoSeleccionado = {
      x: centroPunto.x + evento.clientX - rectangulo.left - rectangulo.width / 2,
      y: centroPunto.y + evento.clientY - rectangulo.top - rectangulo.height / 2,
    };
    const coordenada = puntoACoordenada(puntoSeleccionado, zoom);

    alSeleccionarCoordenadas(coordenada.latitud, coordenada.longitud);
  }

  function iniciarArrastre(evento: EventoPunteroReact<HTMLDivElement>) {
    if (!permitirSeleccionLibre) {
      return;
    }

    evento.currentTarget.setPointerCapture(evento.pointerId);
    arrastreRef.current = {
      pointerId: evento.pointerId,
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      centroInicial: coordenadaAPunto(centro, zoom),
      movido: false,
    };
  }

  function moverArrastre(evento: EventoPunteroReact<HTMLDivElement>) {
    const arrastre = arrastreRef.current;

    if (!arrastre || arrastre.pointerId !== evento.pointerId) {
      return;
    }

    const deltaX = evento.clientX - arrastre.inicioX;
    const deltaY = evento.clientY - arrastre.inicioY;

    if (Math.abs(deltaX) > UMBRAL_CLICK || Math.abs(deltaY) > UMBRAL_CLICK) {
      arrastre.movido = true;
    }

    setCentro(
      puntoACoordenada(
        {
          x: arrastre.centroInicial.x - deltaX,
          y: arrastre.centroInicial.y - deltaY,
        },
        zoom,
      ),
    );
  }

  function finalizarArrastre(evento: EventoPunteroReact<HTMLDivElement>) {
    const arrastre = arrastreRef.current;

    if (!arrastre || arrastre.pointerId !== evento.pointerId) {
      return;
    }

    arrastreRef.current = null;

    if (!arrastre.movido) {
      seleccionarDesdeEvento(evento);
    }
  }

  function cambiarZoom(delta: number) {
    setZoom((actual) => limitar(actual + delta, ZOOM_MINIMO, ZOOM_MAXIMO));
  }

  return (
    <div className="mapa-selector mapa-selector--osm">
      <div className="mapa-selector__cabecera">
        <div>
          <h4>Mapa de ubicacion</h4>
          <p>
            {descripcion ??
              'Haz clic o arrastra el mapa para ubicar la direccion con OpenStreetMap.'}
          </p>
        </div>
        <span className="mapa-selector__icono">
          <MapPin size={18} aria-hidden="true" />
        </span>
      </div>
      <div className="mapa-selector__lienzo">
        <div
          className="mapa-osm"
          ref={contenedorRef}
          role="application"
          aria-label="Mapa de OpenStreetMap para seleccionar direccion"
          onPointerDown={iniciarArrastre}
          onPointerMove={moverArrastre}
          onPointerUp={finalizarArrastre}
          onPointerCancel={() => {
            arrastreRef.current = null;
          }}
        >
          {tiles.map((tile) => (
            <img
              alt=""
              className="mapa-osm__tile"
              draggable={false}
              key={tile.id}
              src={tile.url}
              style={{
                left: tile.left,
                top: tile.top,
              }}
            />
          ))}

          {referencias.map((referencia) => {
            const posicion = obtenerPosicionPantalla(
              referencia.latitud_direccion,
              referencia.longitud_direccion,
              centro,
              zoom,
              tamano.ancho,
              tamano.alto,
            );
            const seleccionada =
              referencia.id_direccion === referenciaSeleccionadaId;

            return (
              <button
                className={`mapa-osm__referencia ${
                  seleccionada ? 'mapa-osm__referencia--seleccionada' : ''
                }`}
                key={referencia.id_direccion}
                style={{
                  left: posicion.left,
                  top: posicion.top,
                }}
                type="button"
                onPointerDown={(evento) => evento.stopPropagation()}
                onClick={(evento) => {
                  evento.stopPropagation();
                  if (alSeleccionarReferencia) {
                    alSeleccionarReferencia(referencia);
                    return;
                  }

                  if (permitirSeleccionLibre) {
                    alSeleccionarCoordenadas(
                      normalizarCoordenada(referencia.latitud_direccion),
                      normalizarCoordenada(referencia.longitud_direccion),
                    );
                  }
                }}
              >
                <span className="mapa-osm__pin mapa-osm__pin--referencia" />
                <span className="mapa-osm__etiqueta">
                  {referencia.calle_direccion}
                </span>
              </button>
            );
          })}

          {posicionSeleccionada ? (
            <div
              className="mapa-osm__seleccion"
              style={{
                left: posicionSeleccionada.left,
                top: posicionSeleccionada.top,
              }}
            >
              <span className="mapa-osm__pin mapa-osm__pin--seleccion" />
              <div className="mapa-osm__seleccion-etiqueta">
                <strong>Punto seleccionado</strong>
                {ubicacionYaRegistrada ? (
                  <span>
                    Lugar ya registrado
                    {detalleUbicacionRegistrada
                      ? `: ${detalleUbicacionRegistrada}`
                      : ''}
                  </span>
                ) : direccionFormateada ? (
                  <span>{direccionFormateada}</span>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="mapa-osm__controles" aria-label="Controles del mapa">
            <button
              type="button"
              onPointerDown={(evento) => evento.stopPropagation()}
              onClick={() => cambiarZoom(1)}
              aria-label="Acercar mapa"
            >
              <Plus size={16} />
            </button>
            <button
              type="button"
              onPointerDown={(evento) => evento.stopPropagation()}
              onClick={() => cambiarZoom(-1)}
              aria-label="Alejar mapa"
            >
              <Minus size={16} />
            </button>
          </div>
        </div>

        {cargandoUbicacion ? (
          <div className="mapa-selector__overlay">
            <div className="mapa-selector__overlay-contenido">
              <strong>Obteniendo direccion</strong>
              <p>Estamos interpretando la ubicacion seleccionada.</p>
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

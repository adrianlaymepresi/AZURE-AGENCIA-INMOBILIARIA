const GOOGLE_MAPS_CALLBACK = '__googleMapsInicializadoPublico';
const SCRIPT_SELECTOR = 'script[data-google-maps-publico-loader="true"]';
const GOOGLE_MAPS_TIMEOUT = 12000;

export interface CoordenadaMapaGoogle {
  lat: number;
  lng: number;
}

export interface MapaGoogle {
  fitBounds: (limites: LimitesGoogle, padding?: number) => void;
  setCenter: (coordenada: CoordenadaMapaGoogle) => void;
  setZoom: (zoom: number) => void;
}

export interface LimitesGoogle {
  extend: (coordenada: CoordenadaMapaGoogle) => void;
}

export interface MarcadorGoogle {
  addListener: (evento: 'click', oyente: () => void) => void;
}

export interface VentanaInfoGoogle {
  open: (opciones: { anchor?: MarcadorGoogle; map?: MapaGoogle }) => void;
  setContent: (contenido: string) => void;
}

export interface MarcadoresAvanzadosGoogle {
  AdvancedMarkerElement: new (opciones: {
    map: MapaGoogle;
    position: CoordenadaMapaGoogle;
    title?: string;
    content?: HTMLElement;
  }) => MarcadorGoogle;
}

export interface GoogleMapsGlobal {
  maps: {
    Map: new (
      elemento: HTMLElement,
      opciones: Record<string, unknown>,
    ) => MapaGoogle;
    InfoWindow: new (opciones?: Record<string, unknown>) => VentanaInfoGoogle;
    LatLngBounds: new () => LimitesGoogle;
    importLibrary: (biblioteca: 'marker') => Promise<MarcadoresAvanzadosGoogle>;
  };
}

type GoogleMapsWindow = Window & {
  google?: GoogleMapsGlobal;
  [GOOGLE_MAPS_CALLBACK]?: () => void;
};

let promesaGoogleMaps: Promise<GoogleMapsGlobal> | null = null;

function obtenerMensajeErrorCarga() {
  return 'No se pudo cargar Google Maps. Verifica NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.';
}

function esperarGoogleMaps() {
  return new Promise<GoogleMapsGlobal>((resolve, reject) => {
    const ventana = window as GoogleMapsWindow;
    const inicio = Date.now();
    const intervalo = window.setInterval(() => {
      if (ventana.google?.maps) {
        window.clearInterval(intervalo);
        resolve(ventana.google);
        return;
      }

      if (Date.now() - inicio > GOOGLE_MAPS_TIMEOUT) {
        window.clearInterval(intervalo);
        reject(new Error(obtenerMensajeErrorCarga()));
      }
    }, 120);
  });
}

export async function cargarGoogleMapsPublico() {
  if (typeof window === 'undefined') {
    throw new Error('Google Maps solo se puede cargar en el navegador');
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new Error(obtenerMensajeErrorCarga());
  }

  const ventana = window as GoogleMapsWindow;

  if (ventana.google?.maps) {
    return ventana.google;
  }

  if (promesaGoogleMaps) {
    return promesaGoogleMaps;
  }

  const scriptExistente = document.querySelector<HTMLScriptElement>(
    SCRIPT_SELECTOR,
  );

  if (scriptExistente) {
    promesaGoogleMaps = esperarGoogleMaps();
    return promesaGoogleMaps;
  }

  promesaGoogleMaps = new Promise<GoogleMapsGlobal>((resolve, reject) => {
    const script = document.createElement('script');
    const parametros = new URLSearchParams({
      key: apiKey,
      loading: 'async',
      callback: GOOGLE_MAPS_CALLBACK,
      v: 'weekly',
      libraries: 'marker',
      language: process.env.NEXT_PUBLIC_GOOGLE_MAPS_LANGUAGE ?? 'es',
      region: process.env.NEXT_PUBLIC_GOOGLE_MAPS_REGION ?? 'BO',
    });

    ventana[GOOGLE_MAPS_CALLBACK] = () => {
      if (!ventana.google?.maps) {
        reject(new Error(obtenerMensajeErrorCarga()));
        return;
      }

      resolve(ventana.google);
      delete ventana[GOOGLE_MAPS_CALLBACK];
    };

    script.async = true;
    script.defer = true;
    script.dataset.googleMapsPublicoLoader = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?${parametros.toString()}`;
    script.onerror = () => {
      promesaGoogleMaps = null;
      delete ventana[GOOGLE_MAPS_CALLBACK];
      reject(new Error(obtenerMensajeErrorCarga()));
    };

    document.head.append(script);
  });

  return promesaGoogleMaps;
}

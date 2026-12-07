import {
  describe,
  expect,
  it,
  jest,
  beforeEach,
  afterEach,
} from '@jest/globals';
import { DireccionesMapaService } from '../../../src/modules/direcciones/direcciones-mapa.service';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

type RespuestaFetch = { ok: boolean; json: () => Promise<unknown> };

const componente = (
  long_name: string,
  types: string[],
  short_name = long_name,
) => ({
  long_name,
  short_name,
  types,
});

const resultadoGoogleCompleto = {
  formatted_address: 'Av. 6 de Agosto 2500, La Paz, Bolivia',
  place_id: 'place-ficticio-1',
  address_components: [
    componente('Avenida 6 de Agosto', ['route']),
    componente('2500', ['street_number']),
    componente('Sopocachi', ['neighborhood']),
    componente('La Paz', ['locality']),
    componente('Departamento de La Paz', ['administrative_area_level_1'], 'LP'),
  ],
  geometry: { location: { lat: -16.509876543, lng: -68.127654321 } },
};

describe('DireccionesMapaService - geocodificacion Google y OpenStreetMap con fetch simulado (HU-09)', () => {
  let fetchSimulado: jest.Mock<
    (url: string, opciones?: unknown) => Promise<RespuestaFetch>
  >;
  let direccionesRepository: {
    buscarPorCoordenadas: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
  let fetchOriginal: typeof fetch;

  const crearServicio = (config: Record<string, string | undefined> = {}) =>
    new DireccionesMapaService(
      crearConfigServicePrueba({
        'entorno.googleMaps.apiKey': 'clave-ficticia',
        'entorno.googleMaps.language': 'es',
        'entorno.googleMaps.region': 'bo',
        'entorno.openStreetMap.nominatimUrl':
          'https://nominatim.ficticio.test///',
        'entorno.openStreetMap.userAgent': 'AgenteQA/1.0',
        ...config,
      }),
      direccionesRepository as never,
    );

  const responder = (contenido: unknown, ok = true) => {
    fetchSimulado.mockResolvedValueOnce({ ok, json: async () => contenido });
  };

  beforeEach(() => {
    fetchOriginal = global.fetch;
    fetchSimulado = jest.fn();
    global.fetch = fetchSimulado as unknown as typeof fetch;
    direccionesRepository = { buscarPorCoordenadas: jest.fn(async () => null) };
  });

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('HU-09 POSITIVO: busca por texto en Google, agrega ", Sucre, Bolivia" si no hay ciudad y mapea todos los componentes', async () => {
    responder({ status: 'OK', results: [resultadoGoogleCompleto] });

    const [resultado] = await crearServicio().buscarPorTexto({
      texto: '  calle   sin   ciudad ',
    });

    const url = new URL(fetchSimulado.mock.calls[0][0]);
    expect(url.searchParams.get('address')).toBe(
      'calle sin ciudad, Sucre, Bolivia',
    );
    expect(url.searchParams.get('region')).toBe('BO');
    expect(url.searchParams.get('components')).toBe('country:BO');
    expect(resultado).toEqual({
      direccion_formateada: 'Av. 6 de Agosto 2500, La Paz, Bolivia',
      departamento_direccion: 'LA PAZ',
      ciudad_direccion: 'La Paz',
      zona_direccion: 'Sopocachi',
      calle_direccion: 'Avenida 6 de Agosto 2500',
      latitud_direccion: -16.50987654,
      longitud_direccion: -68.12765432,
      place_id: 'place-ficticio-1',
      ya_registrada: false,
      direccion_existente: null,
      requiere_completar_manualmente: false,
    });
  });

  it('HU-09 POSITIVO: conserva el texto si menciona Bolivia y agrega ", Bolivia" si menciona una capital con tilde o una coma', async () => {
    responder({ status: 'ZERO_RESULTS', results: [] });
    responder({ status: 'ZERO_RESULTS', results: [] });
    responder({ status: 'ZERO_RESULTS', results: [] });
    const servicio = crearServicio();

    await servicio.buscarPorTexto({ texto: 'Plaza Murillo, bolivia' });
    await servicio.buscarPorTexto({
      texto: 'Avenida Blanco Galindo Cochabamba',
    });
    await servicio.buscarPorTexto({ texto: 'Calle 1, zona norte' });

    const direcciones = fetchSimulado.mock.calls.map((llamada) =>
      new URL(llamada[0]).searchParams.get('address'),
    );
    expect(direcciones).toEqual([
      'Plaza Murillo, bolivia',
      'Avenida Blanco Galindo Cochabamba, Bolivia',
      'Calle 1, zona norte, Bolivia',
    ]);
  });

  it('HU-09 POSITIVO: limita a 5 resultados y marca como ya registrada una coordenada existente', async () => {
    responder({
      status: 'OK',
      results: Array.from({ length: 7 }, () => resultadoGoogleCompleto),
    });
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue({
      id_direccion: 'dir-existente',
    });

    const resultados = await crearServicio().buscarPorTexto({
      texto: 'La Paz',
      excluirIdDireccion: 'dir-editada',
    });

    expect(resultados).toHaveLength(5);
    expect(resultados[0]).toMatchObject({
      ya_registrada: true,
      direccion_existente: { id_direccion: 'dir-existente' },
    });
    expect(direccionesRepository.buscarPorCoordenadas).toHaveBeenCalledWith(
      -16.50987654,
      -68.12765432,
      'dir-editada',
    );
  });

  it('HU-09 POSITIVO: usa alternativas de ciudad, zona y calle cuando faltan componentes principales', async () => {
    const servicio = crearServicio({
      'entorno.googleMaps.language': undefined,
      'entorno.googleMaps.region': undefined,
    });
    responder({
      status: 'OK',
      results: [
        {
          formatted_address: 'Lugar sin calle',
          address_components: [
            componente('Cercado', ['administrative_area_level_2']),
            componente('Zona Sur', ['sublocality_level_1']),
            componente('Avenida Principal', ['route']),
            componente('Potosí', ['administrative_area_level_1']),
          ],
          geometry: { location: { lat: -19.5, lng: -65.75 } },
        },
        {
          formatted_address: 'X'.repeat(200),
          address_components: [
            componente('Calacoto', ['sublocality_level_1']),
            componente('Calacoto Bajo', ['sublocality']),
            componente('Region desconocida', ['administrative_area_level_1']),
          ],
          geometry: { location: { lat: -16.54, lng: -68.08 } },
        },
        {
          formatted_address: 'Sin componentes',
          address_components: [componente('Barrio', ['sublocality'])],
          geometry: { location: { lat: -17, lng: -65 } },
        },
        {
          formatted_address: 'Ubicacion rural',
          address_components: [],
          geometry: { location: { lat: -18, lng: -64 } },
        },
      ],
    });

    const [primero, segundo, tercero, cuarto] = await servicio.buscarPorTexto({
      texto: 'Bolivia centro',
    });

    const url = new URL(fetchSimulado.mock.calls[0][0]);
    expect(url.searchParams.get('language')).toBe('es');
    expect(url.searchParams.get('region')).toBe('BO');
    expect(primero).toMatchObject({
      departamento_direccion: 'POTOSI',
      ciudad_direccion: 'Cercado',
      zona_direccion: 'Zona Sur',
      calle_direccion: 'Avenida Principal',
      place_id: null,
    });
    expect(segundo).toMatchObject({
      departamento_direccion: null,
      ciudad_direccion: 'Calacoto',
      zona_direccion: 'Calacoto',
      calle_direccion: 'X'.repeat(150),
    });
    expect(tercero).toMatchObject({
      ciudad_direccion: null,
      zona_direccion: 'Barrio',
      departamento_direccion: null,
    });
    expect(cuarto).toMatchObject({
      zona_direccion: null,
      ciudad_direccion: null,
      calle_direccion: 'Ubicacion rural',
    });
  });

  it('HU-09 POSITIVO: la busqueda inversa en Google sin resultados devuelve una ubicacion para completar manualmente', async () => {
    responder({ status: 'ZERO_RESULTS', results: [] });
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue({
      id_direccion: 'dir-1',
    });

    const resultado = await crearServicio().buscarPorCoordenadas({
      latitud_direccion: -16.123456789,
      longitud_direccion: -68.987654321,
    });

    expect(
      new URL(fetchSimulado.mock.calls[0][0]).searchParams.get('latlng'),
    ).toBe('-16.12345679,-68.98765432');
    expect(resultado).toMatchObject({
      direccion_formateada: 'Ubicacion seleccionada en el mapa',
      requiere_completar_manualmente: true,
      ya_registrada: true,
      calle_direccion: null,
    });
  });

  it('HU-09 POSITIVO: la busqueda inversa en Google con resultados mapea el primero', async () => {
    responder({ status: 'OK', results: [resultadoGoogleCompleto] });

    const resultado = await crearServicio().buscarPorCoordenadas({
      latitud_direccion: -16.5,
      longitud_direccion: -68.1,
    });

    expect(resultado.calle_direccion).toBe('Avenida 6 de Agosto 2500');
  });

  it.each([
    [
      'OVER_DAILY_LIMIT',
      undefined,
      'Esta opcion usa Google Geocoding y requiere que la empresa active la facturacion de Google Maps.',
    ],
    [
      'OVER_QUERY_LIMIT',
      undefined,
      'Google Maps alcanzo el limite de consultas disponible para la empresa.',
    ],
    [
      'REQUEST_DENIED',
      'You must enable Billing on the Google Cloud Project',
      'Esta opcion usa Google Geocoding y requiere que la empresa active la facturacion de Google Maps.',
    ],
    [
      'REQUEST_DENIED',
      'The provided API key is invalid',
      'La API de Google Maps no esta disponible. Revisa si la clave vencio, fue restringida o esta mal configurada.',
    ],
    [
      'REQUEST_DENIED',
      undefined,
      'La API de Google Maps no esta disponible. Revisa si la clave vencio, fue restringida o esta mal configurada.',
    ],
    ['INVALID_REQUEST', 'Parametro invalido', 'Parametro invalido'],
    [
      'UNKNOWN_ERROR',
      undefined,
      'No se pudo interpretar la ubicacion en Google Maps',
    ],
  ])(
    'HU-09 NEGATIVO: traduce el estado Google %s a un mensaje controlado 400',
    async (estado, mensajeProveedor, mensajeEsperado) => {
      responder({
        status: estado,
        results: [],
        error_message: mensajeProveedor,
      });

      await esperarFalloApi(
        crearServicio().buscarPorTexto({ texto: 'La Paz' }),
        400,
        mensajeEsperado,
      );
    },
  );

  it('HU-09 NEGATIVO: una caida de red o un HTTP no exitoso de Google devuelve mensaje de servidor no disponible', async () => {
    fetchSimulado.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    responder({}, false);
    const servicio = crearServicio();

    await esperarFalloApi(
      servicio.buscarPorTexto({ texto: 'La Paz' }),
      400,
      'No se pudo consultar Google Maps en este momento.',
    );
    await esperarFalloApi(
      servicio.buscarPorCoordenadas({
        latitud_direccion: 1,
        longitud_direccion: 1,
      }),
      400,
      'No se pudo consultar Google Maps en este momento.',
    );
  });

  it('HU-09 NEGATIVO: sin clave de Google configurada rechaza la consulta sin llamar al proveedor', async () => {
    await esperarFalloApi(
      crearServicio({ 'entorno.googleMaps.apiKey': undefined }).buscarPorTexto({
        texto: 'La Paz',
      }),
      400,
      'La configuracion de Google Maps esta incompleta',
    );
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('HU-09 POSITIVO: OpenStreetMap busca por texto con cabeceras de identificacion y normaliza la URL base', async () => {
    responder([
      {
        place_id: 987,
        display_name: 'Calle Comercio, La Paz, Bolivia',
        lat: '-16.4955',
        lon: '-68.1336',
        address: {
          road: 'Calle Comercio',
          house_number: '10',
          neighbourhood: 'Centro',
          city: 'La Paz',
          state: 'Departamento de La Paz',
        },
      },
      {
        display_name: 'Sendero sin ciudad',
        lat: '-17.1',
        lon: '-65.1',
        address: {
          footway: 'Sendero',
          suburb: 'Suburbio',
          town: 'Pueblo',
          state: 'Oruro',
        },
      },
      { display_name: 'Solo nombre', lat: '-18', lon: '-64' },
    ]);

    const resultados = await crearServicio().buscarPorTexto({
      texto: 'Calle Comercio La Paz',
      proveedor: 'openstreetmap',
    });

    const [url, opciones] = fetchSimulado.mock.calls[0] as [
      string,
      { headers: Record<string, string> },
    ];
    expect(url.startsWith('https://nominatim.ficticio.test/search?')).toBe(
      true,
    );
    expect(opciones.headers).toMatchObject({
      'User-Agent': 'AgenteQA/1.0',
      'Accept-Language': 'es',
    });
    expect(resultados[0]).toMatchObject({
      departamento_direccion: 'LA PAZ',
      ciudad_direccion: 'La Paz',
      zona_direccion: 'Centro',
      calle_direccion: 'Calle Comercio 10',
      place_id: '987',
      requiere_completar_manualmente: false,
    });
    expect(resultados[1]).toMatchObject({
      calle_direccion: 'Sendero',
      zona_direccion: 'Suburbio',
      ciudad_direccion: 'Pueblo',
      departamento_direccion: 'ORURO',
    });
    expect(resultados[2]).toMatchObject({
      calle_direccion: 'Solo nombre',
      ciudad_direccion: null,
      departamento_direccion: null,
      requiere_completar_manualmente: true,
    });
  });

  it('HU-09 POSITIVO: OpenStreetMap usa valores por defecto de URL y agente, y alternativas de via, ciudad y zona', async () => {
    responder([
      {
        display_name: 'A',
        lat: '-16',
        lon: '-68',
        address: {
          pedestrian: 'Paseo',
          city_district: 'Distrito',
          village: 'Aldea',
        },
      },
      {
        display_name: 'B',
        lat: '-16',
        lon: '-68',
        address: { path: 'Camino', municipality: 'Municipio' },
      },
      {
        display_name: 'C',
        lat: '-16',
        lon: '-68',
        address: { county: 'Provincia' },
      },
    ]);

    const resultados = await crearServicio({
      'entorno.openStreetMap.nominatimUrl': undefined,
      'entorno.openStreetMap.userAgent': undefined,
    }).buscarPorTexto({ texto: 'Bolivia', proveedor: 'openstreetmap' });

    const [url, opciones] = fetchSimulado.mock.calls[0] as [
      string,
      { headers: Record<string, string> },
    ];
    expect(url.startsWith('https://nominatim.openstreetmap.org/search')).toBe(
      true,
    );
    expect(opciones.headers['User-Agent']).toBe(
      'SistemaInmobiliarioWEBADMIN/1.0',
    );
    expect(
      resultados.map((r) => [
        r.calle_direccion,
        r.ciudad_direccion,
        r.zona_direccion,
      ]),
    ).toEqual([
      ['Paseo', 'Aldea', 'Distrito'],
      ['Camino', 'Municipio', null],
      ['C', 'Provincia', null],
    ]);
  });

  it('HU-09 POSITIVO: OpenStreetMap inverso mapea el resultado y, si no hay coordenadas, pide completar manualmente', async () => {
    responder({
      display_name: 'Plaza',
      lat: '-16.5',
      lon: '-68.15',
      address: { road: 'Plaza', city: 'El Alto' },
    });
    responder(null);
    const servicio = crearServicio();

    const encontrado = await servicio.buscarPorCoordenadas({
      latitud_direccion: -16.5,
      longitud_direccion: -68.15,
      proveedor: 'openstreetmap',
    });
    const vacio = await servicio.buscarPorCoordenadas({
      latitud_direccion: -16.5,
      longitud_direccion: -68.15,
      proveedor: 'openstreetmap',
    });

    expect(new URL(fetchSimulado.mock.calls[0][0]).pathname).toBe('/reverse');
    expect(encontrado).toMatchObject({
      calle_direccion: 'Plaza',
      ciudad_direccion: 'El Alto',
      requiere_completar_manualmente: false,
    });
    expect(vacio).toMatchObject({
      requiere_completar_manualmente: true,
      ya_registrada: false,
    });
  });

  it('HU-09 NEGATIVO: errores de red o HTTP de OpenStreetMap se traducen a mensaje controlado', async () => {
    fetchSimulado.mockRejectedValueOnce(new Error('timeout'));
    responder([], false);
    const servicio = crearServicio();

    await esperarFalloApi(
      servicio.buscarPorTexto({ texto: 'La Paz', proveedor: 'openstreetmap' }),
      400,
      'No se pudo consultar OpenStreetMap en este momento.',
    );
    await esperarFalloApi(
      servicio.buscarPorCoordenadas({
        latitud_direccion: 1,
        longitud_direccion: 1,
        proveedor: 'openstreetmap',
      }),
      400,
      'No se pudo consultar OpenStreetMap en este momento.',
    );
  });
});

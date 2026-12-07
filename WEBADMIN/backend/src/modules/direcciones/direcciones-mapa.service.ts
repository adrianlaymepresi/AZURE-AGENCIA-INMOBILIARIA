import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiException } from '../../common/exceptions/api.exception';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { BuscarDireccionMapaDto } from './dto/buscar-direccion-mapa.dto';
import { BuscarDireccionReversaDto } from './dto/buscar-direccion-reversa.dto';
import {
  CAPITALES_DIRECCION,
  DepartamentoDireccion,
} from './direcciones.constant';
import { ResultadoMapaDireccion } from './interfaces/direccion-mapa.interface';
import { DireccionesRepository } from './direcciones.repository';

interface ComponenteGoogle {
  long_name: string;
  short_name: string;
  types: string[];
}

interface ResultadoGoogleGeocoding {
  formatted_address: string;
  place_id?: string;
  address_components: ComponenteGoogle[];
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

interface RespuestaGoogleGeocoding {
  status: string;
  results: ResultadoGoogleGeocoding[];
  error_message?: string;
}

interface ResultadoOpenStreetMap {
  place_id?: number | string;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    pedestrian?: string;
    footway?: string;
    path?: string;
    house_number?: string;
    neighbourhood?: string;
    suburb?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
  };
}

const MENSAJE_GEOCODING_FACTURACION =
  'Esta opcion usa Google Geocoding y requiere que la empresa active la facturacion de Google Maps.';
const MENSAJE_GEOCODING_CUOTA =
  'Google Maps alcanzo el limite de consultas disponible para la empresa.';
const MENSAJE_GEOCODING_API =
  'La API de Google Maps no esta disponible. Revisa si la clave vencio, fue restringida o esta mal configurada.';
const MENSAJE_GEOCODING_SERVIDOR =
  'No se pudo consultar Google Maps en este momento.';
const MENSAJE_OPEN_STREET_MAP_SERVIDOR =
  'No se pudo consultar OpenStreetMap en este momento.';

@Injectable()
export class DireccionesMapaService {
  constructor(
    private readonly configService: ConfigService,
    private readonly direccionesRepository: DireccionesRepository,
  ) {}

  async buscarPorTexto(
    consulta: BuscarDireccionMapaDto,
  ): Promise<ResultadoMapaDireccion[]> {
    if (consulta.proveedor === 'openstreetmap') {
      return this.buscarPorTextoOpenStreetMap(consulta);
    }

    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');

    url.searchParams.set(
      'address',
      this.construirTextoBusquedaBolivia(consulta.texto),
    );
    url.searchParams.set('language', this.obtenerIdioma());
    url.searchParams.set('region', this.obtenerRegion().toUpperCase());
    url.searchParams.set('components', 'country:BO');
    url.searchParams.set('key', this.obtenerApiKey());

    const respuesta = await this.ejecutarConsulta(url);

    return Promise.all(
      respuesta.results
        .slice(0, 5)
        .map((resultado) =>
          this.mapearResultadoGoogle(resultado, consulta.excluirIdDireccion),
        ),
    );
  }

  async buscarPorCoordenadas(
    consulta: BuscarDireccionReversaDto,
  ): Promise<ResultadoMapaDireccion> {
    if (consulta.proveedor === 'openstreetmap') {
      return this.buscarPorCoordenadasOpenStreetMap(consulta);
    }

    const latitud = this.normalizarCoordenada(consulta.latitud_direccion);
    const longitud = this.normalizarCoordenada(consulta.longitud_direccion);
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');

    url.searchParams.set('latlng', `${latitud},${longitud}`);
    url.searchParams.set('language', this.obtenerIdioma());
    url.searchParams.set('region', this.obtenerRegion().toUpperCase());
    url.searchParams.set('key', this.obtenerApiKey());

    const respuesta = await this.ejecutarConsulta(url);

    if (respuesta.results.length === 0) {
      const direccionExistente =
        await this.direccionesRepository.buscarPorCoordenadas(
          latitud,
          longitud,
          consulta.excluirIdDireccion,
        );

      return {
        direccion_formateada: 'Ubicacion seleccionada en el mapa',
        departamento_direccion: null,
        ciudad_direccion: null,
        zona_direccion: null,
        calle_direccion: null,
        latitud_direccion: latitud,
        longitud_direccion: longitud,
        place_id: null,
        ya_registrada: Boolean(direccionExistente),
        direccion_existente: direccionExistente,
        requiere_completar_manualmente: true,
      };
    }

    return this.mapearResultadoGoogle(
      respuesta.results[0],
      consulta.excluirIdDireccion,
    );
  }

  private async buscarPorTextoOpenStreetMap(
    consulta: BuscarDireccionMapaDto,
  ): Promise<ResultadoMapaDireccion[]> {
    const url = new URL(`${this.obtenerOpenStreetMapUrl()}/search`);

    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '5');
    url.searchParams.set('countrycodes', 'bo');
    url.searchParams.set('q', this.construirTextoBusquedaBolivia(consulta.texto));

    const respuesta = await this.ejecutarConsultaOpenStreetMap<
      ResultadoOpenStreetMap[]
    >(url);

    return Promise.all(
      respuesta
        .slice(0, 5)
        .map((resultado) =>
          this.mapearResultadoOpenStreetMap(
            resultado,
            consulta.excluirIdDireccion,
          ),
        ),
    );
  }

  private async buscarPorCoordenadasOpenStreetMap(
    consulta: BuscarDireccionReversaDto,
  ): Promise<ResultadoMapaDireccion> {
    const latitud = this.normalizarCoordenada(consulta.latitud_direccion);
    const longitud = this.normalizarCoordenada(consulta.longitud_direccion);
    const url = new URL(`${this.obtenerOpenStreetMapUrl()}/reverse`);

    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('lat', String(latitud));
    url.searchParams.set('lon', String(longitud));

    const respuesta =
      await this.ejecutarConsultaOpenStreetMap<ResultadoOpenStreetMap | null>(
        url,
      );

    if (!respuesta?.lat || !respuesta?.lon) {
      const direccionExistente =
        await this.direccionesRepository.buscarPorCoordenadas(
          latitud,
          longitud,
          consulta.excluirIdDireccion,
        );

      return {
        direccion_formateada: 'Ubicacion seleccionada en el mapa',
        departamento_direccion: null,
        ciudad_direccion: null,
        zona_direccion: null,
        calle_direccion: null,
        latitud_direccion: latitud,
        longitud_direccion: longitud,
        place_id: null,
        ya_registrada: Boolean(direccionExistente),
        direccion_existente: direccionExistente,
        requiere_completar_manualmente: true,
      };
    }

    return this.mapearResultadoOpenStreetMap(
      respuesta,
      consulta.excluirIdDireccion,
    );
  }

  private async ejecutarConsulta(url: URL): Promise<RespuestaGoogleGeocoding> {
    let respuesta: Response;

    try {
      respuesta = await fetch(url.toString());
    } catch {
      throw ApiException.solicitudInvalida(MENSAJE_GEOCODING_SERVIDOR);
    }

    if (!respuesta.ok) {
      throw ApiException.solicitudInvalida(MENSAJE_GEOCODING_SERVIDOR);
    }

    const contenido = (await respuesta.json()) as RespuestaGoogleGeocoding;

    if (contenido.status === 'OK' || contenido.status === 'ZERO_RESULTS') {
      return contenido;
    }

    if (contenido.status === 'OVER_DAILY_LIMIT') {
      throw ApiException.solicitudInvalida(MENSAJE_GEOCODING_FACTURACION);
    }

    if (contenido.status === 'OVER_QUERY_LIMIT') {
      throw ApiException.solicitudInvalida(MENSAJE_GEOCODING_CUOTA);
    }

    if (contenido.status === 'REQUEST_DENIED') {
      throw ApiException.solicitudInvalida(
        contenido.error_message?.toLowerCase().includes('billing')
          ? MENSAJE_GEOCODING_FACTURACION
          : MENSAJE_GEOCODING_API,
      );
    }

    throw ApiException.solicitudInvalida(
      contenido.error_message ||
        'No se pudo interpretar la ubicacion en Google Maps',
    );
  }

  private async ejecutarConsultaOpenStreetMap<T>(url: URL): Promise<T> {
    let respuesta: Response;

    try {
      respuesta = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
          'Accept-Language': this.obtenerIdioma(),
          'User-Agent': this.obtenerOpenStreetMapUserAgent(),
        },
      });
    } catch {
      throw ApiException.solicitudInvalida(MENSAJE_OPEN_STREET_MAP_SERVIDOR);
    }

    if (!respuesta.ok) {
      throw ApiException.solicitudInvalida(MENSAJE_OPEN_STREET_MAP_SERVIDOR);
    }

    return (await respuesta.json()) as T;
  }

  private async mapearResultadoGoogle(
    resultado: ResultadoGoogleGeocoding,
    excluirIdDireccion?: string,
  ): Promise<ResultadoMapaDireccion> {
    const latitud = this.normalizarCoordenada(resultado.geometry.location.lat);
    const longitud = this.normalizarCoordenada(resultado.geometry.location.lng);
    const direccionExistente =
      await this.direccionesRepository.buscarPorCoordenadas(
        latitud,
        longitud,
        excluirIdDireccion,
      );

    return {
      direccion_formateada: resultado.formatted_address,
      departamento_direccion: this.obtenerDepartamento(resultado),
      ciudad_direccion: this.obtenerCiudad(resultado),
      zona_direccion: this.obtenerZona(resultado),
      calle_direccion: this.obtenerCalle(resultado),
      latitud_direccion: latitud,
      longitud_direccion: longitud,
      place_id: resultado.place_id ?? null,
      ya_registrada: Boolean(direccionExistente),
      direccion_existente: direccionExistente,
      requiere_completar_manualmente: false,
    };
  }

  private async mapearResultadoOpenStreetMap(
    resultado: ResultadoOpenStreetMap,
    excluirIdDireccion?: string,
  ): Promise<ResultadoMapaDireccion> {
    const latitud = this.normalizarCoordenada(Number(resultado.lat));
    const longitud = this.normalizarCoordenada(Number(resultado.lon));
    const direccionExistente =
      await this.direccionesRepository.buscarPorCoordenadas(
        latitud,
        longitud,
        excluirIdDireccion,
      );

    return {
      direccion_formateada: resultado.display_name,
      departamento_direccion: this.obtenerDepartamentoOpenStreetMap(resultado),
      ciudad_direccion: this.obtenerCiudadOpenStreetMap(resultado),
      zona_direccion: this.obtenerZonaOpenStreetMap(resultado),
      calle_direccion: this.obtenerCalleOpenStreetMap(resultado),
      latitud_direccion: latitud,
      longitud_direccion: longitud,
      place_id: resultado.place_id ? String(resultado.place_id) : null,
      ya_registrada: Boolean(direccionExistente),
      direccion_existente: direccionExistente,
      requiere_completar_manualmente:
        !this.obtenerCiudadOpenStreetMap(resultado) ||
        !this.obtenerCalleOpenStreetMap(resultado),
    };
  }

  private obtenerDepartamento(
    resultado: ResultadoGoogleGeocoding,
  ): DepartamentoDireccion | null {
    const componente = this.buscarComponente(resultado, [
      'administrative_area_level_1',
    ]);

    if (!componente) {
      return null;
    }

    const valor = `${componente.long_name} ${componente.short_name}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();

    const candidatos = Object.keys(
      CAPITALES_DIRECCION,
    ) as DepartamentoDireccion[];

    return (
      candidatos.find((departamento) => {
        const textoBase = departamento
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

        return valor.includes(textoBase);
      }) ?? null
    );
  }

  private obtenerDepartamentoOpenStreetMap(
    resultado: ResultadoOpenStreetMap,
  ): DepartamentoDireccion | null {
    return this.buscarDepartamentoPorTexto(resultado.address?.state ?? '');
  }

  private obtenerCiudad(resultado: ResultadoGoogleGeocoding) {
    return (
      this.buscarComponente(resultado, ['locality'])?.long_name ??
      this.buscarComponente(resultado, ['administrative_area_level_2'])
        ?.long_name ??
      this.buscarComponente(resultado, ['sublocality_level_1'])?.long_name ??
      null
    );
  }

  private obtenerCiudadOpenStreetMap(resultado: ResultadoOpenStreetMap) {
    const direccion = resultado.address;

    return (
      direccion?.city ??
      direccion?.town ??
      direccion?.village ??
      direccion?.municipality ??
      direccion?.county ??
      null
    );
  }

  private obtenerZona(resultado: ResultadoGoogleGeocoding) {
    return (
      this.buscarComponente(resultado, ['neighborhood'])?.long_name ??
      this.buscarComponente(resultado, ['sublocality_level_1'])?.long_name ??
      this.buscarComponente(resultado, ['sublocality'])?.long_name ??
      null
    );
  }

  private obtenerZonaOpenStreetMap(resultado: ResultadoOpenStreetMap) {
    const direccion = resultado.address;

    return (
      direccion?.neighbourhood ??
      direccion?.suburb ??
      direccion?.city_district ??
      null
    );
  }

  private obtenerCalle(resultado: ResultadoGoogleGeocoding) {
    const ruta = this.buscarComponente(resultado, ['route'])?.long_name ?? null;
    const numero =
      this.buscarComponente(resultado, ['street_number'])?.long_name ?? null;

    if (ruta && numero) {
      return `${ruta} ${numero}`;
    }

    if (ruta) {
      return ruta;
    }

    return resultado.formatted_address.slice(0, 150);
  }

  private obtenerCalleOpenStreetMap(resultado: ResultadoOpenStreetMap) {
    const direccion = resultado.address;
    const via =
      direccion?.road ??
      direccion?.pedestrian ??
      direccion?.footway ??
      direccion?.path ??
      null;
    const numero = direccion?.house_number ?? null;

    if (via && numero) {
      return `${via} ${numero}`;
    }

    if (via) {
      return via;
    }

    return resultado.display_name.slice(0, 150);
  }

  private buscarComponente(
    resultado: ResultadoGoogleGeocoding,
    tipos: string[],
  ) {
    return (
      resultado.address_components.find((componente) =>
        tipos.some((tipo) => componente.types.includes(tipo)),
      ) ?? null
    );
  }

  private normalizarCoordenada(valor: number) {
    return Number(valor.toFixed(8));
  }

  private construirTextoBusquedaBolivia(texto: string) {
    const textoNormalizado = normalizarTextoEspacios(texto);
    const textoComparacion = this.normalizarTextoComparacion(textoNormalizado);
    const mencionaBolivia = textoComparacion.includes('BOLIVIA');
    const mencionaUbicacionManual = textoNormalizado.includes(',');
    const mencionaCiudadBolivia = this.mencionaCiudadODepartamentoBolivia(
      textoComparacion,
    );

    if (mencionaBolivia) {
      return textoNormalizado;
    }

    if (mencionaUbicacionManual || mencionaCiudadBolivia) {
      return `${textoNormalizado}, Bolivia`;
    }

    return `${textoNormalizado}, Sucre, Bolivia`;
  }

  private mencionaCiudadODepartamentoBolivia(textoComparacion: string) {
    const departamentos = Object.keys(
      CAPITALES_DIRECCION,
    ) as DepartamentoDireccion[];
    const candidatos = new Set<string>();

    departamentos.forEach((departamento) => {
      candidatos.add(this.normalizarTextoComparacion(departamento));
      candidatos.add(
        this.normalizarTextoComparacion(CAPITALES_DIRECCION[departamento]),
      );
    });

    return Array.from(candidatos).some((candidato) =>
      textoComparacion.includes(candidato),
    );
  }

  private buscarDepartamentoPorTexto(texto: string) {
    const valor = this.normalizarTextoComparacion(texto);
    const candidatos = Object.keys(
      CAPITALES_DIRECCION,
    ) as DepartamentoDireccion[];

    return (
      candidatos.find((departamento) =>
        valor.includes(this.normalizarTextoComparacion(departamento)),
      ) ?? null
    );
  }

  private normalizarTextoComparacion(texto: string) {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
  }

  private obtenerApiKey() {
    const apiKey = this.configService.get<string>('entorno.googleMaps.apiKey');

    if (!apiKey) {
      throw ApiException.solicitudInvalida(
        'La configuracion de Google Maps esta incompleta',
      );
    }

    return apiKey;
  }

  private obtenerIdioma() {
    return (
      this.configService.get<string>('entorno.googleMaps.language') ?? 'es'
    );
  }

  private obtenerRegion() {
    return this.configService.get<string>('entorno.googleMaps.region') ?? 'bo';
  }

  private obtenerOpenStreetMapUrl() {
    return (
      this.configService.get<string>('entorno.openStreetMap.nominatimUrl') ??
      'https://nominatim.openstreetmap.org'
    ).replace(/\/+$/, '');
  }

  private obtenerOpenStreetMapUserAgent() {
    return (
      this.configService.get<string>('entorno.openStreetMap.userAgent') ??
      'SistemaInmobiliarioWEBADMIN/1.0'
    );
  }
}

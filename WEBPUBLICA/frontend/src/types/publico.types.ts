export type RolPublicoEquipo = 'BROKER' | 'SECRETARIA' | 'ASESOR';
export type TipoOperacionPublica = 'venta' | 'alquiler' | 'anticretico';

export interface MetadatosPaginacion {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
  tieneAnterior: boolean;
  tieneSiguiente: boolean;
}

export interface TipoCambioPublico {
  valor: number;
  updated_at: string;
}

export interface MiembroEquipoPublicoResumen {
  nombre_usuario: string;
  nombre_completo: string;
  rol: RolPublicoEquipo;
  sexo_empleado: '0' | '1';
  url_foto_usuario: string | null;
  correo_electronico: string;
  telefono: string | null;
  ciudad_referencia: string | null;
  total_propiedades_publicas: number;
}

export interface EquipoPublicoInicio {
  gerencia: MiembroEquipoPublicoResumen[];
  asesores: MiembroEquipoPublicoResumen[];
  tipo_cambio: TipoCambioPublico;
}

export interface PropiedadPublicaResumen {
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  precio_publicado_propiedad: number;
  tipo_operacion_propiedad: TipoOperacionPublica;
  departamento_direccion: string | null;
  ciudad_direccion: string | null;
  zona_direccion: string | null;
  superficie_propiedad: number | null;
  num_dormitorios: number | null;
  num_banos: number | null;
  url_portada: string | null;
  descripcion_portada: string | null;
  asesor_responsable: {
    nombre_usuario: string;
    nombre_completo: string;
    url_foto_usuario: string | null;
    correo_electronico: string | null;
    telefono: string | null;
    sexo_empleado: '0' | '1';
  } | null;
}

export interface ListadoPropiedadesPublicas {
  registros: PropiedadPublicaResumen[];
  paginacion: MetadatosPaginacion;
  tipo_cambio: TipoCambioPublico;
}

export interface PropiedadPublicaDetalle extends PropiedadPublicaResumen {
  descripcion_propiedad: string | null;
  estado_propiedad: string;
  fecha_publicacion_propiedad: string | null;
  direccion: {
    departamento_direccion: string | null;
    ciudad_direccion: string;
    zona_direccion: string | null;
    calle_direccion: string;
    latitud_direccion: number | null;
    longitud_direccion: number | null;
  } | null;
  detallepropiedad: {
    num_dormitorios: number;
    num_banos: number;
    num_ambientes: number;
    num_pisos: number | null;
    piso_propiedad: string | null;
    numero_unidad_propiedad: string | null;
    capacidad_estacionamiento: number;
    superficie_construida: number | null;
    tiene_jardin: boolean;
    tiene_piscina: boolean;
    tiene_garaje: boolean;
    tiene_garaje_techado: boolean;
    tiene_ascensor: boolean;
    tiene_balcon: boolean;
    tiene_terraza: boolean;
    tiene_sala_estar: boolean;
    tiene_cocina_equipada: boolean;
    tiene_lavanderia: boolean;
    tiene_deposito: boolean;
    tiene_escritorio: boolean;
    tiene_parrillero: boolean;
    tiene_gas_domiciliario: boolean;
    tiene_agua_domiciliaria: boolean;
    tiene_electricidad_domiciliaria: boolean;
    tiene_internet: boolean;
    tiene_amoblado: boolean;
    acepta_mascotas: boolean;
    antiguedad_anios: number | null;
    estado_construccion: string | null;
  } | null;
  galeria: Array<{
    url_imagen: string | null;
    descripcion_imagen: string | null;
    es_portada_imagen: boolean;
    orden_imagen: number;
  }>;
}

export interface RespuestaPropiedadPublicaDetalle {
  propiedad: PropiedadPublicaDetalle;
  tipo_cambio: TipoCambioPublico;
}

export interface PuntoMapaPropiedadPublica {
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  tipo_operacion_propiedad: TipoOperacionPublica;
  precio_publicado_propiedad: number;
  latitud_direccion: number;
  longitud_direccion: number;
  departamento_direccion: string | null;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
  url_portada: string | null;
}

export interface PropiedadesMapaPublicas {
  propiedades: PuntoMapaPropiedadPublica[];
  tipo_cambio: TipoCambioPublico;
}

export interface AsesorPublicoDetalle {
  nombre_usuario: string;
  nombre_completo: string;
  url_foto_usuario: string | null;
  correo_electronico: string;
  telefono: string | null;
  sexo_empleado: '0' | '1';
  ciudad_referencia: string | null;
  total_propiedades_publicas: number;
  propiedades: PropiedadPublicaResumen[];
}

export interface FiltrosPropiedadesPublicas {
  busqueda: string;
  tipoOperacion: '' | TipoOperacionPublica;
  precioMin: string;
  precioMax: string;
  dormitoriosMin: string;
  banosMin: string;
  ambientesMin: string;
  superficieMin: string;
  departamento: string;
  ciudadSeleccionada: string;
  otraCiudad: string;
  ciudad: string;
  tienePiscina: boolean;
  tieneGaraje: boolean;
  tieneJardin: boolean;
  tieneTerraza: boolean;
  tieneAmoblado: boolean;
  aceptaMascotas: boolean;
}

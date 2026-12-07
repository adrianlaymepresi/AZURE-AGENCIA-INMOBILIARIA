import { MetadatosPaginacion } from '../../../common/interfaces/respuesta-paginada.interface';
import { TipoOperacionPropiedad } from '../../propiedades/interfaces/propiedad.interface';

export type RolPublicoEquipo = 'BROKER' | 'SECRETARIA' | 'ASESOR';

export interface EmpleadoEquipoPublico {
  id_empleado: string;
  nombres_completo_empleado: string;
  apellidos_completo_empleado: string;
  sexo_empleado: string;
  correo_electronico_empleado: string;
  telefono_empleado: string | null;
  es_activo_empleado: boolean;
  deleted_at: string | null;
}

export interface RolEquipoPublico {
  nombre_rol: string;
}

export interface UsuarioEquipoPublicoBase {
  id_usuario: string;
  nombre_usuario: string;
  url_foto_usuario: string | null;
  es_activo_usuario: boolean;
  deleted_at: string | null;
  empleado: EmpleadoEquipoPublico | null;
  rol: RolEquipoPublico | null;
}

export interface MiembroEquipoPublicoResumen {
  nombre_usuario: string;
  nombre_completo: string;
  rol: RolPublicoEquipo;
  sexo_empleado: string;
  url_foto_usuario: string | null;
  correo_electronico: string;
  telefono: string | null;
  ciudad_referencia: string | null;
  total_propiedades_publicas: number;
}

export interface EquipoPublicoInicio {
  gerencia: MiembroEquipoPublicoResumen[];
  asesores: MiembroEquipoPublicoResumen[];
  tipo_cambio: {
    valor: number;
    updated_at: string;
  };
}

export interface EmpleadoAsesorPropiedadPublica {
  nombres_completo_empleado: string;
  apellidos_completo_empleado: string;
  sexo_empleado: string;
  correo_electronico_empleado: string;
  telefono_empleado: string | null;
  es_activo_empleado: boolean;
  deleted_at: string | null;
}

export interface ColocadorPropiedadPublica {
  id_usuario: string;
  nombre_usuario: string;
  url_foto_usuario: string | null;
  es_activo_usuario: boolean;
  deleted_at: string | null;
  rol: RolEquipoPublico | null;
  empleado: EmpleadoAsesorPropiedadPublica | null;
}

export interface DireccionPropiedadPublica {
  departamento_direccion: string | null;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
  latitud_direccion: number | null;
  longitud_direccion: number | null;
}

export interface DetallePropiedadPublica {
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
}

export interface ImagenPropiedadPublica {
  url_imagen: string | null;
  descripcion_imagen: string | null;
  es_portada_imagen: boolean;
  orden_imagen: number;
}

export interface PropiedadPublicaBase {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  descripcion_propiedad: string | null;
  precio_publicado_propiedad: number;
  superficie_propiedad: number | null;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  estado_propiedad: string;
  fecha_publicacion_propiedad: string | null;
  direccion: DireccionPropiedadPublica | null;
  detallepropiedad: DetallePropiedadPublica | null;
  colocador: ColocadorPropiedadPublica | null;
  portada: ImagenPropiedadPublica | null;
}

export interface PropiedadPublicaResumen {
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  precio_publicado_propiedad: number;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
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
    sexo_empleado: string;
  } | null;
}

export interface PropiedadPublicaDetalle extends PropiedadPublicaResumen {
  descripcion_propiedad: string | null;
  estado_propiedad: string;
  fecha_publicacion_propiedad: string | null;
  direccion: DireccionPropiedadPublica | null;
  detallepropiedad: DetallePropiedadPublica | null;
  galeria: ImagenPropiedadPublica[];
}

export interface ListadoPropiedadesPublicas {
  registros: PropiedadPublicaResumen[];
  paginacion: MetadatosPaginacion;
  tipo_cambio: {
    valor: number;
    updated_at: string;
  };
}

export interface PuntoMapaPropiedadPublica {
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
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
  tipo_cambio: {
    valor: number;
    updated_at: string;
  };
}

export interface AsesorPublicoDetalle {
  nombre_usuario: string;
  nombre_completo: string;
  url_foto_usuario: string | null;
  correo_electronico: string;
  telefono: string | null;
  sexo_empleado: string;
  ciudad_referencia: string | null;
  total_propiedades_publicas: number;
  propiedades: PropiedadPublicaResumen[];
}

export type TipoOperacionPropiedad = 'venta' | 'alquiler' | 'anticretico';
export type EstadoPropiedad =
  | 'disponible'
  | 'reservada'
  | 'vendida'
  | 'alquilada'
  | 'anticretada'
  | 'inactiva';
export type EstadoConstruccionPropiedad =
  | 'nuevo'
  | 'bueno'
  | 'regular'
  | 'a_refaccionar'
  | 'en_construccion';

export interface DireccionPropiedad {
  id_direccion: string;
  departamento_direccion: string | null;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
  latitud_direccion: number | null;
  longitud_direccion: number | null;
}

export interface PropietarioPropiedad {
  id_propietario: string;
  ci_propietario: string;
  nombres_completo_propietario: string;
  apellidos_completo_propietario: string;
  telefono_propietario: string | null;
  correo_electronico_propietario: string | null;
}

export interface UsuarioPropiedad {
  id_usuario: string;
  nombre_usuario: string;
  empleado?: {
    ci_empleado: string;
    sexo_empleado?: '0' | '1';
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
  } | null;
  rol?: {
    nombre_rol: string;
  } | null;
}

export interface DetallePropiedad {
  id_detalle: string;
  id_propiedad: string;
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
  estado_construccion: EstadoConstruccionPropiedad | null;
  created_at: string;
  updated_at: string;
}

export interface Propiedad {
  id_propiedad: string;
  id_direccion: string;
  id_propietario: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad: string | null;
  titulo_propiedad: string;
  descripcion_propiedad: string | null;
  precio_publicado_propiedad: number;
  superficie_propiedad: number | null;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  estado_propiedad: EstadoPropiedad;
  id_usuario_captador: string | null;
  id_usuario_colocador: string | null;
  fecha_captacion_propiedad: string | null;
  fecha_publicacion_propiedad: string | null;
  fecha_cierre_propiedad: string | null;
  porcentaje_captacion_propiedad: number;
  porcentaje_colocacion_propiedad: number;
  porcentaje_ganancia_empresa_propiedad: number;
  es_activo_propiedad: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  direccion?: DireccionPropiedad | null;
  propietario?: PropietarioPropiedad | null;
  captador?: UsuarioPropiedad | null;
  colocador?: UsuarioPropiedad | null;
  detallepropiedad?: DetallePropiedad | null;
}

export interface CrearPropiedadPayload {
  id_direccion: string;
  id_propietario: string;
  codigo_catastral_propiedad?: string;
  titulo_propiedad: string;
  descripcion_propiedad?: string;
  precio_publicado_propiedad: number;
  superficie_propiedad?: number;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  id_usuario_captador?: string;
  id_usuario_colocador?: string;
  fecha_captacion_propiedad?: string;
  porcentaje_captacion_propiedad?: number;
  porcentaje_colocacion_propiedad?: number;
  porcentaje_ganancia_empresa_propiedad?: number;
}

export type ActualizarPropiedadPayload = Partial<
  Omit<CrearPropiedadPayload, 'id_usuario_captador' | 'id_usuario_colocador'>
> & {
  id_usuario_captador?: string | null;
  id_usuario_colocador?: string | null;
};

export interface CrearDetallePropiedadPayload {
  num_dormitorios: number;
  num_banos: number;
  num_ambientes: number;
  num_pisos?: number;
  piso_propiedad?: string;
  numero_unidad_propiedad?: string;
  capacidad_estacionamiento: number;
  superficie_construida?: number;
  tiene_jardin?: boolean;
  tiene_piscina?: boolean;
  tiene_garaje?: boolean;
  tiene_garaje_techado?: boolean;
  tiene_ascensor?: boolean;
  tiene_balcon?: boolean;
  tiene_terraza?: boolean;
  tiene_sala_estar?: boolean;
  tiene_cocina_equipada?: boolean;
  tiene_lavanderia?: boolean;
  tiene_deposito?: boolean;
  tiene_escritorio?: boolean;
  tiene_parrillero?: boolean;
  tiene_gas_domiciliario?: boolean;
  tiene_agua_domiciliaria?: boolean;
  tiene_electricidad_domiciliaria?: boolean;
  tiene_internet?: boolean;
  tiene_amoblado?: boolean;
  acepta_mascotas?: boolean;
  antiguedad_anios?: number;
  estado_construccion?: EstadoConstruccionPropiedad;
}

export type ActualizarDetallePropiedadPayload =
  Partial<CrearDetallePropiedadPayload>;

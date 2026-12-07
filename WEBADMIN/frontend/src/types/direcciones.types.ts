export type DepartamentoDireccion =
  | 'CHUQUISACA'
  | 'LA PAZ'
  | 'COCHABAMBA'
  | 'ORURO'
  | 'POTOSI'
  | 'TARIJA'
  | 'SANTA CRUZ'
  | 'BENI'
  | 'PANDO';

export type ProveedorMapaDireccion = 'google' | 'openstreetmap';

export interface Direccion {
  id_direccion: string;
  departamento_direccion: DepartamentoDireccion;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
  latitud_direccion: number;
  longitud_direccion: number;
  created_at: string;
  updated_at: string;
}

export interface DireccionExistenteResumen {
  id_direccion: string;
  departamento_direccion: DepartamentoDireccion;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
}

export interface DireccionReferenciaMapa {
  id_direccion: string;
  calle_direccion: string;
  ciudad_direccion: string;
  latitud_direccion: number;
  longitud_direccion: number;
}

export interface CrearDireccionPayload {
  departamento_direccion: DepartamentoDireccion;
  ciudad_direccion: string;
  zona_direccion?: string;
  calle_direccion: string;
  latitud_direccion: number;
  longitud_direccion: number;
}

export type ActualizarDireccionPayload = Partial<CrearDireccionPayload>;

export interface ResultadoMapaDireccion {
  direccion_formateada: string;
  departamento_direccion: DepartamentoDireccion | null;
  ciudad_direccion: string | null;
  zona_direccion: string | null;
  calle_direccion: string | null;
  latitud_direccion: number;
  longitud_direccion: number;
  place_id: string | null;
  ya_registrada: boolean;
  direccion_existente: DireccionExistenteResumen | null;
  requiere_completar_manualmente: boolean;
}

export interface RespuestaBusquedaMapaDireccion {
  resultados: ResultadoMapaDireccion[];
}

export interface RespuestaReversaMapaDireccion {
  resultado: ResultadoMapaDireccion;
}

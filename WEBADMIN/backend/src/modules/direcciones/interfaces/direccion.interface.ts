import type { DepartamentoDireccion } from '../direcciones.constant';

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

export type CrearDireccion = Pick<
  Direccion,
  | 'departamento_direccion'
  | 'ciudad_direccion'
  | 'zona_direccion'
  | 'calle_direccion'
  | 'latitud_direccion'
  | 'longitud_direccion'
>;

export type ActualizarDireccion = Partial<CrearDireccion> & {
  updated_at: string;
};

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

export interface DireccionTextoSimilarResumen {
  id_direccion: string;
  departamento_direccion: DepartamentoDireccion;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
}

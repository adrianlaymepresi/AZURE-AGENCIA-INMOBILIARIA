export interface Propietario {
  id_propietario: string;
  ci_propietario: string;
  nombres_completo_propietario: string;
  apellidos_completo_propietario: string;
  fecha_nacimiento_propietario: string | null;
  telefono_propietario: string | null;
  correo_electronico_propietario: string | null;
  es_activo_propietario: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type CrearPropietario = Pick<
  Propietario,
  | 'ci_propietario'
  | 'nombres_completo_propietario'
  | 'apellidos_completo_propietario'
  | 'fecha_nacimiento_propietario'
  | 'telefono_propietario'
  | 'correo_electronico_propietario'
  | 'es_activo_propietario'
>;

export type ActualizarPropietario = Partial<CrearPropietario> & {
  updated_at: string;
  deleted_at?: string | null;
};

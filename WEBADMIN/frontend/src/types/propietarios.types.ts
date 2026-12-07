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

export interface CrearPropietarioPayload {
  ci_propietario: string;
  nombres_completo_propietario: string;
  apellidos_completo_propietario: string;
  fecha_nacimiento_propietario?: string;
  telefono_propietario?: string;
  correo_electronico_propietario?: string;
}

export type ActualizarPropietarioPayload = Partial<CrearPropietarioPayload>;

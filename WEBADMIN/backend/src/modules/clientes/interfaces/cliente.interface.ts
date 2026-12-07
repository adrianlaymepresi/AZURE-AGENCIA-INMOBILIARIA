export type OrigenCliente = 'web' | 'referido' | 'redes_sociales' | 'otro';

export interface Cliente {
  id_cliente: string;
  ci_cliente: string;
  nombres_completo_cliente: string;
  apellidos_completo_cliente: string;
  telefono_cliente: string | null;
  correo_electronico_cliente: string | null;
  preferencia_zona_cliente: string | null;
  presupuesto_max_cliente: number | null;
  origen_cliente: OrigenCliente | null;
  id_usuario_registrador: string | null;
  es_activo_cliente: boolean;
  fecha_registro_cliente: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type CrearCliente = Pick<
  Cliente,
  | 'ci_cliente'
  | 'nombres_completo_cliente'
  | 'apellidos_completo_cliente'
  | 'telefono_cliente'
  | 'correo_electronico_cliente'
  | 'preferencia_zona_cliente'
  | 'presupuesto_max_cliente'
  | 'origen_cliente'
  | 'id_usuario_registrador'
  | 'es_activo_cliente'
>;

export type ActualizarCliente = Partial<CrearCliente> & {
  updated_at: string;
  deleted_at?: string | null;
};

import {
  DireccionRelacionPropiedad,
  PropietarioRelacionPropiedad,
} from '../../propiedades/interfaces/propiedad.interface';

export type EstadoCita =
  | 'pendiente'
  | 'confirmada'
  | 'realizada'
  | 'cancelada'
  | 'no_asistio_cliente'
  | 'no_asistio_asesor';

export interface ClienteRelacionCita {
  id_cliente: string;
  ci_cliente: string;
  nombres_completo_cliente: string;
  apellidos_completo_cliente: string;
  telefono_cliente: string | null;
  correo_electronico_cliente: string | null;
}

export interface PropiedadDisponibilidadVisita {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
}

export interface AsesorRelacionCita {
  id_usuario: string;
  nombre_usuario: string;
  empleado?: {
    id_empleado?: string;
    ci_empleado: string;
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
  } | null;
  rol?: {
    nombre_rol: string;
  } | null;
}

export interface PropiedadRelacionCita {
  id_propiedad: string;
  id_usuario_colocador?: string | null;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad?: string | null;
  titulo_propiedad: string;
  estado_propiedad: string;
  es_activo_propiedad?: boolean;
  direccion?: DireccionRelacionPropiedad | null;
  propietario?: PropietarioRelacionPropiedad | null;
}

export interface VisitaRegistro {
  id_cita: string;
  id_propiedad: string;
  id_cliente: string | null;
  id_usuario_asesor: string;
  fecha_inicio_cita: string;
  fecha_fin_cita: string;
  duracion_minutos_cita: number;
  lugar_encuentro_cita: string | null;
  estado_cita: EstadoCita;
  nota_cita: string | null;
  motivo_cancelacion_cita: string | null;
  observacion_resultado_cita: string | null;
  recordatorio_minutos_cita: number;
  es_activo_cita: boolean;
  created_at: string;
  updated_at: string;
  propiedad?: PropiedadRelacionCita | null;
  cliente?: ClienteRelacionCita | null;
  asesor?: AsesorRelacionCita | null;
}

export type CrearVisita = Omit<
  VisitaRegistro,
  'id_cita' | 'created_at' | 'updated_at' | 'propiedad' | 'cliente' | 'asesor'
>;

export type ActualizarVisita = Partial<CrearVisita> & {
  updated_at: string;
};

export interface OpcionDisponibilidadVisita {
  id_cita: string;
  id_propiedad: string;
  id_usuario_asesor: string;
  fecha_inicio_cita: string;
  fecha_fin_cita: string;
  estado_cita: EstadoCita;
  propiedad?: PropiedadDisponibilidadVisita | null;
}

export interface ResumenDashboardVisitas {
  fecha_operativa: string;
  visitas_hoy: VisitaRegistro[];
  citas_confirmadas_vencidas: VisitaRegistro[];
}

export interface ResultadoAyudaNoAsistioAsesorDashboard {
  total_citas_actualizadas: number;
  id_citas_actualizadas: string[];
}

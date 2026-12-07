import { DireccionPropiedad, PropietarioPropiedad } from '@/src/types/propiedades.types';

export type EstadoCita =
  | 'pendiente'
  | 'confirmada'
  | 'realizada'
  | 'cancelada'
  | 'no_asistio_cliente'
  | 'no_asistio_asesor';

export interface ClienteVisita {
  id_cliente: string;
  ci_cliente: string;
  nombres_completo_cliente: string;
  apellidos_completo_cliente: string;
  telefono_cliente: string | null;
  correo_electronico_cliente: string | null;
}

export interface AsesorVisita {
  id_usuario: string;
  nombre_usuario: string;
  empleado?: {
    id_empleado?: string;
    ci_empleado: string;
    sexo_empleado?: '0' | '1';
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
  } | null;
  rol?: {
    nombre_rol: string;
  } | null;
}

export interface PropiedadVisita {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad?: string | null;
  titulo_propiedad: string;
  estado_propiedad: string;
  es_activo_propiedad?: boolean;
  direccion?: DireccionPropiedad | null;
  propietario?: PropietarioPropiedad | null;
}

export interface Visita {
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
  propiedad?: PropiedadVisita | null;
  cliente?: ClienteVisita | null;
  asesor?: AsesorVisita | null;
}

export interface CrearVisitaPayload {
  id_propiedad: string;
  id_cliente: string | null;
  id_usuario_asesor: string;
  fecha_cita: string;
  hora_inicio_cita: string;
  duracion_minutos_cita: 180 | 210 | 240;
  lugar_encuentro_cita?: string;
  estado_cita?: 'pendiente' | 'confirmada';
  nota_cita?: string;
}

export interface ActualizarVisitaPayload {
  id_propiedad?: string;
  id_cliente?: string | null;
  id_usuario_asesor?: string;
  fecha_cita?: string;
  hora_inicio_cita?: string;
  duracion_minutos_cita?: 180 | 210 | 240;
  lugar_encuentro_cita?: string;
  estado_cita?: 'pendiente' | 'confirmada';
  nota_cita?: string;
}

export interface DisponibilidadVisita {
  fecha_cita: string;
  bloques_ocupados: Array<{
    id_cita: string;
    id_propiedad: string;
    id_usuario_asesor: string;
    fecha_inicio_cita: string;
    fecha_fin_cita: string;
    estado_cita: EstadoCita;
    propiedad?: {
      id_propiedad: string;
      codigo_publico_propiedad: string;
      titulo_propiedad: string;
    } | null;
  }>;
}

export interface ResumenDashboardVisitas {
  fecha_operativa: string;
  visitas_hoy: Visita[];
  citas_confirmadas_vencidas: Visita[];
}

export interface ResultadoAyudaNoAsistioAsesorDashboard {
  total_citas_actualizadas: number;
  id_citas_actualizadas: string[];
}

import {
  DireccionPropiedad,
  PropietarioPropiedad,
  TipoOperacionPropiedad,
  UsuarioPropiedad,
} from '@/src/types/propiedades.types';

export type ModalidadPagoContrato = 'contado' | 'cuotas';
export type EstadoContrato = 'vigente' | 'cerrado' | 'anulado';
export type EstadoPagoContrato = 'pendiente' | 'pagado' | 'vencido' | 'anulado';

export interface PropiedadContrato {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad: string | null;
  titulo_propiedad: string;
  precio_publicado_propiedad: number;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  estado_propiedad: string;
  es_activo_propiedad: boolean;
  fecha_cierre_propiedad: string | null;
  direccion?: DireccionPropiedad | null;
  propietario?: PropietarioPropiedad | null;
  colocador?: UsuarioPropiedad | null;
}

export interface ClienteContrato {
  id_cliente: string;
  ci_cliente: string;
  nombres_completo_cliente: string;
  apellidos_completo_cliente: string;
  telefono_cliente: string | null;
  correo_electronico_cliente: string | null;
}

export interface ContratoPago {
  id_contrato_operacion: string;
  id_propiedad: string;
  id_cliente: string;
  id_usuario_colocador: string | null;
  tipo_operacion_contrato: TipoOperacionPropiedad;
  modalidad_pago_contrato: ModalidadPagoContrato;
  numero_cuotas_contrato: number;
  precio_cierre_contrato: number;
  fecha_inicio_contrato: string;
  fecha_fin_contrato: string | null;
  fecha_cierre_contrato: string | null;
  estado_contrato: EstadoContrato;
  observaciones_contrato: string | null;
  created_at: string;
  updated_at: string;
  propiedad?: PropiedadContrato | null;
  cliente?: ClienteContrato | null;
  colocador?: UsuarioPropiedad | null;
  total_pagos_registrados?: number;
  total_pagos_pagados?: number;
}

export interface CrearContratoPayload {
  id_propiedad: string;
  id_cliente: string;
  modalidad_pago_contrato: ModalidadPagoContrato;
  precio_cierre_contrato: number;
  fecha_inicio_contrato: string;
  observaciones_contrato?: string;
}

export interface ActualizarContratoPayload {
  id_cliente?: string;
  modalidad_pago_contrato?: ModalidadPagoContrato;
  precio_cierre_contrato?: number;
  observaciones_contrato?: string;
}

export interface CuotaContrato {
  id_pago: string | null;
  numero_cuota_pago: number;
  monto_pago: number;
  fecha_programada_pago: string;
  fecha_realizada_pago: string | null;
  estado_pago: EstadoPagoContrato;
  observaciones_pago: string | null;
  puede_pagar: boolean;
  puede_anular: boolean;
}

export interface CronogramaPagosContrato {
  contrato: ContratoPago;
  cuotas: CuotaContrato[];
}

export interface RegistrarPagoPayload {
  observaciones_pago?: string;
}

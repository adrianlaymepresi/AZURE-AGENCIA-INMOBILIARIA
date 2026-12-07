import {
  DireccionRelacionPropiedad,
  PropietarioRelacionPropiedad,
  TipoOperacionPropiedad,
  UsuarioRelacionPropiedad,
} from '../../propiedades/interfaces/propiedad.interface';

export type ModalidadPagoContrato = 'contado' | 'cuotas';
export type EstadoContrato = 'vigente' | 'cerrado' | 'anulado';
export type EstadoPago = 'pendiente' | 'pagado' | 'vencido' | 'anulado';

export interface ClienteRelacionContrato {
  id_cliente: string;
  ci_cliente: string;
  nombres_completo_cliente: string;
  apellidos_completo_cliente: string;
  telefono_cliente: string | null;
  correo_electronico_cliente: string | null;
}

export interface PropiedadRelacionContrato {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad: string | null;
  titulo_propiedad: string;
  precio_publicado_propiedad: number;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  estado_propiedad: string;
  es_activo_propiedad: boolean;
  fecha_cierre_propiedad: string | null;
  direccion?: DireccionRelacionPropiedad | null;
  propietario?: PropietarioRelacionPropiedad | null;
  colocador?: UsuarioRelacionPropiedad | null;
}

export interface ContratoOperacionRegistro {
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
  propiedad?: PropiedadRelacionContrato | null;
  cliente?: ClienteRelacionContrato | null;
  colocador?: UsuarioRelacionPropiedad | null;
  total_pagos_registrados?: number;
  total_pagos_pagados?: number;
}

export interface ContratoOperacionRegistroCrudo extends Omit<
  ContratoOperacionRegistro,
  'propiedad' | 'cliente' | 'colocador'
> {
  propiedad?:
    | PropiedadRelacionContrato
    | Array<PropiedadRelacionContrato>
    | null;
  cliente?: ClienteRelacionContrato | Array<ClienteRelacionContrato> | null;
  colocador?: UsuarioRelacionPropiedad | Array<UsuarioRelacionPropiedad> | null;
}

export type CrearContratoOperacion = Omit<
  ContratoOperacionRegistro,
  | 'id_contrato_operacion'
  | 'created_at'
  | 'updated_at'
  | 'propiedad'
  | 'cliente'
  | 'colocador'
  | 'total_pagos_registrados'
  | 'total_pagos_pagados'
>;

export type ActualizarContratoOperacion = Partial<CrearContratoOperacion> & {
  updated_at: string;
};

export interface PagoRegistro {
  id_pago: string;
  id_contrato_operacion: string;
  numero_cuota_pago: number;
  monto_pago: number;
  fecha_programada_pago: string;
  fecha_realizada_pago: string | null;
  estado_pago: EstadoPago;
  observaciones_pago: string | null;
  created_at: string;
  updated_at: string;
}

export type CrearPago = Omit<
  PagoRegistro,
  'id_pago' | 'created_at' | 'updated_at'
>;

export type ActualizarPago = Partial<CrearPago> & {
  updated_at: string;
};

export interface ResumenPagoContrato {
  id_contrato_operacion: string;
  numero_cuota_pago: number;
  estado_pago: EstadoPago;
}

export interface UsuarioReporteCrudo {
  id_usuario: string;
  nombre_usuario: string;
  empleado?: {
    ci_empleado?: string | null;
    nombres_completo_empleado?: string | null;
    apellidos_completo_empleado?: string | null;
  } | null;
}

export interface ClienteReporteCrudo {
  ci_cliente?: string | null;
  nombres_completo_cliente?: string | null;
  apellidos_completo_cliente?: string | null;
}

export interface PropiedadReporteCrudo {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad?: string | null;
  titulo_propiedad: string;
  estado_propiedad: string;
  precio_publicado_propiedad?: number | string | null;
  porcentaje_captacion_propiedad?: number | string | null;
  porcentaje_colocacion_propiedad?: number | string | null;
  porcentaje_ganancia_empresa_propiedad?: number | string | null;
  captador?: UsuarioReporteCrudo | UsuarioReporteCrudo[] | null;
  colocador?: UsuarioReporteCrudo | UsuarioReporteCrudo[] | null;
}

export interface ContratoReporteCrudo {
  id_contrato_operacion: string;
  id_propiedad: string;
  tipo_operacion_contrato: string;
  modalidad_pago_contrato: string;
  numero_cuotas_contrato?: number | null;
  precio_cierre_contrato?: number | string | null;
  fecha_inicio_contrato?: string | null;
  fecha_fin_contrato?: string | null;
  fecha_cierre_contrato?: string | null;
  estado_contrato: string;
  propiedad?: PropiedadReporteCrudo | PropiedadReporteCrudo[] | null;
  cliente?: ClienteReporteCrudo | ClienteReporteCrudo[] | null;
}

export interface PagoReporteCrudo {
  id_pago: string;
  id_contrato_operacion: string;
  numero_cuota_pago: number;
  monto_pago: number | string;
  fecha_programada_pago?: string | null;
  fecha_realizada_pago?: string | null;
  estado_pago: string;
  contratooperacion?: ContratoReporteCrudo | ContratoReporteCrudo[] | null;
}

export interface ReporteVentaPropiedad {
  id_propiedad: string;
  id_contrato_operacion: string;
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad: string | null;
  titulo_propiedad: string;
  tipo_operacion_contrato: string;
  modalidad_pago_contrato: string;
  estado_contrato: string;
  estado_propiedad: string;
  cliente: string;
  captador: string;
  colocador: string;
  precio_cierre_contrato: number;
  total_pagado_propiedad: number;
  saldo_pendiente_estimado: number;
  porcentaje_avance_pago: number;
  ganancia_empresa_acumulada: number;
  comision_captacion_acumulada: number;
  comision_colocacion_acumulada: number;
  pagos_realizados: number;
  ultima_fecha_pago: string | null;
}

export interface PuntoReporteMensual {
  periodo: string;
  etiqueta: string;
  total_pagado_mes: number;
  ganancia_empresa_mes: number;
  comision_captacion_mes: number;
  comision_colocacion_mes: number;
  total_pagado_acumulado: number;
  ganancia_empresa_acumulada: number;
}

export interface ReporteVentas {
  resumen: {
    total_pagado: number;
    ganancia_empresa_total: number;
    comision_captacion_total: number;
    comision_colocacion_total: number;
    propiedades_en_pago: number;
    contratos_en_pago: number;
    pagos_pagados: number;
    saldo_pendiente_estimado: number;
  };
  propiedades: ReporteVentaPropiedad[];
  serie_mensual: PuntoReporteMensual[];
  generado_en: string;
}

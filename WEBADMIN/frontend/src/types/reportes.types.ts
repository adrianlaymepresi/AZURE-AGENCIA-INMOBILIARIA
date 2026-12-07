export interface ReporteVentasResumen {
  total_pagado: number;
  ganancia_empresa_total: number;
  comision_captacion_total: number;
  comision_colocacion_total: number;
  propiedades_en_pago: number;
  contratos_en_pago: number;
  pagos_pagados: number;
  saldo_pendiente_estimado: number;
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
  resumen: ReporteVentasResumen;
  propiedades: ReporteVentaPropiedad[];
  serie_mensual: PuntoReporteMensual[];
  generado_en: string;
}

import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import type { PagoReporteCrudo } from './interfaces/reporte-ventas.interface';

const COLUMNAS_REPORTE_VENTAS = `
  id_pago,
  id_contrato_operacion,
  numero_cuota_pago,
  monto_pago,
  fecha_programada_pago,
  fecha_realizada_pago,
  estado_pago,
  contratooperacion(
    id_contrato_operacion,
    id_propiedad,
    tipo_operacion_contrato,
    modalidad_pago_contrato,
    numero_cuotas_contrato,
    precio_cierre_contrato,
    fecha_inicio_contrato,
    fecha_fin_contrato,
    fecha_cierre_contrato,
    estado_contrato,
    propiedad(
      id_propiedad,
      codigo_publico_propiedad,
      codigo_catastral_propiedad,
      titulo_propiedad,
      estado_propiedad,
      precio_publicado_propiedad,
      porcentaje_captacion_propiedad,
      porcentaje_colocacion_propiedad,
      porcentaje_ganancia_empresa_propiedad,
      captador:usuario!propiedad_id_usuario_captador_fkey(
        id_usuario,
        nombre_usuario,
        empleado(
          ci_empleado,
          nombres_completo_empleado,
          apellidos_completo_empleado
        )
      ),
      colocador:usuario!propiedad_id_usuario_colocador_fkey(
        id_usuario,
        nombre_usuario,
        empleado(
          ci_empleado,
          nombres_completo_empleado,
          apellidos_completo_empleado
        )
      )
    ),
    cliente(
      ci_cliente,
      nombres_completo_cliente,
      apellidos_completo_cliente
    )
  )
`;

@Injectable()
export class ReportesRepository {
  constructor(private readonly supabaseService: SupabaseService) {}

  async listarPagosPagadosParaVentas() {
    const { data, error } = await this.supabaseService.cliente
      .from('pago')
      .select(COLUMNAS_REPORTE_VENTAS)
      .eq('estado_pago', 'pagado')
      .order('fecha_realizada_pago', { ascending: true });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []) as unknown as PagoReporteCrudo[];
  }
}

import { Injectable } from '@nestjs/common';
import type {
  ClienteReporteCrudo,
  ContratoReporteCrudo,
  PropiedadReporteCrudo,
  PuntoReporteMensual,
  ReporteVentaPropiedad,
  UsuarioReporteCrudo,
} from './interfaces/reporte-ventas.interface';
import { ReportesRepository } from './reportes.repository';

interface AcumuladoPropiedad {
  propiedad: ReporteVentaPropiedad;
  fechasPago: string[];
}

interface AcumuladoMensual {
  periodo: string;
  etiqueta: string;
  total_pagado_mes: number;
  ganancia_empresa_mes: number;
  comision_captacion_mes: number;
  comision_colocacion_mes: number;
}

@Injectable()
export class ReportesService {
  constructor(private readonly reportesRepository: ReportesRepository) {}

  async obtenerReporteVentas() {
    const pagos = await this.reportesRepository.listarPagosPagadosParaVentas();
    const propiedades = new Map<string, AcumuladoPropiedad>();
    const meses = new Map<string, AcumuladoMensual>();
    const contratos = new Set<string>();

    let totalPagado = 0;
    let gananciaEmpresaTotal = 0;
    let comisionCaptacionTotal = 0;
    let comisionColocacionTotal = 0;
    let pagosPagados = 0;

    pagos.forEach((pago) => {
      const contrato = this.tomarPrimero(pago.contratooperacion);
      const propiedad = this.tomarPrimero(contrato?.propiedad);

      if (!contrato || !propiedad || contrato.estado_contrato === 'anulado') {
        return;
      }

      const monto = this.aNumero(pago.monto_pago);
      const porcentajeCaptacion = this.aNumero(
        propiedad.porcentaje_captacion_propiedad,
      );
      const porcentajeColocacion = this.aNumero(
        propiedad.porcentaje_colocacion_propiedad,
      );
      const porcentajeEmpresa = this.aNumero(
        propiedad.porcentaje_ganancia_empresa_propiedad,
      );
      const comisionCaptacion = this.redondear(
        (monto * porcentajeCaptacion) / 100,
      );
      const comisionColocacion = this.redondear(
        (monto * porcentajeColocacion) / 100,
      );
      const gananciaEmpresa = this.redondear((monto * porcentajeEmpresa) / 100);
      const fechaPago = pago.fecha_realizada_pago ?? pago.fecha_programada_pago;
      const acumulado = this.obtenerAcumuladoPropiedad(
        propiedades,
        contrato,
        propiedad,
      );

      pagosPagados += 1;
      contratos.add(contrato.id_contrato_operacion);
      totalPagado += monto;
      gananciaEmpresaTotal += gananciaEmpresa;
      comisionCaptacionTotal += comisionCaptacion;
      comisionColocacionTotal += comisionColocacion;

      acumulado.propiedad.total_pagado_propiedad += monto;
      acumulado.propiedad.ganancia_empresa_acumulada += gananciaEmpresa;
      acumulado.propiedad.comision_captacion_acumulada += comisionCaptacion;
      acumulado.propiedad.comision_colocacion_acumulada += comisionColocacion;
      acumulado.propiedad.pagos_realizados += 1;

      if (fechaPago) {
        acumulado.fechasPago.push(fechaPago);
        this.acumularMes(meses, fechaPago, {
          monto,
          gananciaEmpresa,
          comisionCaptacion,
          comisionColocacion,
        });
      }
    });

    const propiedadesReporte = Array.from(propiedades.values())
      .map(({ propiedad, fechasPago }) => {
        const totalPropiedad = this.redondear(propiedad.total_pagado_propiedad);
        const saldo = Math.max(
          propiedad.precio_cierre_contrato - totalPropiedad,
          0,
        );
        const fechasOrdenadas = [...fechasPago].sort();

        return {
          ...propiedad,
          total_pagado_propiedad: totalPropiedad,
          saldo_pendiente_estimado: this.redondear(saldo),
          porcentaje_avance_pago:
            propiedad.precio_cierre_contrato > 0
              ? this.redondear(
                  Math.min(
                    (totalPropiedad / propiedad.precio_cierre_contrato) * 100,
                    100,
                  ),
                )
              : 0,
          ganancia_empresa_acumulada: this.redondear(
            propiedad.ganancia_empresa_acumulada,
          ),
          comision_captacion_acumulada: this.redondear(
            propiedad.comision_captacion_acumulada,
          ),
          comision_colocacion_acumulada: this.redondear(
            propiedad.comision_colocacion_acumulada,
          ),
          ultima_fecha_pago: fechasOrdenadas[fechasOrdenadas.length - 1] ?? null,
        };
      })
      .sort((a, b) => b.total_pagado_propiedad - a.total_pagado_propiedad);

    return {
      resumen: {
        total_pagado: this.redondear(totalPagado),
        ganancia_empresa_total: this.redondear(gananciaEmpresaTotal),
        comision_captacion_total: this.redondear(comisionCaptacionTotal),
        comision_colocacion_total: this.redondear(comisionColocacionTotal),
        propiedades_en_pago: propiedadesReporte.length,
        contratos_en_pago: contratos.size,
        pagos_pagados: pagosPagados,
        saldo_pendiente_estimado: this.redondear(
          propiedadesReporte.reduce(
            (total, propiedad) => total + propiedad.saldo_pendiente_estimado,
            0,
          ),
        ),
      },
      propiedades: propiedadesReporte,
      serie_mensual: this.construirSerieMensual(meses),
      generado_en: new Date().toISOString(),
    };
  }

  private obtenerAcumuladoPropiedad(
    propiedades: Map<string, AcumuladoPropiedad>,
    contrato: ContratoReporteCrudo,
    propiedad: PropiedadReporteCrudo,
  ) {
    const existente = propiedades.get(propiedad.id_propiedad);

    if (existente) {
      return existente;
    }

    const acumulado: AcumuladoPropiedad = {
      propiedad: {
        id_propiedad: propiedad.id_propiedad,
        id_contrato_operacion: contrato.id_contrato_operacion,
        codigo_publico_propiedad: propiedad.codigo_publico_propiedad,
        codigo_catastral_propiedad:
          propiedad.codigo_catastral_propiedad ?? null,
        titulo_propiedad: propiedad.titulo_propiedad,
        tipo_operacion_contrato: contrato.tipo_operacion_contrato,
        modalidad_pago_contrato: contrato.modalidad_pago_contrato,
        estado_contrato: contrato.estado_contrato,
        estado_propiedad: propiedad.estado_propiedad,
        cliente: this.formatearCliente(this.tomarPrimero(contrato.cliente)),
        captador: this.formatearUsuario(this.tomarPrimero(propiedad.captador)),
        colocador: this.formatearUsuario(this.tomarPrimero(propiedad.colocador)),
        precio_cierre_contrato: this.aNumero(contrato.precio_cierre_contrato),
        total_pagado_propiedad: 0,
        saldo_pendiente_estimado: 0,
        porcentaje_avance_pago: 0,
        ganancia_empresa_acumulada: 0,
        comision_captacion_acumulada: 0,
        comision_colocacion_acumulada: 0,
        pagos_realizados: 0,
        ultima_fecha_pago: null,
      },
      fechasPago: [],
    };

    propiedades.set(propiedad.id_propiedad, acumulado);
    return acumulado;
  }

  private acumularMes(
    meses: Map<string, AcumuladoMensual>,
    fecha: string,
    valores: {
      monto: number;
      gananciaEmpresa: number;
      comisionCaptacion: number;
      comisionColocacion: number;
    },
  ) {
    const periodo = fecha.slice(0, 7);
    const existente =
      meses.get(periodo) ??
      ({
        periodo,
        etiqueta: this.formatearPeriodo(periodo),
        total_pagado_mes: 0,
        ganancia_empresa_mes: 0,
        comision_captacion_mes: 0,
        comision_colocacion_mes: 0,
      } satisfies AcumuladoMensual);

    existente.total_pagado_mes += valores.monto;
    existente.ganancia_empresa_mes += valores.gananciaEmpresa;
    existente.comision_captacion_mes += valores.comisionCaptacion;
    existente.comision_colocacion_mes += valores.comisionColocacion;
    meses.set(periodo, existente);
  }

  private construirSerieMensual(meses: Map<string, AcumuladoMensual>) {
    let totalAcumulado = 0;
    let gananciaAcumulada = 0;

    return Array.from(meses.values())
      .sort((a, b) => a.periodo.localeCompare(b.periodo))
      .map<PuntoReporteMensual>((mes) => {
        totalAcumulado += mes.total_pagado_mes;
        gananciaAcumulada += mes.ganancia_empresa_mes;

        return {
          periodo: mes.periodo,
          etiqueta: mes.etiqueta,
          total_pagado_mes: this.redondear(mes.total_pagado_mes),
          ganancia_empresa_mes: this.redondear(mes.ganancia_empresa_mes),
          comision_captacion_mes: this.redondear(mes.comision_captacion_mes),
          comision_colocacion_mes: this.redondear(mes.comision_colocacion_mes),
          total_pagado_acumulado: this.redondear(totalAcumulado),
          ganancia_empresa_acumulada: this.redondear(gananciaAcumulada),
        };
      });
  }

  private tomarPrimero<T>(valor?: T | T[] | null) {
    if (Array.isArray(valor)) {
      return valor[0] ?? null;
    }

    return valor ?? null;
  }

  private formatearUsuario(usuario?: UsuarioReporteCrudo | null) {
    if (!usuario) {
      return 'Sin asesor asignado';
    }

    const empleado = usuario.empleado;
    const nombre = [
      empleado?.nombres_completo_empleado,
      empleado?.apellidos_completo_empleado,
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    return nombre || usuario.nombre_usuario;
  }

  private formatearCliente(cliente?: ClienteReporteCrudo | null) {
    if (!cliente) {
      return 'Cliente no registrado';
    }

    return [
      cliente.ci_cliente,
      cliente.nombres_completo_cliente,
      cliente.apellidos_completo_cliente,
    ]
      .filter(Boolean)
      .join(' - ')
      .trim();
  }

  private formatearPeriodo(periodo: string) {
    const [anio, mes] = periodo.split('-');
    return `${mes}/${anio}`;
  }

  private aNumero(valor?: number | string | null) {
    const numero = Number(valor ?? 0);
    return Number.isFinite(numero) ? numero : 0;
  }

  private redondear(valor: number) {
    return Math.round(valor * 100) / 100;
  }
}

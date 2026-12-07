import { ClienteContrato, ContratoPago, CuotaContrato } from '@/src/types/pagos.types';
import { formatearFechaSimpleZonaHoraria } from '@/src/lib/utils/fechas';
import {
  calcularMontoBs,
  formatearMontoDual,
} from '@/src/lib/utils/monedas';
import {
  construirResumenPropietario,
  construirResumenUsuario,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { TipoOperacionPropiedad } from '@/src/types/propiedades.types';

export function formatearModalidadPagoContrato(
  valor: ContratoPago['modalidad_pago_contrato'],
) {
  return valor === 'contado' ? 'Contado' : 'Cuotas';
}

export function formatearEstadoContrato(valor: ContratoPago['estado_contrato']) {
  const etiquetas = {
    vigente: 'Vigente',
    cerrado: 'Cerrado',
    anulado: 'Anulado',
  } as const;

  return etiquetas[valor];
}

export function formatearEstadoPagoContrato(valor: CuotaContrato['estado_pago']) {
  const etiquetas = {
    pendiente: 'Pendiente',
    pagado: 'Pagado',
    vencido: 'Vencido',
    anulado: 'Anulado',
  } as const;

  return etiquetas[valor];
}

export function obtenerModalidadesSegunOperacion(
  tipoOperacion: TipoOperacionPropiedad,
) {
  if (tipoOperacion === 'anticretico') {
    return ['contado'] as const;
  }

  if (tipoOperacion === 'alquiler') {
    return ['cuotas'] as const;
  }

  return ['contado', 'cuotas'] as const;
}

export function obtenerNumeroCuotasContrato(
  modalidad: ContratoPago['modalidad_pago_contrato'],
) {
  return modalidad === 'contado' ? 1 : 12;
}

export function obtenerFechaMinimaContrato(fechaHoy: string) {
  const fechaBase = construirFechaSimple(fechaHoy);
  fechaBase.setUTCDate(fechaBase.getUTCDate() - 5);
  return formatearFechaIsoSimple(fechaBase);
}

export function calcularFechaFinContrato(
  fechaInicio: string,
  modalidad: ContratoPago['modalidad_pago_contrato'],
) {
  if (!fechaInicio) {
    return '';
  }

  const meses = modalidad === 'contado' ? 1 : 12;
  return formatearFechaIsoSimple(
    agregarMesesAFecha(construirFechaSimple(fechaInicio), meses),
  );
}

export function describirReglaModalidad(tipoOperacion: TipoOperacionPropiedad) {
  if (tipoOperacion === 'anticretico') {
    return 'En anticretico el contrato solo puede registrarse al contado.';
  }

  if (tipoOperacion === 'alquiler') {
    return 'En alquiler el sistema trabaja en cuotas de 12 meses.';
  }

  return 'En venta puedes trabajar al contado o en cuotas de 12 meses.';
}

export function calcularMontoCuotaContrato(contrato: ContratoPago, numeroCuota: number) {
  if (contrato.numero_cuotas_contrato === 1) {
    return Number(contrato.precio_cierre_contrato.toFixed(2));
  }

  const totalCentavos = Math.round(contrato.precio_cierre_contrato * 100);
  const cuotaBase = Math.floor(totalCentavos / contrato.numero_cuotas_contrato);
  const residuo =
    totalCentavos - cuotaBase * contrato.numero_cuotas_contrato;
  const cuotaCentavos =
    numeroCuota === contrato.numero_cuotas_contrato
      ? cuotaBase + residuo
      : cuotaBase;

  return Number((cuotaCentavos / 100).toFixed(2));
}

export function calcularMontoCuotaDesdeTotal(
  precioCierreContrato: number,
  numeroCuotas: number,
  numeroCuota: number,
) {
  if (numeroCuotas === 1) {
    return Number(precioCierreContrato.toFixed(2));
  }

  const totalCentavos = Math.round(precioCierreContrato * 100);
  const cuotaBase = Math.floor(totalCentavos / numeroCuotas);
  const residuo = totalCentavos - cuotaBase * numeroCuotas;
  const cuotaCentavos =
    numeroCuota === numeroCuotas ? cuotaBase + residuo : cuotaBase;

  return Number((cuotaCentavos / 100).toFixed(2));
}

export function construirResumenClienteContrato(cliente?: ClienteContrato | null) {
  if (!cliente) {
    return 'Sin cliente asignado';
  }

  return `${cliente.ci_cliente} - ${cliente.nombres_completo_cliente} ${cliente.apellidos_completo_cliente}`;
}

export function construirResumenPropiedadContrato(contrato: ContratoPago) {
  const propiedad = contrato.propiedad;

  if (!propiedad) {
    return 'Sin propiedad vinculada';
  }

  return [
    propiedad.codigo_publico_propiedad,
    propiedad.codigo_catastral_propiedad ?? 'Sin catastral',
    propiedad.titulo_propiedad,
  ].join(' / ');
}

export function construirNombreArchivoContrato(contrato: ContratoPago) {
  const base = contrato.propiedad?.codigo_publico_propiedad ?? 'contrato';

  return `contrato-${base}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function construirSeccionesDetalleContrato(
  contrato: ContratoPago,
  tipoCambioUsdBob: number,
) {
  const montoMensual =
    contrato.modalidad_pago_contrato === 'cuotas'
      ? calcularMontoCuotaContrato(contrato, 1)
      : null;

  return [
    {
      titulo: 'Propiedad vinculada',
      items: [
        {
          etiqueta: 'Codigo publico',
          valor: contrato.propiedad?.codigo_publico_propiedad ?? 'Sin dato',
        },
        {
          etiqueta: 'Codigo catastral',
          valor: contrato.propiedad?.codigo_catastral_propiedad ?? 'Sin dato',
        },
        {
          etiqueta: 'Titulo',
          valor: contrato.propiedad?.titulo_propiedad ?? 'Sin dato',
        },
        {
          etiqueta: 'Propietario',
          valor: construirResumenPropietario(contrato.propiedad?.propietario),
        },
        {
          etiqueta: 'Operacion',
          valor: formatearTipoOperacionPropiedad(
            contrato.tipo_operacion_contrato,
          ),
        },
      ],
    },
    {
      titulo: 'Contrato',
      items: [
        {
          etiqueta: 'Cliente',
          valor: construirResumenClienteContrato(contrato.cliente),
        },
        {
          etiqueta: 'Usuario colocador',
          valor: construirResumenUsuario(contrato.colocador),
        },
        {
          etiqueta: 'Modalidad de pago',
          valor: formatearModalidadPagoContrato(
            contrato.modalidad_pago_contrato,
          ),
        },
        {
          etiqueta: 'Numero de cuotas',
          valor: String(contrato.numero_cuotas_contrato),
        },
        {
          etiqueta: 'Precio de cierre',
          valor: formatearMontoDual(
            contrato.precio_cierre_contrato,
            tipoCambioUsdBob,
          ),
        },
        {
          etiqueta: 'Monto por cuota',
          valor:
            montoMensual !== null
              ? formatearMontoDual(montoMensual, tipoCambioUsdBob)
              : 'Pago unico',
        },
        {
          etiqueta: 'Fecha inicio',
          valor: formatearFechaSimpleZonaHoraria(contrato.fecha_inicio_contrato),
        },
        {
          etiqueta: 'Fecha fin',
          valor: formatearFechaSimpleZonaHoraria(contrato.fecha_fin_contrato),
        },
        {
          etiqueta: 'Fecha cierre',
          valor: formatearFechaSimpleZonaHoraria(contrato.fecha_cierre_contrato),
        },
        {
          etiqueta: 'Estado contrato',
          valor: formatearEstadoContrato(contrato.estado_contrato),
        },
        {
          etiqueta: 'Observaciones',
          valor: contrato.observaciones_contrato ?? 'Sin observaciones',
        },
      ],
    },
    {
      titulo: 'Seguimiento de pagos',
      items: [
        {
          etiqueta: 'Pagos registrados',
          valor: String(contrato.total_pagos_registrados ?? 0),
        },
        {
          etiqueta: 'Pagos pagados',
          valor: String(contrato.total_pagos_pagados ?? 0),
        },
      ],
    },
  ];
}

export function construirNombreArchivoCronograma(contrato: ContratoPago) {
  const base = contrato.propiedad?.codigo_publico_propiedad ?? 'cronograma';

  return `pagos-${base}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatearCuotaResumen(
  cuota: CuotaContrato,
  tipoCambioUsdBob: number,
) {
  const montoBs = calcularMontoBs(cuota.monto_pago, tipoCambioUsdBob);

  return [
    `Cuota ${cuota.numero_cuota_pago}`,
    formatearEstadoPagoContrato(cuota.estado_pago),
    `USD ${cuota.monto_pago.toFixed(2)}`,
    montoBs !== null ? `Bs ${montoBs.toFixed(2)}` : null,
  ]
    .filter(Boolean)
    .join(' / ');
}

function construirFechaSimple(valor: string) {
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

function formatearFechaIsoSimple(fecha: Date) {
  const anio = fecha.getUTCFullYear();
  const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getUTCDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function agregarMesesAFecha(fechaBase: Date, cantidadMeses: number) {
  const anioBase = fechaBase.getUTCFullYear();
  const mesBase = fechaBase.getUTCMonth();
  const diaBase = fechaBase.getUTCDate();
  const primerDiaObjetivo = new Date(
    Date.UTC(anioBase, mesBase + cantidadMeses, 1),
  );
  const ultimoDiaMesObjetivo = new Date(
    Date.UTC(
      primerDiaObjetivo.getUTCFullYear(),
      primerDiaObjetivo.getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate();
  const diaFinal = Math.min(diaBase, ultimoDiaMesObjetivo);

  return new Date(
    Date.UTC(
      primerDiaObjetivo.getUTCFullYear(),
      primerDiaObjetivo.getUTCMonth(),
      diaFinal,
    ),
  );
}

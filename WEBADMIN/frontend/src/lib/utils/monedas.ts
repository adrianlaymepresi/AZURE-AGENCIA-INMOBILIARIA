export const TIPO_CAMBIO_USD_BOB_DEFECTO = 7;

function formatearMonto(
  valor: number,
  moneda: 'USD' | 'BOB',
  locale = moneda === 'USD' ? 'en-US' : 'es-BO',
) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: moneda,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

export function formatearMontoUsd(valor?: number | null) {
  if (valor === null || valor === undefined) {
    return 'Sin dato';
  }

  return formatearMonto(valor, 'USD');
}

export function calcularMontoBs(
  valorUsd?: number | null,
  tipoCambioUsdBob = TIPO_CAMBIO_USD_BOB_DEFECTO,
) {
  if (valorUsd === null || valorUsd === undefined) {
    return null;
  }

  return Number((valorUsd * tipoCambioUsdBob).toFixed(2));
}

export function formatearMontoBsConvertido(
  valorUsd?: number | null,
  tipoCambioUsdBob = TIPO_CAMBIO_USD_BOB_DEFECTO,
) {
  const valorBs = calcularMontoBs(valorUsd, tipoCambioUsdBob);

  if (valorBs === null) {
    return 'Sin dato';
  }

  return formatearMonto(valorBs, 'BOB');
}

export function formatearMontoDual(
  valorUsd?: number | null,
  tipoCambioUsdBob = TIPO_CAMBIO_USD_BOB_DEFECTO,
) {
  if (valorUsd === null || valorUsd === undefined) {
    return 'Sin dato';
  }

  return `${formatearMontoUsd(valorUsd)} / ${formatearMontoBsConvertido(
    valorUsd,
    tipoCambioUsdBob,
  )}`;
}

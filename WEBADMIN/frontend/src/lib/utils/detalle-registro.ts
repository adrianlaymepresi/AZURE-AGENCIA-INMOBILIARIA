import {
  formatearFechaHoraZonaHoraria,
  formatearFechaSimpleZonaHoraria,
} from '@/src/lib/utils/fechas';

export function formatearFechaDetalle(valor?: string | null) {
  return formatearFechaHoraZonaHoraria(valor);
}

export function formatearFechaSimpleDetalle(valor?: string | null) {
  return formatearFechaSimpleZonaHoraria(valor);
}

export function formatearMontoBs(valor?: number | null) {
  if (valor === null || valor === undefined) {
    return 'Sin dato';
  }

  return new Intl.NumberFormat('es-BO', {
    style: 'currency',
    currency: 'BOB',
    minimumFractionDigits: 2,
  }).format(valor);
}

export function formatearEstadoRegistro(activo: boolean) {
  return activo ? 'Activo' : 'Archivado';
}

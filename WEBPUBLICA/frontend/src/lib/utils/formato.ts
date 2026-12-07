import {
  PropiedadPublicaDetalle,
  PropiedadPublicaResumen,
  TipoCambioPublico,
  TipoOperacionPublica,
} from '@/types/publico.types';

const formateadorNumero = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function obtenerIniciales(nombreCompleto: string) {
  return nombreCompleto
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((fragmento) => fragmento[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatearMontoUsd(monto: number) {
  return `${formateadorNumero.format(monto)} USD`;
}

export function formatearMontoBob(montoUsd: number, tipoCambio: TipoCambioPublico) {
  return `${formateadorNumero.format(montoUsd * tipoCambio.valor)} Bs`;
}

export function formatearSuperficie(superficie: number | null) {
  if (superficie === null) {
    return 'Superficie por confirmar';
  }

  return `${formateadorNumero.format(superficie)} m2`;
}

export function formatearTipoOperacion(tipo: TipoOperacionPublica) {
  const etiquetas: Record<TipoOperacionPublica, string> = {
    venta: 'Venta',
    alquiler: 'Alquiler',
    anticretico: 'Anticrético',
  };

  return etiquetas[tipo];
}

export function construirUbicacionPropiedad(
  propiedad: PropiedadPublicaResumen | PropiedadPublicaDetalle,
) {
  if ('direccion' in propiedad && propiedad.direccion) {
    return [
      propiedad.direccion.calle_direccion,
      propiedad.direccion.zona_direccion,
      propiedad.direccion.ciudad_direccion,
      propiedad.direccion.departamento_direccion,
    ]
      .filter(Boolean)
      .join(', ');
  }

  return [
    propiedad.zona_direccion,
    propiedad.ciudad_direccion,
  ]
    .filter(Boolean)
    .join(', ');
}

export function construirRutaAsesor(nombreUsuario: string) {
  return `/asesores/${encodeURIComponent(nombreUsuario.toLowerCase())}`;
}

export function construirRutaPropiedad(codigoPublico: string) {
  return `/propiedades/${encodeURIComponent(codigoPublico.toLowerCase())}`;
}

export function construirAmenidades(detalle: PropiedadPublicaDetalle['detallepropiedad']) {
  if (!detalle) {
    return [];
  }

  const amenidades = [
    detalle.tiene_piscina ? 'Piscina' : null,
    detalle.tiene_garaje ? 'Garaje' : null,
    detalle.tiene_jardin ? 'Jardín' : null,
    detalle.tiene_terraza ? 'Terraza' : null,
    detalle.tiene_balcon ? 'Balcón' : null,
    detalle.tiene_cocina_equipada ? 'Cocina equipada' : null,
    detalle.tiene_lavanderia ? 'Lavandería' : null,
    detalle.tiene_parrillero ? 'Parrillero' : null,
    detalle.tiene_amoblado ? 'Amoblado' : null,
    detalle.acepta_mascotas ? 'Acepta mascotas' : null,
    detalle.tiene_ascensor ? 'Ascensor' : null,
    detalle.tiene_internet ? 'Internet' : null,
  ];

  return amenidades.filter((amenidad): amenidad is string => Boolean(amenidad));
}

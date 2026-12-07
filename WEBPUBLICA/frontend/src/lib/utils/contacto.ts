export function limpiarTelefonoInternacional(telefono: string) {
  return telefono.replace(/[^\d]/g, '');
}

export function construirEnlaceWhatsappGenerico(
  telefono: string,
  nombreDestino: string,
) {
  const numero = limpiarTelefonoInternacional(telefono);
  const mensaje = encodeURIComponent(
    `Hola ${nombreDestino}, vi tu perfil en LEGACY PRIME y quiero recibir mas informacion.`,
  );

  return `https://wa.me/${numero}?text=${mensaje}`;
}

export function construirEnlaceWhatsappPropiedad(
  telefono: string,
  nombreDestino: string,
  tituloPropiedad: string,
  codigoPublico: string,
) {
  const numero = limpiarTelefonoInternacional(telefono);
  const mensaje = encodeURIComponent(
    `Hola ${nombreDestino}, me interesa la propiedad "${tituloPropiedad}" con codigo ${codigoPublico}. Quiero agendar una cita.`,
  );

  return `https://wa.me/${numero}?text=${mensaje}`;
}

export function construirEnlaceRutaGoogleMaps(
  direccion: string,
  latitud?: number | null,
  longitud?: number | null,
) {
  const destino =
    latitud !== null &&
    latitud !== undefined &&
    longitud !== null &&
    longitud !== undefined
      ? `${latitud},${longitud}`
      : direccion;

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}&travelmode=driving`;
}

export function construirEnlaceUbicacionOpenStreetMap(
  direccion: string,
  latitud?: number | null,
  longitud?: number | null,
) {
  if (
    latitud !== null &&
    latitud !== undefined &&
    longitud !== null &&
    longitud !== undefined
  ) {
    return `https://www.openstreetmap.org/?mlat=${latitud}&mlon=${longitud}#map=17/${latitud}/${longitud}`;
  }

  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(direccion)}`;
}

export function normalizarNumeroWhatsapp(telefono?: string | null) {
  return (telefono ?? '').replace(/\D/g, '');
}

export function esNumeroWhatsappValido(numero: string) {
  return /^[1-9][0-9]{5,18}$/.test(numero);
}

export function construirEnlaceWhatsapp(
  telefono: string | null | undefined,
  mensaje: string,
) {
  const numero = normalizarNumeroWhatsapp(telefono);

  if (!esNumeroWhatsappValido(numero)) {
    return null;
  }

  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function abrirChatWhatsapp(
  telefono: string | null | undefined,
  mensaje: string,
) {
  const enlace = construirEnlaceWhatsapp(telefono, mensaje);

  if (!enlace || typeof window === 'undefined') {
    return false;
  }

  const ventana = window.open(enlace, '_blank', 'noopener,noreferrer');
  return Boolean(ventana);
}

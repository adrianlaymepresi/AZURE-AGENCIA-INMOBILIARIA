export function normalizarTextoEspacios(valor: string) {
  return valor.trim().replace(/\s+/g, ' ');
}

export function transformarTextoEspacios(valor: unknown): unknown {
  return typeof valor === 'string' ? normalizarTextoEspacios(valor) : valor;
}

export function normalizarNombrePersona(valor: string) {
  return normalizarTextoEspacios(valor).toUpperCase();
}

export function normalizarCorreoElectronico(valor: string) {
  return valor.trim().toLowerCase();
}

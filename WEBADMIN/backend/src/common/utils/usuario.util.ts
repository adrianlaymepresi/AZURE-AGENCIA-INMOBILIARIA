function normalizarFragmento(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function construirNombreUsuario(
  nombres: string,
  apellidos: string,
  ci: string,
) {
  const primerNombre = normalizarFragmento(nombres)[0] ?? '';
  const primerApellido = normalizarFragmento(apellidos)[0] ?? '';

  return `${primerNombre}${primerApellido}${ci}`.toUpperCase();
}

export function esSexoFemenino(sexoEmpleado?: string | number | boolean | null) {
  return sexoEmpleado === true || sexoEmpleado === 1 || sexoEmpleado === '1';
}

export function construirRolVisiblePorSexo(
  nombreRol: string,
  sexoEmpleado?: string | number | boolean | null,
) {
  const rol = nombreRol.trim().toUpperCase();
  const esFemenino = esSexoFemenino(sexoEmpleado);

  if (rol === 'ADMINISTRADOR') {
    return esFemenino ? 'ADMINISTRADORA' : 'ADMINISTRADOR';
  }

  if (rol === 'SECRETARIA') {
    return esFemenino ? 'SECRETARIA' : 'SECRETARIO';
  }

  if (rol === 'ASESOR') {
    return esFemenino ? 'ASESORA' : 'ASESOR';
  }

  return rol;
}

export function construirContraseniaInicial(
  ci: string,
  nombreRol: string,
  sexoEmpleado?: string | number | boolean | null,
) {
  return `${ci}${construirRolVisiblePorSexo(nombreRol, sexoEmpleado)}`;
}

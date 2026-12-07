import {
  CODIGO_TELEFONO_DEFECTO,
  CODIGOS_TELEFONO_POR_PAIS,
} from '@/src/lib/constants/telefonos';

export const PATRON_CORREO_ELECTRONICO =
  '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$';

export const PATRON_NOMBRE_PERSONA =
  '^[A-Z\\u00C1\\u00C9\\u00CD\\u00D3\\u00DA\\u00DC\\u00D1 ]{3,120}$';

export const PATRON_CIUDAD_DIRECCION =
  "^[A-Za-z\\u00C1-\\u00DA\\u00DC\\u00D1\\u00E1-\\u00FA\\u00FC\\u00F1.' -]{2,80}$";

export const PATRON_ZONA_DIRECCION =
  '^[A-Za-z\\u00C1-\\u00DA\\u00DC\\u00D1\\u00E1-\\u00FA\\u00FC\\u00F10-9.,#/\\- ]{2,80}$';

export const PATRON_CALLE_DIRECCION =
  '^[A-Za-z\\u00C1-\\u00DA\\u00DC\\u00D1\\u00E1-\\u00FA\\u00FC\\u00F10-9.,#/\\- ]{3,150}$';

export function normalizarCi(valor: string, maximo = 10) {
  return valor.replace(/[^0-9]/g, '').slice(0, maximo);
}

export function normalizarTelefono(valor: string, maximo = 20) {
  const limpio = valor.replace(/[^0-9+]/g, '');
  const tieneMas = limpio.startsWith('+');
  const sinMas = limpio.replace(/\+/g, '');

  return `${tieneMas ? '+' : ''}${sinMas}`.slice(0, maximo);
}

export function normalizarNumeroTelefonoLocal(valor: string, maximo = 15) {
  return valor.replace(/[^0-9]/g, '').slice(0, maximo);
}

export function construirTelefonoInternacional(
  codigoPais: string,
  numeroLocal: string,
) {
  const numeroNormalizado = normalizarNumeroTelefonoLocal(numeroLocal);

  if (!numeroNormalizado) {
    return '';
  }

  return `${codigoPais}${numeroNormalizado}`.slice(0, 20);
}

export function descomponerTelefonoInternacional(telefono?: string | null) {
  if (!telefono) {
    return {
      codigoPais: CODIGO_TELEFONO_DEFECTO,
      numeroLocal: '',
    };
  }

  const telefonoLimpio = normalizarTelefono(telefono);
  const codigoOrdenado = [...CODIGOS_TELEFONO_POR_PAIS]
    .map((item) => item.codigo)
    .sort((codigoA, codigoB) => codigoB.length - codigoA.length);
  const codigoPais =
    codigoOrdenado.find((codigo) => telefonoLimpio.startsWith(codigo)) ??
    CODIGO_TELEFONO_DEFECTO;

  return {
    codigoPais,
    numeroLocal: telefonoLimpio.slice(codigoPais.length),
  };
}

export function normalizarEntero(valor: string, maximo = 10) {
  return valor.replace(/[^0-9]/g, '').slice(0, maximo);
}

export function normalizarDecimalNoNegativo(valor: string, maximo = 13) {
  const conPunto = valor.replace(',', '.').replace(/[^0-9.]/g, '');
  const partes = conPunto.split('.');
  const entero = partes[0].slice(0, maximo);
  const decimal = partes.slice(1).join('').slice(0, 2);

  return partes.length > 1 ? `${entero}.${decimal}` : entero;
}

export function limpiarTexto(valor: string, maximo: number) {
  return valor.slice(0, maximo);
}

export function normalizarCorreo(valor: string, maximo = 120) {
  return valor.trim().toLowerCase().slice(0, maximo);
}

export function normalizarNombrePersona(valor: string, maximo = 120) {
  return valor
    .toLocaleUpperCase('es-BO')
    .replace(/[^A-Z\u00C1\u00C9\u00CD\u00D3\u00DA\u00DC\u00D1\s]/g, '')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, maximo);
}

export function esCorreoElectronicoValido(valor: string) {
  return new RegExp(PATRON_CORREO_ELECTRONICO).test(valor.trim());
}

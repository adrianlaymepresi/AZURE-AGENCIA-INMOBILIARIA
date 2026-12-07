export interface CriterioFortalezaContrasenia {
  id:
    | 'longitud'
    | 'mayuscula'
    | 'minuscula'
    | 'numero'
    | 'especial';
  etiqueta: string;
  cumplido: boolean;
}

export interface FortalezaContrasenia {
  nivel: 'sin-evaluar' | 'debil' | 'media' | 'fuerte' | 'muy-segura';
  etiqueta: string;
  segmentosActivos: number;
  criterios: CriterioFortalezaContrasenia[];
}

const REGEX_MAYUSCULA = /[A-Z]/;
const REGEX_MINUSCULA = /[a-z]/;
const REGEX_NUMERO = /\d/;
const REGEX_CARACTER_ESPECIAL = /[^A-Za-z\d]/;

export function evaluarFortalezaContrasenia(
  contrasenia: string,
): FortalezaContrasenia {
  const valor = contrasenia ?? '';
  const criterios: CriterioFortalezaContrasenia[] = [
    {
      id: 'longitud',
      etiqueta: 'Minimo 8 caracteres',
      cumplido: valor.length >= 8,
    },
    {
      id: 'mayuscula',
      etiqueta: 'Al menos una letra mayuscula',
      cumplido: REGEX_MAYUSCULA.test(valor),
    },
    {
      id: 'minuscula',
      etiqueta: 'Al menos una letra minuscula',
      cumplido: REGEX_MINUSCULA.test(valor),
    },
    {
      id: 'numero',
      etiqueta: 'Al menos un numero',
      cumplido: REGEX_NUMERO.test(valor),
    },
    {
      id: 'especial',
      etiqueta: 'Al menos un caracter especial',
      cumplido: REGEX_CARACTER_ESPECIAL.test(valor),
    },
  ];

  if (!valor) {
    return {
      nivel: 'sin-evaluar',
      etiqueta: 'Sin evaluar',
      segmentosActivos: 0,
      criterios,
    };
  }

  const puntaje = criterios.filter((criterio) => criterio.cumplido).length;

  if (puntaje <= 2) {
    return {
      nivel: 'debil',
      etiqueta: 'Debil',
      segmentosActivos: 1,
      criterios,
    };
  }

  if (puntaje === 3) {
    return {
      nivel: 'media',
      etiqueta: 'Media',
      segmentosActivos: 2,
      criterios,
    };
  }

  if (puntaje === 4) {
    return {
      nivel: 'fuerte',
      etiqueta: 'Fuerte',
      segmentosActivos: 3,
      criterios,
    };
  }

  return {
    nivel: 'muy-segura',
    etiqueta: 'Muy segura',
    segmentosActivos: 4,
    criterios,
  };
}

const nombreAplicacion = process.env.NEXT_PUBLIC_APP_NOMBRE ?? 'LEGACY PRIME';

export const EMPRESA = {
  nombre: nombreAplicacion,
  etiqueta: 'AGENCIA INMOBILIARIA',
  navegacion: [
    { etiqueta: 'Inicio', href: '/' },
    { etiqueta: 'Propiedades', href: '/propiedades' },
    { etiqueta: 'Mapa', href: '/propiedades/mapa' },
  ],
} as const;

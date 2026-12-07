import {
  EstadoConstruccionPropiedad,
  TipoOperacionPropiedad,
} from '@/src/types/propiedades.types';

export const TIPOS_OPERACION_PROPIEDAD: Array<{
  valor: TipoOperacionPropiedad;
  etiqueta: string;
}> = [
  { valor: 'venta', etiqueta: 'Venta' },
  { valor: 'alquiler', etiqueta: 'Alquiler' },
  { valor: 'anticretico', etiqueta: 'Anticretico' },
];

export const ESTADOS_CONSTRUCCION_PROPIEDAD: Array<{
  valor: EstadoConstruccionPropiedad;
  etiqueta: string;
}> = [
  { valor: 'nuevo', etiqueta: 'Nuevo' },
  { valor: 'bueno', etiqueta: 'Bueno' },
  { valor: 'regular', etiqueta: 'Regular' },
  { valor: 'a_refaccionar', etiqueta: 'A refaccionar' },
  { valor: 'en_construccion', etiqueta: 'En construccion' },
];

export const CARACTERISTICAS_BOOLEANAS_PROPIEDAD = [
  { campo: 'tiene_jardin', etiqueta: 'Tiene jardin' },
  { campo: 'tiene_piscina', etiqueta: 'Tiene piscina' },
  { campo: 'tiene_garaje', etiqueta: 'Tiene garaje' },
  { campo: 'tiene_garaje_techado', etiqueta: 'Tiene garaje techado' },
  { campo: 'tiene_ascensor', etiqueta: 'Tiene ascensor' },
  { campo: 'tiene_balcon', etiqueta: 'Tiene balcon' },
  { campo: 'tiene_terraza', etiqueta: 'Tiene terraza' },
  { campo: 'tiene_sala_estar', etiqueta: 'Tiene sala de estar' },
  { campo: 'tiene_cocina_equipada', etiqueta: 'Tiene cocina equipada' },
  { campo: 'tiene_lavanderia', etiqueta: 'Tiene lavanderia' },
  { campo: 'tiene_deposito', etiqueta: 'Tiene deposito' },
  { campo: 'tiene_escritorio', etiqueta: 'Tiene escritorio' },
  { campo: 'tiene_parrillero', etiqueta: 'Tiene parrillero' },
  { campo: 'tiene_gas_domiciliario', etiqueta: 'Tiene gas domiciliario' },
  { campo: 'tiene_agua_domiciliaria', etiqueta: 'Tiene agua domiciliaria' },
  {
    campo: 'tiene_electricidad_domiciliaria',
    etiqueta: 'Tiene electricidad domiciliaria',
  },
  { campo: 'tiene_internet', etiqueta: 'Tiene internet' },
  { campo: 'tiene_amoblado', etiqueta: 'Tiene amoblado' },
  { campo: 'acepta_mascotas', etiqueta: 'Acepta mascotas' },
] as const;

export const PATRON_CODIGO_CATASTRAL = '^[A-Z0-9./\\-_ ]{3,50}$';
export const PATRON_UNIDAD_PROPIEDAD = '^[A-Z0-9./\\-_ ]{1,30}$';

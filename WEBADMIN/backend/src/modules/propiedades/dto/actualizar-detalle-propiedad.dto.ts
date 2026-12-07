import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

const ESTADOS_CONSTRUCCION = [
  'nuevo',
  'bueno',
  'regular',
  'a_refaccionar',
  'en_construccion',
] as const;

const REGEX_UBICACION_UNIDAD = /^[A-Za-z0-9./\-_ ]+$/;

export class ActualizarDetallePropiedadDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  num_dormitorios?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  num_banos?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  num_ambientes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  num_pisos?: number;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(REGEX_UBICACION_UNIDAD, {
    message: 'El piso de la propiedad contiene caracteres no permitidos',
  })
  piso_propiedad?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(REGEX_UBICACION_UNIDAD, {
    message: 'El numero de unidad contiene caracteres no permitidos',
  })
  numero_unidad_propiedad?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  capacidad_estacionamiento?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100000)
  superficie_construida?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_jardin?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_piscina?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_garaje?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_garaje_techado?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_ascensor?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_balcon?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_terraza?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_sala_estar?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_cocina_equipada?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_lavanderia?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_deposito?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_escritorio?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_parrillero?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_gas_domiciliario?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_agua_domiciliaria?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_electricidad_domiciliaria?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_internet?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  tiene_amoblado?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  acepta_mascotas?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  antiguedad_anios?: number;

  @IsOptional()
  @IsString()
  @IsIn(ESTADOS_CONSTRUCCION)
  estado_construccion?: (typeof ESTADOS_CONSTRUCCION)[number];
}

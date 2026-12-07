import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  DEPARTAMENTOS_DIRECCION,
  REGEX_CALLE_DIRECCION,
  REGEX_CIUDAD_DIRECCION,
  REGEX_ZONA_DIRECCION,
} from '../direcciones.constant';

function transformarTextoDireccion(valor: unknown) {
  return typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : valor;
}

export class ActualizarDireccionDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString()
  @IsIn(DEPARTAMENTOS_DIRECCION)
  departamento_direccion?: string;

  @Transform(({ value }: { value: unknown }) =>
    transformarTextoDireccion(value),
  )
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(REGEX_CIUDAD_DIRECCION, {
    message: 'La ciudad solo puede contener letras y espacios',
  })
  ciudad_direccion?: string;

  @Transform(({ value }: { value: unknown }) =>
    transformarTextoDireccion(value),
  )
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @Matches(REGEX_ZONA_DIRECCION, {
    message: 'La zona contiene caracteres no permitidos',
  })
  zona_direccion?: string;

  @Transform(({ value }: { value: unknown }) =>
    transformarTextoDireccion(value),
  )
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  @Matches(REGEX_CALLE_DIRECCION, {
    message: 'La calle contiene caracteres no permitidos',
  })
  calle_direccion?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(-90)
  @Max(90)
  latitud_direccion?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(-180)
  @Max(180)
  longitud_direccion?: number;
}

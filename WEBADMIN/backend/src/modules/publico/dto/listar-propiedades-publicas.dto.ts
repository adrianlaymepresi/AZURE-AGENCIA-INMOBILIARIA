import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

function transformarBooleano(valor: unknown) {
  if (valor === undefined || valor === null || valor === '') {
    return undefined;
  }

  if (typeof valor === 'boolean') {
    return valor;
  }

  if (typeof valor === 'string') {
    return valor.toLowerCase() === 'true';
  }

  if (typeof valor === 'number') {
    return valor === 1;
  }

  return undefined;
}

export class ListarPropiedadesPublicasDto extends PaginacionQueryDto {
  @IsOptional()
  @IsIn(['venta', 'alquiler', 'anticretico'])
  tipoOperacion?: 'venta' | 'alquiler' | 'anticretico';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioMax?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  dormitoriosMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  banosMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ambientesMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  superficieMin?: number;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  tienePiscina?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  tieneGaraje?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  tieneJardin?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  tieneTerraza?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  tieneAmoblado?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  aceptaMascotas?: boolean;

  @IsOptional()
  @Transform(({ value }) => transformarBooleano(value))
  soloConCoordenadas?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ciudad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  departamento?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  override limite?: number = 12;
}

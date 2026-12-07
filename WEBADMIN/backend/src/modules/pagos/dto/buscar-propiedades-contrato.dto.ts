import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BuscarPropiedadesContratoDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  pagina?: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limite?: number = 10;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  busqueda?: string;

  @IsOptional()
  @IsIn(['codigo_publico', 'codigo_catastral', 'titulo', 'propietario'])
  campoBusqueda?:
    | 'codigo_publico'
    | 'codigo_catastral'
    | 'titulo'
    | 'propietario';
}

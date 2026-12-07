import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

export class ListarVisitasMovilDto extends PaginacionQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limite?: number = 5;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_cita?: string;

  @IsOptional()
  @IsString()
  @IsIn([
    'pendiente',
    'confirmada',
    'realizada',
    'cancelada',
    'no_asistio_cliente',
    'no_asistio_asesor',
  ])
  estado_cita?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  busqueda_propiedad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  busqueda_cliente?: string;
}

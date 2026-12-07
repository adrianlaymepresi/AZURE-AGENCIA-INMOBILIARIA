import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class ActualizarVisitaMovilDto {
  @IsOptional()
  @IsUUID()
  id_propiedad?: string;

  @IsOptional()
  @IsUUID()
  id_cliente?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_cita?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):(00|30)$/)
  hora_inicio_cita?: string;

  @IsOptional()
  @Type(() => Number)
  @IsIn([30, 60, 90, 120, 150, 180, 210, 240])
  duracion_minutos_cita?: 30 | 60 | 90 | 120 | 150 | 180 | 210 | 240;

  @IsOptional()
  @IsIn(['pendiente', 'confirmada'])
  estado_cita?: 'pendiente' | 'confirmada';

  @IsOptional()
  @Type(() => Number)
  @IsIn([30, 45, 60])
  recordatorio_minutos_cita?: 30 | 45 | 60;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  lugar_encuentro_cita?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(400)
  nota_cita?: string;
}

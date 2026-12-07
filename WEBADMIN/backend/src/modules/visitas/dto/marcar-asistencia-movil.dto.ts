import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class MarcarAsistenciaMovilDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitud_usuario: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitud_usuario: number;
}

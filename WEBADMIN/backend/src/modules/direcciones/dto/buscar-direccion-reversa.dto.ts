import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class BuscarDireccionReversaDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(-90)
  @Max(90)
  latitud_direccion: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(-180)
  @Max(180)
  longitud_direccion: number;

  @IsOptional()
  @IsIn(['google', 'openstreetmap'])
  proveedor?: 'google' | 'openstreetmap';

  @IsOptional()
  @IsUUID()
  excluirIdDireccion?: string;
}

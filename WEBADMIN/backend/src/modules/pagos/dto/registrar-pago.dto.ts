import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class RegistrarPagoDto {
  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  observaciones_pago?: string;
}

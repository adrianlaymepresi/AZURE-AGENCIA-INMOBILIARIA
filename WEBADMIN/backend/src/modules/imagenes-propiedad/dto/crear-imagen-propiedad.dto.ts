import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class CrearImagenPropiedadDto {
  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  descripcion_imagen?: string;
}

import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class BuscarDireccionMapaDto {
  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  texto: string;

  @IsOptional()
  @IsIn(['google', 'openstreetmap'])
  proveedor?: 'google' | 'openstreetmap';

  @IsOptional()
  @IsUUID()
  excluirIdDireccion?: string;
}

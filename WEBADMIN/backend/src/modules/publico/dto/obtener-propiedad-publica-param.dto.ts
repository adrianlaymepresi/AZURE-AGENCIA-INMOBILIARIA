import { IsString, MaxLength } from 'class-validator';

export class ObtenerPropiedadPublicaParamDto {
  @IsString()
  @MaxLength(30)
  codigoPublico: string;
}

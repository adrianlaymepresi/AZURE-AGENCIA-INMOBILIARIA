import { IsString, MaxLength } from 'class-validator';

export class ObtenerAsesorPublicoParamDto {
  @IsString()
  @MaxLength(60)
  nombreUsuario: string;
}

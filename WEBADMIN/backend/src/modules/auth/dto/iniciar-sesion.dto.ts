import { IsString, MaxLength, MinLength } from 'class-validator';

export class IniciarSesionDto {
  @IsString()
  @MinLength(4)
  @MaxLength(60)
  nombre_usuario: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  contrasenia: string;
}

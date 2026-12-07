import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { REGEX_CONTRASENIA_SEGURA } from '../../../common/constants/validaciones.constant';

export class CambiarContraseniaDto {
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  contrasenia_actual: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  @Matches(REGEX_CONTRASENIA_SEGURA, {
    message:
      'La contrasenia debe tener al menos una mayuscula, una minuscula, un numero, un caracter especial y 8 caracteres',
  })
  contrasenia_nueva: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  confirmar_contrasenia_nueva: string;
}

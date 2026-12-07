import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  REGEX_CI_NUMERICO,
  REGEX_CONTRASENIA_SEGURA,
} from '../../../common/constants/validaciones.constant';

export class ActualizarUsuarioDto {
  @IsOptional()
  @IsString()
  @MinLength(6, {
    message: 'El CI debe tener al menos 6 digitos',
  })
  @MaxLength(10)
  @Matches(REGEX_CI_NUMERICO, {
    message: 'El CI solo puede contener numeros enteros',
  })
  ci_empleado?: string;

  @IsOptional()
  @IsInt()
  id_rol?: number;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(60)
  @Matches(/^[A-Za-z0-9._-]+$/, {
    message:
      'El usuario solo puede contener letras, numeros, punto, guion y guion bajo',
  })
  nombre_usuario?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  @Matches(REGEX_CONTRASENIA_SEGURA, {
    message:
      'La contrasenia debe tener al menos una mayuscula, una minuscula, un numero, un caracter especial y 8 caracteres',
  })
  contrasenia_usuario?: string;
}

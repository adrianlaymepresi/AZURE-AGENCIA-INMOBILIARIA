import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  REGEX_CI_NUMERICO,
  REGEX_CORREO_ELECTRONICO,
  REGEX_NOMBRE_PERSONA,
  REGEX_TELEFONO_INTERNACIONAL,
} from '../../../common/constants/validaciones.constant';
import { FechaNacimientoValida } from '../../../common/decorators/fecha-nacimiento-valida.decorator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class ActualizarPropietarioDto {
  @IsOptional()
  @IsString()
  @MinLength(6, {
    message: 'El CI debe tener al menos 6 digitos',
  })
  @MaxLength(10)
  @Matches(REGEX_CI_NUMERICO, {
    message: 'El CI solo puede contener numeros enteros',
  })
  ci_propietario?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  @Matches(REGEX_NOMBRE_PERSONA, {
    message: 'Los nombres solo pueden contener letras y espacios',
  })
  nombres_completo_propietario?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  @Matches(REGEX_NOMBRE_PERSONA, {
    message: 'Los apellidos solo pueden contener letras y espacios',
  })
  apellidos_completo_propietario?: string;

  @IsOptional()
  @FechaNacimientoValida()
  fecha_nacimiento_propietario?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(REGEX_TELEFONO_INTERNACIONAL, {
    message:
      'El telefono debe incluir el codigo de pais y solo puede contener numeros',
  })
  telefono_propietario?: string;

  @IsOptional()
  @MaxLength(120)
  @Matches(REGEX_CORREO_ELECTRONICO, {
    message: 'El correo electronico debe tener un dominio valido',
  })
  correo_electronico_propietario?: string;
}

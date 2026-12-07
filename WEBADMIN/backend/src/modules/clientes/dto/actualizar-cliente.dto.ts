import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  REGEX_CI_NUMERICO,
  REGEX_CORREO_ELECTRONICO,
  REGEX_NOMBRE_PERSONA,
  REGEX_TELEFONO_INTERNACIONAL,
} from '../../../common/constants/validaciones.constant';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class ActualizarClienteDto {
  @IsOptional()
  @IsString()
  @MinLength(6, {
    message: 'El CI debe tener al menos 6 digitos',
  })
  @MaxLength(10)
  @Matches(REGEX_CI_NUMERICO, {
    message: 'El CI solo puede contener numeros enteros',
  })
  ci_cliente?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  @Matches(REGEX_NOMBRE_PERSONA, {
    message: 'Los nombres solo pueden contener letras y espacios',
  })
  nombres_completo_cliente?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  @Matches(REGEX_NOMBRE_PERSONA, {
    message: 'Los apellidos solo pueden contener letras y espacios',
  })
  apellidos_completo_cliente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(REGEX_TELEFONO_INTERNACIONAL, {
    message:
      'El telefono debe incluir el codigo de pais y solo puede contener numeros',
  })
  telefono_cliente?: string;

  @IsOptional()
  @MaxLength(120)
  @Matches(REGEX_CORREO_ELECTRONICO, {
    message: 'El correo electronico debe tener un dominio valido',
  })
  correo_electronico_cliente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  preferencia_zona_cliente?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  presupuesto_max_cliente?: number;

  @IsOptional()
  @IsIn(['web', 'referido', 'redes_sociales', 'otro'])
  origen_cliente?: string;

  @IsOptional()
  @IsUUID()
  id_usuario_registrador?: string;
}

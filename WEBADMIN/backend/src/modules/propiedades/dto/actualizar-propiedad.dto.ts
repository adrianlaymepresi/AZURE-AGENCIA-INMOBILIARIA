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
import { FechaHistoricaValida } from '../../../common/decorators/fecha-historica-valida.decorator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

const REGEX_CODIGO_CATASTRAL = /^[A-Za-z0-9./\-_ ]+$/;

export class ActualizarPropiedadDto {
  @IsOptional()
  @IsUUID()
  id_direccion?: string;

  @IsOptional()
  @IsUUID()
  id_propietario?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(REGEX_CODIGO_CATASTRAL, {
    message:
      'El codigo catastral solo puede contener letras, numeros, espacios, guiones, puntos y diagonales',
  })
  codigo_catastral_propiedad?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(160)
  titulo_propiedad?: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion_propiedad?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio_publicado_propiedad?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  superficie_propiedad?: number;

  @IsOptional()
  @IsIn(['venta', 'alquiler', 'anticretico'])
  tipo_operacion_propiedad?: 'venta' | 'alquiler' | 'anticretico';

  @IsOptional()
  @IsUUID()
  id_usuario_captador?: string | null;

  @IsOptional()
  @IsUUID()
  id_usuario_colocador?: string | null;

  @IsOptional()
  @FechaHistoricaValida()
  fecha_captacion_propiedad?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentaje_captacion_propiedad?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentaje_colocacion_propiedad?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentaje_ganancia_empresa_propiedad?: number;
}

import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class ActualizarContratoDto {
  @IsOptional()
  @IsUUID()
  id_cliente?: string;

  @IsOptional()
  @IsIn(['contado', 'cuotas'])
  modalidad_pago_contrato?: 'contado' | 'cuotas';

  @Type(() => Number)
  @IsOptional()
  @IsNumber(
    {
      maxDecimalPlaces: 2,
    },
    {
      message:
        'El precio de cierre debe ser un numero valido con hasta 2 decimales',
    },
  )
  @Min(0.01, {
    message: 'El precio de cierre debe ser mayor a cero',
  })
  precio_cierre_contrato?: number;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(400)
  observaciones_contrato?: string;
}

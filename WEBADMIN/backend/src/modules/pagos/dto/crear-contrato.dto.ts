import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  IsNumber,
} from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class CrearContratoDto {
  @IsUUID()
  id_propiedad: string;

  @IsUUID()
  id_cliente: string;

  @IsIn(['contado', 'cuotas'])
  modalidad_pago_contrato: 'contado' | 'cuotas';

  @Type(() => Number)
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
  precio_cierre_contrato: number;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_inicio_contrato: string;

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(400)
  observaciones_contrato?: string;
}

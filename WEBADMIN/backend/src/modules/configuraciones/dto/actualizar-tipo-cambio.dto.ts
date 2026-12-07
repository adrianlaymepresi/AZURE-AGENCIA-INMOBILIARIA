import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class ActualizarTipoCambioDto {
  @Type(() => Number)
  @IsNumber(
    {
      maxDecimalPlaces: 4,
    },
    {
      message:
        'El tipo de cambio debe ser un numero valido con hasta 4 decimales',
    },
  )
  @Min(0.01, {
    message: 'El tipo de cambio debe ser mayor a cero',
  })
  @Max(100, {
    message: 'El tipo de cambio no puede ser mayor a 100',
  })
  valor: number;
}

import { IsString, Matches } from 'class-validator';

export class CalendarioVisitasMovilDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_desde: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_hasta: string;
}

import { IsString, MaxLength, MinLength } from 'class-validator';

export class BuscarCopiaPropiedadDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  codigo: string;
}

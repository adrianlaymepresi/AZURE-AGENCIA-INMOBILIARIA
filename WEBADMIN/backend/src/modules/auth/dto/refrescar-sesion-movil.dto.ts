import { IsNotEmpty, IsString } from 'class-validator';

export class RefrescarSesionMovilDto {
  @IsString()
  @IsNotEmpty()
  token_refresco: string;
}

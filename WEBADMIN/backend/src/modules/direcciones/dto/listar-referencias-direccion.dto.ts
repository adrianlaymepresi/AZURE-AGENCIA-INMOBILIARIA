import { IsOptional, IsUUID } from 'class-validator';

export class ListarReferenciasDireccionDto {
  @IsOptional()
  @IsUUID()
  excluirIdDireccion?: string;
}

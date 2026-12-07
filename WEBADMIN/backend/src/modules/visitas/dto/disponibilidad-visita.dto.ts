import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class DisponibilidadVisitaDto {
  @IsOptional()
  @IsUUID()
  id_propiedad?: string;

  @IsUUID()
  id_usuario_asesor: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  fecha_cita: string;

  @IsOptional()
  @IsUUID()
  id_cita_excluir?: string;
}

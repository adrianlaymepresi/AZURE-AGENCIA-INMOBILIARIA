import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { transformarTextoEspacios } from '../../../common/utils/textos.util';

export class ActualizarDocumentoPropiedadDto {
  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombre_archivo_original?: string;

  @IsOptional()
  @IsIn(['exclusividad', 'contrato', 'titulo', 'plano', 'otro'])
  tipo_documento?: 'exclusividad' | 'contrato' | 'titulo' | 'plano' | 'otro';

  @Transform(({ value }) => transformarTextoEspacios(value))
  @IsOptional()
  @IsString()
  @MaxLength(400)
  observaciones_documento?: string;
}

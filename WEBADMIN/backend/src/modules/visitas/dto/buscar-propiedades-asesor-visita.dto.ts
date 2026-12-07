import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

export class BuscarPropiedadesAsesorVisitaDto extends PaginacionQueryDto {
  @IsUUID()
  id_usuario_asesor: string;

  @IsOptional()
  @IsIn(['titulo', 'codigo'])
  campoBusqueda?: 'titulo' | 'codigo' = 'titulo';
}

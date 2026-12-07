import { IsIn, IsOptional } from 'class-validator';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

export class BuscarPropiedadesVisitaMovilDto extends PaginacionQueryDto {
  @IsOptional()
  @IsIn(['titulo', 'codigo'])
  campoBusqueda?: 'titulo' | 'codigo' = 'titulo';
}

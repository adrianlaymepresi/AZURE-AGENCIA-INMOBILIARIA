import { IsIn, IsOptional } from 'class-validator';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

export class BuscarClientesVisitaDto extends PaginacionQueryDto {
  @IsOptional()
  @IsIn(['ci', 'nombre'])
  campoBusqueda?: 'ci' | 'nombre' = 'nombre';
}

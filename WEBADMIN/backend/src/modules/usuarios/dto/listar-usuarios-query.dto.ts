import { IsIn, IsOptional } from 'class-validator';
import { ROLES_SISTEMA } from '../../../common/constants/roles.constant';
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto';

export class ListarUsuariosQueryDto extends PaginacionQueryDto {
  @IsOptional()
  @IsIn(Object.values(ROLES_SISTEMA))
  nombre_rol?: string;
}

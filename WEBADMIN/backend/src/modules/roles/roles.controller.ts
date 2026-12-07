import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ROLES_SISTEMA } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ActualizarRolDto } from './dto/actualizar-rol.dto';
import { CrearRolDto } from './dto/crear-rol.dto';
import { RolesService } from './roles.service';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.rolesService.listar(paginacion);
  }

  @Get(':id')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  obtenerPorId(@Param('id', ParseIntPipe) idRol: number) {
    return this.rolesService.obtenerPorId(idRol);
  }

  @Post()
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR)
  crear(@Body() crearRolDto: CrearRolDto) {
    return this.rolesService.crear(crearRolDto);
  }

  @Patch(':id')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR)
  actualizar(
    @Param('id', ParseIntPipe) idRol: number,
    @Body() actualizarRolDto: ActualizarRolDto,
  ) {
    return this.rolesService.actualizar(idRol, actualizarRolDto);
  }

  @Delete(':id')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR)
  desactivar(@Param('id', ParseIntPipe) idRol: number) {
    return this.rolesService.desactivar(idRol);
  }
}

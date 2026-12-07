import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ROLES_SISTEMA,
  ROLES_WEBADMIN,
} from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ListarUsuariosQueryDto } from './dto/listar-usuarios-query.dto';
import { UsuariosService } from './usuarios.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  listar(@Query() paginacion: ListarUsuariosQueryDto) {
    return this.usuariosService.listar(paginacion);
  }

  @Get(':id')
  obtenerPorId(@Param('id') idUsuario: string) {
    return this.usuariosService.obtenerPorId(idUsuario);
  }

  @Post()
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  crear(@Body() crearUsuarioDto: CrearUsuarioDto) {
    return this.usuariosService.crear(crearUsuarioDto);
  }

  @Patch(':id')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  actualizar(
    @Param('id') idUsuario: string,
    @Body() actualizarUsuarioDto: ActualizarUsuarioDto,
  ) {
    return this.usuariosService.actualizar(idUsuario, actualizarUsuarioDto);
  }

  @Patch(':id/archivar')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  archivar(@Param('id') idUsuario: string) {
    return this.usuariosService.archivar(idUsuario);
  }

  @Patch(':id/reactivar')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  reactivar(@Param('id') idUsuario: string) {
    return this.usuariosService.reactivar(idUsuario);
  }

  @Delete(':id')
  @RolesPermitidos(ROLES_SISTEMA.ADMINISTRADOR, ROLES_SISTEMA.BROKER)
  eliminar(@Param('id') idUsuario: string) {
    return this.usuariosService.eliminar(idUsuario);
  }
}

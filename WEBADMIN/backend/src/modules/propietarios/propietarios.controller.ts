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
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ActualizarPropietarioDto } from './dto/actualizar-propietario.dto';
import { CrearPropietarioDto } from './dto/crear-propietario.dto';
import { PropietariosService } from './propietarios.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('propietarios')
export class PropietariosController {
  constructor(private readonly propietariosService: PropietariosService) {}

  @Get()
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.propietariosService.listar(paginacion);
  }

  @Get(':id')
  obtenerPorId(@Param('id') idPropietario: string) {
    return this.propietariosService.obtenerPorId(idPropietario);
  }

  @Post()
  crear(@Body() crearPropietarioDto: CrearPropietarioDto) {
    return this.propietariosService.crear(crearPropietarioDto);
  }

  @Patch(':id')
  actualizar(
    @Param('id') idPropietario: string,
    @Body() actualizarPropietarioDto: ActualizarPropietarioDto,
  ) {
    return this.propietariosService.actualizar(
      idPropietario,
      actualizarPropietarioDto,
    );
  }

  @Patch(':id/archivar')
  archivar(@Param('id') idPropietario: string) {
    return this.propietariosService.archivar(idPropietario);
  }

  @Patch(':id/reactivar')
  reactivar(@Param('id') idPropietario: string) {
    return this.propietariosService.reactivar(idPropietario);
  }

  @Delete(':id')
  eliminar(@Param('id') idPropietario: string) {
    return this.propietariosService.eliminar(idPropietario);
  }
}

import {
  Body,
  Controller,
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
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { ActualizarDetallePropiedadDto } from './dto/actualizar-detalle-propiedad.dto';
import { ActualizarPropiedadDto } from './dto/actualizar-propiedad.dto';
import { BuscarCopiaPropiedadDto } from './dto/buscar-copia-propiedad.dto';
import { CrearDetallePropiedadDto } from './dto/crear-detalle-propiedad.dto';
import { CrearPropiedadDto } from './dto/crear-propiedad.dto';
import { ListarPropiedadesMovilDto } from './dto/listar-propiedades-movil.dto';
import { PropiedadesService } from './propiedades.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('propiedades')
export class PropiedadesController {
  constructor(private readonly propiedadesService: PropiedadesService) {}

  @Get()
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.propiedadesService.listar(paginacion);
  }

  @Get('copias')
  buscarParaCopiar(@Query() consulta: BuscarCopiaPropiedadDto) {
    return this.propiedadesService.buscarParaCopiar(consulta);
  }

  @RolesPermitidos(ROLES_SISTEMA.ASESOR)
  @Get('movil')
  listarMovil(
    @UsuarioActual() usuario: UsuarioJwt,
    @Query() consulta: ListarPropiedadesMovilDto,
  ) {
    return this.propiedadesService.listarMovil(usuario, consulta);
  }

  @Get(':id')
  obtenerPorId(@Param('id') idPropiedad: string) {
    return this.propiedadesService.obtenerPorId(idPropiedad);
  }

  @Post()
  crear(@Body() crearPropiedadDto: CrearPropiedadDto) {
    return this.propiedadesService.crear(crearPropiedadDto);
  }

  @Post(':id/detalle')
  crearDetalle(
    @Param('id') idPropiedad: string,
    @Body() crearDetallePropiedadDto: CrearDetallePropiedadDto,
  ) {
    return this.propiedadesService.crearDetalle(
      idPropiedad,
      crearDetallePropiedadDto,
    );
  }

  @Patch(':id')
  actualizar(
    @Param('id') idPropiedad: string,
    @Body() actualizarPropiedadDto: ActualizarPropiedadDto,
  ) {
    return this.propiedadesService.actualizar(
      idPropiedad,
      actualizarPropiedadDto,
    );
  }

  @Patch(':id/detalle')
  actualizarDetalle(
    @Param('id') idPropiedad: string,
    @Body() actualizarDetallePropiedadDto: ActualizarDetallePropiedadDto,
  ) {
    return this.propiedadesService.actualizarDetalle(
      idPropiedad,
      actualizarDetallePropiedadDto,
    );
  }

  @Patch(':id/archivar')
  archivar(@Param('id') idPropiedad: string) {
    return this.propiedadesService.archivar(idPropiedad);
  }

  @Patch(':id/reactivar')
  reactivar(@Param('id') idPropiedad: string) {
    return this.propiedadesService.reactivar(idPropiedad);
  }
}

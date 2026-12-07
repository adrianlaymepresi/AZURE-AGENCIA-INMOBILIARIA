import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ActualizarDireccionDto } from './dto/actualizar-direccion.dto';
import { BuscarDireccionMapaDto } from './dto/buscar-direccion-mapa.dto';
import { BuscarDireccionReversaDto } from './dto/buscar-direccion-reversa.dto';
import { CrearDireccionDto } from './dto/crear-direccion.dto';
import { ListarReferenciasDireccionDto } from './dto/listar-referencias-direccion.dto';
import { DireccionesService } from './direcciones.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('direcciones')
export class DireccionesController {
  constructor(private readonly direccionesService: DireccionesService) {}

  @Get('mapa/buscar')
  buscarEnMapa(@Query() consulta: BuscarDireccionMapaDto) {
    return this.direccionesService.buscarEnMapa(consulta);
  }

  @Get('mapa/reversa')
  buscarPorCoordenadas(@Query() consulta: BuscarDireccionReversaDto) {
    return this.direccionesService.buscarPorCoordenadas(consulta);
  }

  @Get('mapa/referencias')
  listarReferenciasMapa(@Query() consulta: ListarReferenciasDireccionDto) {
    return this.direccionesService.listarReferenciasMapa(consulta);
  }

  @Get()
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.direccionesService.listar(paginacion);
  }

  @Get(':id')
  obtenerPorId(@Param('id') idDireccion: string) {
    return this.direccionesService.obtenerPorId(idDireccion);
  }

  @Post()
  crear(@Body() crearDireccionDto: CrearDireccionDto) {
    return this.direccionesService.crear(crearDireccionDto);
  }

  @Patch(':id')
  actualizar(
    @Param('id') idDireccion: string,
    @Body() actualizarDireccionDto: ActualizarDireccionDto,
  ) {
    return this.direccionesService.actualizar(
      idDireccion,
      actualizarDireccionDto,
    );
  }
}

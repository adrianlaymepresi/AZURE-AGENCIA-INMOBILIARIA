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
import { ActualizarContratoDto } from './dto/actualizar-contrato.dto';
import { BuscarPropiedadesContratoDto } from './dto/buscar-propiedades-contrato.dto';
import { CrearContratoDto } from './dto/crear-contrato.dto';
import { RegistrarPagoDto } from './dto/registrar-pago.dto';
import { PagosService } from './pagos.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('pagos')
export class PagosController {
  constructor(private readonly pagosService: PagosService) {}

  @Get()
  listar(@Query() paginacion: PaginacionQueryDto) {
    return this.pagosService.listarContratos(paginacion);
  }

  @Get('opciones/propiedades')
  buscarPropiedadesDisponibles(
    @Query() consulta: BuscarPropiedadesContratoDto,
  ) {
    return this.pagosService.buscarPropiedadesDisponibles(consulta);
  }

  @Get(':idContrato')
  obtenerContrato(@Param('idContrato') idContrato: string) {
    return this.pagosService.obtenerContrato(idContrato);
  }

  @Get(':idContrato/cuotas')
  obtenerCronograma(@Param('idContrato') idContrato: string) {
    return this.pagosService.obtenerCronogramaPagos(idContrato);
  }

  @Post()
  crear(@Body() crearContratoDto: CrearContratoDto) {
    return this.pagosService.crearContrato(crearContratoDto);
  }

  @Patch(':idContrato')
  actualizar(
    @Param('idContrato') idContrato: string,
    @Body() actualizarContratoDto: ActualizarContratoDto,
  ) {
    return this.pagosService.actualizarContrato(
      idContrato,
      actualizarContratoDto,
    );
  }

  @Delete(':idContrato')
  eliminar(@Param('idContrato') idContrato: string) {
    return this.pagosService.eliminarContrato(idContrato);
  }

  @Post(':idContrato/cuotas')
  registrarPago(
    @Param('idContrato') idContrato: string,
    @Body() registrarPagoDto: RegistrarPagoDto,
  ) {
    return this.pagosService.registrarPago(idContrato, registrarPagoDto);
  }

  @Patch(':idContrato/cuotas/:idPago/anular')
  anularPago(
    @Param('idContrato') idContrato: string,
    @Param('idPago') idPago: string,
  ) {
    return this.pagosService.anularPago(idContrato, idPago);
  }
}

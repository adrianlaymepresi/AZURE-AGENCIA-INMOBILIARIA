import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { ActualizarTipoCambioDto } from './dto/actualizar-tipo-cambio.dto';
import { ConfiguracionesService } from './configuraciones.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('configuraciones')
export class ConfiguracionesController {
  constructor(
    private readonly configuracionesService: ConfiguracionesService,
  ) {}

  @Get()
  listar() {
    return this.configuracionesService.listar();
  }

  @Get('tipo-cambio')
  obtenerTipoCambio() {
    return this.configuracionesService.obtenerTipoCambio();
  }

  @Patch('tipo-cambio')
  actualizarTipoCambio(
    @Body() actualizarTipoCambioDto: ActualizarTipoCambioDto,
  ) {
    return this.configuracionesService.actualizarTipoCambio(
      actualizarTipoCambioDto,
    );
  }
}

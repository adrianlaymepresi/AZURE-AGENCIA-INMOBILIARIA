import { Controller, Get } from '@nestjs/common';
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { ReportesService } from './reportes.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('ventas')
  obtenerReporteVentas() {
    return this.reportesService.obtenerReporteVentas();
  }
}

import { Controller, Get, Param, Query } from '@nestjs/common';
import { Publico } from '../../common/decorators/publico.decorator';
import { ListarPropiedadesPublicasDto } from './dto/listar-propiedades-publicas.dto';
import { ObtenerAsesorPublicoParamDto } from './dto/obtener-asesor-publico-param.dto';
import { ObtenerPropiedadPublicaParamDto } from './dto/obtener-propiedad-publica-param.dto';
import { PublicoService } from './publico.service';

@Publico()
@Controller('publico')
export class PublicoController {
  constructor(private readonly publicoService: PublicoService) {}

  @Get('inicio')
  obtenerInicio() {
    return this.publicoService.obtenerInicio();
  }

  @Get('asesores/:nombreUsuario')
  obtenerAsesor(@Param() parametros: ObtenerAsesorPublicoParamDto) {
    return this.publicoService.obtenerAsesor(parametros.nombreUsuario);
  }

  @Get('propiedades')
  listarPropiedades(@Query() consulta: ListarPropiedadesPublicasDto) {
    return this.publicoService.listarPropiedades(consulta);
  }

  @Get('propiedades/mapa')
  listarMapa(@Query() consulta: ListarPropiedadesPublicasDto) {
    return this.publicoService.listarPropiedadesMapa(consulta);
  }

  @Get('propiedades/:codigoPublico')
  obtenerPropiedad(@Param() parametros: ObtenerPropiedadPublicaParamDto) {
    return this.publicoService.obtenerPropiedad(parametros.codigoPublico);
  }
}

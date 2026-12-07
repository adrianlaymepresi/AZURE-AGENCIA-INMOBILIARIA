import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ROLES_WEBADMIN } from '../../common/constants/roles.constant';
import { RolesPermitidos } from '../../common/decorators/roles.decorator';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import type { ArchivoSubido } from '../../common/utils/archivos.util';
import { ActualizarImagenPropiedadDto } from './dto/actualizar-imagen-propiedad.dto';
import { CrearImagenPropiedadDto } from './dto/crear-imagen-propiedad.dto';
import { ReordenarImagenesPropiedadDto } from './dto/reordenar-imagenes-propiedad.dto';
import { ImagenesPropiedadService } from './imagenes-propiedad.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('propiedades/:idPropiedad/imagenes')
export class ImagenesPropiedadController {
  constructor(
    private readonly imagenesPropiedadService: ImagenesPropiedadService,
  ) {}

  @Get()
  listar(
    @Param('idPropiedad') idPropiedad: string,
    @Query() paginacion: PaginacionQueryDto,
  ) {
    return this.imagenesPropiedadService.listar(idPropiedad, paginacion);
  }

  @Get(':idImagen')
  obtenerPorId(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idImagen') idImagen: string,
  ) {
    return this.imagenesPropiedadService.obtenerPorId(idPropiedad, idImagen);
  }

  @Post()
  @UseInterceptors(FileInterceptor('archivo'))
  crear(
    @Param('idPropiedad') idPropiedad: string,
    @Body() crearImagenPropiedadDto: CrearImagenPropiedadDto,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.imagenesPropiedadService.crear(
      idPropiedad,
      crearImagenPropiedadDto,
      archivo,
    );
  }

  @Patch('reordenar')
  reordenar(
    @Param('idPropiedad') idPropiedad: string,
    @Body() reordenarImagenesPropiedadDto: ReordenarImagenesPropiedadDto,
  ) {
    return this.imagenesPropiedadService.reordenar(
      idPropiedad,
      reordenarImagenesPropiedadDto,
    );
  }

  @Patch(':idImagen/portada')
  marcarPortada(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idImagen') idImagen: string,
  ) {
    return this.imagenesPropiedadService.marcarPortada(idPropiedad, idImagen);
  }

  @Patch(':idImagen')
  @UseInterceptors(FileInterceptor('archivo'))
  actualizar(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idImagen') idImagen: string,
    @Body() actualizarImagenPropiedadDto: ActualizarImagenPropiedadDto,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.imagenesPropiedadService.actualizar(
      idPropiedad,
      idImagen,
      actualizarImagenPropiedadDto,
      archivo,
    );
  }

  @Delete(':idImagen')
  eliminar(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idImagen') idImagen: string,
  ) {
    return this.imagenesPropiedadService.eliminar(idPropiedad, idImagen);
  }
}

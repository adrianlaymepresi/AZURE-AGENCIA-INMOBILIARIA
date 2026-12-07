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
import { ActualizarDocumentoPropiedadDto } from './dto/actualizar-documento-propiedad.dto';
import { CrearDocumentoPropiedadDto } from './dto/crear-documento-propiedad.dto';
import { DocumentosPropiedadService } from './documentos-propiedad.service';

@RolesPermitidos(...ROLES_WEBADMIN)
@Controller('propiedades/:idPropiedad/documentos')
export class DocumentosPropiedadController {
  constructor(
    private readonly documentosPropiedadService: DocumentosPropiedadService,
  ) {}

  @Get()
  listar(
    @Param('idPropiedad') idPropiedad: string,
    @Query() paginacion: PaginacionQueryDto,
  ) {
    return this.documentosPropiedadService.listar(idPropiedad, paginacion);
  }

  @Get(':idDocumento/descarga')
  obtenerDescarga(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idDocumento') idDocumento: string,
  ) {
    return this.documentosPropiedadService.obtenerDescarga(
      idPropiedad,
      idDocumento,
    );
  }

  @Get(':idDocumento')
  obtenerPorId(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idDocumento') idDocumento: string,
  ) {
    return this.documentosPropiedadService.obtenerPorId(
      idPropiedad,
      idDocumento,
    );
  }

  @Post()
  @UseInterceptors(FileInterceptor('archivo'))
  crear(
    @Param('idPropiedad') idPropiedad: string,
    @Body() crearDocumentoPropiedadDto: CrearDocumentoPropiedadDto,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.documentosPropiedadService.crear(
      idPropiedad,
      crearDocumentoPropiedadDto,
      archivo,
    );
  }

  @Patch(':idDocumento')
  @UseInterceptors(FileInterceptor('archivo'))
  actualizar(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idDocumento') idDocumento: string,
    @Body() actualizarDocumentoPropiedadDto: ActualizarDocumentoPropiedadDto,
    @UploadedFile() archivo?: ArchivoSubido,
  ) {
    return this.documentosPropiedadService.actualizar(
      idPropiedad,
      idDocumento,
      actualizarDocumentoPropiedadDto,
      archivo,
    );
  }

  @Delete(':idDocumento')
  eliminar(
    @Param('idPropiedad') idPropiedad: string,
    @Param('idDocumento') idDocumento: string,
  ) {
    return this.documentosPropiedadService.eliminar(idPropiedad, idDocumento);
  }
}

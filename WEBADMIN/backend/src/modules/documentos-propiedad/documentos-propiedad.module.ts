import { Module } from '@nestjs/common';
import { PropiedadesModule } from '../propiedades/propiedades.module';
import { DocumentosPropiedadController } from './documentos-propiedad.controller';
import { DocumentosPropiedadRepository } from './documentos-propiedad.repository';
import { DocumentosPropiedadService } from './documentos-propiedad.service';

@Module({
  imports: [PropiedadesModule],
  controllers: [DocumentosPropiedadController],
  providers: [DocumentosPropiedadService, DocumentosPropiedadRepository],
})
export class DocumentosPropiedadModule {}

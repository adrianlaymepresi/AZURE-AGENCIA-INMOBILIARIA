import { Module } from '@nestjs/common';
import { ClientesModule } from '../clientes/clientes.module';
import { PropiedadesModule } from '../propiedades/propiedades.module';
import { VisitasController } from './visitas.controller';
import { VisitasRepository } from './visitas.repository';
import { VisitasService } from './visitas.service';

@Module({
  imports: [ClientesModule, PropiedadesModule],
  controllers: [VisitasController],
  providers: [VisitasService, VisitasRepository],
})
export class VisitasModule {}

import { Module } from '@nestjs/common';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { DetallePropiedadRepository } from './detalle-propiedad.repository';
import { PropiedadesController } from './propiedades.controller';
import { PropiedadesRepository } from './propiedades.repository';
import { PropiedadesService } from './propiedades.service';

@Module({
  imports: [UsuariosModule],
  controllers: [PropiedadesController],
  providers: [
    PropiedadesService,
    PropiedadesRepository,
    DetallePropiedadRepository,
  ],
  exports: [PropiedadesRepository],
})
export class PropiedadesModule {}

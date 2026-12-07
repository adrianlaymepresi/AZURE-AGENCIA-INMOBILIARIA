import { Module } from '@nestjs/common';
import { ImagenesPropiedadController } from './imagenes-propiedad.controller';
import { ImagenesPropiedadRepository } from './imagenes-propiedad.repository';
import { ImagenesPropiedadService } from './imagenes-propiedad.service';
import { PropiedadesModule } from '../propiedades/propiedades.module';

@Module({
  imports: [PropiedadesModule],
  controllers: [ImagenesPropiedadController],
  providers: [ImagenesPropiedadService, ImagenesPropiedadRepository],
})
export class ImagenesPropiedadModule {}

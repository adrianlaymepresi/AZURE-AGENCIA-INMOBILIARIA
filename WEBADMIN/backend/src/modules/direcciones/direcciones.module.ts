import { Module } from '@nestjs/common';
import { DireccionesController } from './direcciones.controller';
import { DireccionesMapaService } from './direcciones-mapa.service';
import { DireccionesRepository } from './direcciones.repository';
import { DireccionesService } from './direcciones.service';

@Module({
  controllers: [DireccionesController],
  providers: [
    DireccionesService,
    DireccionesRepository,
    DireccionesMapaService,
  ],
  exports: [DireccionesService, DireccionesRepository],
})
export class DireccionesModule {}

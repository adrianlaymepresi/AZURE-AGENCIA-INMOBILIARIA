import { Module } from '@nestjs/common';
import { ConfiguracionesController } from './configuraciones.controller';
import { ConfiguracionesRepository } from './configuraciones.repository';
import { ConfiguracionesService } from './configuraciones.service';

@Module({
  controllers: [ConfiguracionesController],
  providers: [ConfiguracionesService, ConfiguracionesRepository],
  exports: [ConfiguracionesService, ConfiguracionesRepository],
})
export class ConfiguracionesModule {}

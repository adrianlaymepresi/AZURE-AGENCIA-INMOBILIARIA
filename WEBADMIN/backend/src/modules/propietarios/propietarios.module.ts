import { Module } from '@nestjs/common';
import { PropietariosController } from './propietarios.controller';
import { PropietariosRepository } from './propietarios.repository';
import { PropietariosService } from './propietarios.service';

@Module({
  controllers: [PropietariosController],
  providers: [PropietariosService, PropietariosRepository],
  exports: [PropietariosService, PropietariosRepository],
})
export class PropietariosModule {}

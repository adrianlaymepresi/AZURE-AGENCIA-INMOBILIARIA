import { Module } from '@nestjs/common';
import { SupabaseModule } from '../../common/database/supabase.module';
import { ConfiguracionesModule } from '../configuraciones/configuraciones.module';
import { PublicoController } from './publico.controller';
import { PublicoRepository } from './publico.repository';
import { PublicoService } from './publico.service';

@Module({
  imports: [SupabaseModule, ConfiguracionesModule],
  controllers: [PublicoController],
  providers: [PublicoService, PublicoRepository],
  exports: [PublicoService, PublicoRepository],
})
export class PublicoModule {}

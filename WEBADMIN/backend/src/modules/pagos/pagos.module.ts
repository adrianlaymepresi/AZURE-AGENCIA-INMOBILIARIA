import { Module } from '@nestjs/common';
import { ClientesModule } from '../clientes/clientes.module';
import { PropiedadesModule } from '../propiedades/propiedades.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { ContratosRepository } from './contratos.repository';
import { PagosController } from './pagos.controller';
import { PagosRepository } from './pagos.repository';
import { PagosService } from './pagos.service';

@Module({
  imports: [PropiedadesModule, ClientesModule, UsuariosModule],
  controllers: [PagosController],
  providers: [PagosService, ContratosRepository, PagosRepository],
  exports: [PagosService, ContratosRepository, PagosRepository],
})
export class PagosModule {}

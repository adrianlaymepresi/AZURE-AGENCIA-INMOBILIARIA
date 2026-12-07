import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import configuracionEntorno from './common/config/configuracion.entorno';
import { validarEntorno } from './common/config/esquema.entorno';
import { SupabaseModule } from './common/database/supabase.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ConfiguracionesModule } from './modules/configuraciones/configuraciones.module';
import { DireccionesModule } from './modules/direcciones/direcciones.module';
import { DocumentosPropiedadModule } from './modules/documentos-propiedad/documentos-propiedad.module';
import { EmpleadosModule } from './modules/empleados/empleados.module';
import { ImagenesPropiedadModule } from './modules/imagenes-propiedad/imagenes-propiedad.module';
import { AuthModule } from './modules/auth/auth.module';
import { PagosModule } from './modules/pagos/pagos.module';
import { PropietariosModule } from './modules/propietarios/propietarios.module';
import { PropiedadesModule } from './modules/propiedades/propiedades.module';
import { PublicoModule } from './modules/publico/publico.module';
import { ReportesModule } from './modules/reportes/reportes.module';
import { RolesModule } from './modules/roles/roles.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { VisitasModule } from './modules/visitas/visitas.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [configuracionEntorno],
      validate: validarEntorno,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    SupabaseModule,
    AuthModule,
    RolesModule,
    EmpleadosModule,
    PropietariosModule,
    UsuariosModule,
    PublicoModule,
    ClientesModule,
    ConfiguracionesModule,
    DireccionesModule,
    PropiedadesModule,
    PagosModule,
    ImagenesPropiedadModule,
    DocumentosPropiedadModule,
    VisitasModule,
    ReportesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}

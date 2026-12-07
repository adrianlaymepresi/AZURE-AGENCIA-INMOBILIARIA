import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  obtenerSalud() {
    return {
      servicio: 'WEBADMIN backend',
      estado: 'operativo',
      fecha: new Date().toISOString(),
    };
  }
}

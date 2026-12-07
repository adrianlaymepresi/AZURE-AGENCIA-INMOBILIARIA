import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { FiltroGlobalExcepciones } from './common/filters/filtro-global-excepciones';
import { RespuestaInterceptor } from './common/interceptors/respuesta.interceptor';
import { crearExcepcionValidacion } from './common/utils/validacion.util';

function separarUrls(urls?: string) {
  return (urls ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
}

function obtenerOrigenesPermitidos(configService: ConfigService) {
  return Array.from(
    new Set([
      'http://localhost:3000',
      'http://localhost:3002',
      'https://legacy-prime-webadmin.vercel.app',
      'https://legacy-prime-webpublica.vercel.app',
      configService.get<string>('entorno.frontendUrl'),
      configService.get<string>('entorno.frontendUrlProduccion'),
      ...separarUrls(configService.get<string>('entorno.frontendUrls')),
    ].filter(Boolean) as string[]),
  );
}

export function configurarAplicacion(app: INestApplication) {
  const configService = app.get(ConfigService);
  const origenesPermitidos = obtenerOrigenesPermitidos(configService);

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: origenesPermitidos,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: crearExcepcionValidacion,
    }),
  );
  app.useGlobalFilters(new FiltroGlobalExcepciones());
  app.useGlobalInterceptors(new RespuestaInterceptor());
}

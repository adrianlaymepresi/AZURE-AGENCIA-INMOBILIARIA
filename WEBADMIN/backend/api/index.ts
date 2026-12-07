import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import type { Request, Response } from 'express';
import { AppModule } from '../src/app.module';
import { configurarAplicacion } from '../src/configurar-aplicacion';

const servidor = express();
let aplicacionInicializada: Promise<void> | null = null;

async function iniciarAplicacion() {
  if (!aplicacionInicializada) {
    aplicacionInicializada = NestFactory.create(
      AppModule,
      new ExpressAdapter(servidor),
    ).then(async (app) => {
      configurarAplicacion(app);
      await app.init();
    });
  }

  return aplicacionInicializada;
}

export default async function handler(request: Request, response: Response) {
  await iniciarAplicacion();
  servidor(request, response);
}

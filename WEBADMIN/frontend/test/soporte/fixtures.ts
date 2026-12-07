import { test as base, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ARCHIVO_DATOS_E2E, datosE2E, type DatosE2E, type UsuarioE2E } from './datos-e2e';

const HOSTS_PERMITIDOS = new Set(['localhost', '127.0.0.1', '[::1]']);
const PUERTO_API_QA = process.env.QA_PUERTO_BACKEND ?? '3101';

// La API conserva su Throttler productivo (120 solicitudes por 60 s y por IP). Toda la suite
// sale de una sola IP local, asi que se dosifican las llamadas del navegador a la API QA para
// quedar por debajo de ese limite sin desactivarlo ni alterarlo.
const LIMITE_SOLICITUDES_API = 100;
const VENTANA_API_MS = 60_000;
const PRESUPUESTO_LIBRE_POR_CASO = 50;
// Se persiste en test-results para que un worker reiniciado tras un fallo conserve la ventana.
const ARCHIVO_VENTANA_API = path.join(path.dirname(ARCHIVO_DATOS_E2E), 'ventana-api.json');
const solicitudesApiRecientes: number[] = leerVentanaApi();

function leerVentanaApi(): number[] {
  try {
    return JSON.parse(readFileSync(ARCHIVO_VENTANA_API, 'utf8')) as number[];
  } catch {
    return [];
  }
}

function guardarVentanaApi() {
  mkdirSync(path.dirname(ARCHIVO_VENTANA_API), { recursive: true });
  writeFileSync(ARCHIVO_VENTANA_API, JSON.stringify(solicitudesApiRecientes));
}

function depurarVentana(ahora: number) {
  while (solicitudesApiRecientes.length && ahora - solicitudesApiRecientes[0] >= VENTANA_API_MS) {
    solicitudesApiRecientes.shift();
  }
}

// Antes de cada caso (fuera de sus aserciones) se espera a que la ventana tenga margen suficiente.
async function esperarMargenApi() {
  for (;;) {
    const ahora = Date.now();
    depurarVentana(ahora);
    const excedente = solicitudesApiRecientes.length - (LIMITE_SOLICITUDES_API - PRESUPUESTO_LIBRE_POR_CASO);
    if (excedente <= 0) {
      return;
    }
    await new Promise((resolver) => setTimeout(resolver, VENTANA_API_MS - (ahora - solicitudesApiRecientes[excedente - 1]) + 50));
  }
}

async function respetarLimiteApi() {
  for (;;) {
    const ahora = Date.now();
    depurarVentana(ahora);
    if (solicitudesApiRecientes.length < LIMITE_SOLICITUDES_API) {
      solicitudesApiRecientes.push(ahora);
      guardarVentanaApi();
      return;
    }
    await new Promise((resolver) => setTimeout(resolver, VENTANA_API_MS - (ahora - solicitudesApiRecientes[0]) + 50));
  }
}

export async function iniciarSesionUi(page: Page, usuario: UsuarioE2E) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: /^Usuario/ }).fill(usuario.nombre_usuario);
  await page.getByRole('textbox', { name: /^Contraseña/ }).fill(usuario.contrasenia);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('navigation', { name: 'Menu principal' })).toBeVisible();
}

export const test = base.extend<{ datos: DatosE2E; solicitudesExternas: string[] }>({
  datos: async ({}, usar) => {
    await usar(datosE2E());
  },
  solicitudesExternas: [async ({ page }, usar) => {
    const externas: string[] = [];
    await esperarMargenApi();
    await page.route('**/*', async (ruta) => {
      const url = new URL(ruta.request().url());
      if (url.protocol.startsWith('http') && !HOSTS_PERMITIDOS.has(url.hostname)) {
        externas.push(url.hostname);
        await ruta.abort('blockedbyclient');
        return;
      }
      if (url.port === PUERTO_API_QA && ruta.request().method() !== 'OPTIONS') {
        await respetarLimiteApi();
      }
      await ruta.continue();
    });
    await usar(externas);
  }, { auto: true, timeout: 90_000 }],
});

export { expect };

import { test as base, expect } from '@playwright/test';
import { datosE2E, type DatosE2E } from './datos-e2e';

const HOSTS_PERMITIDOS = new Set(['localhost', '127.0.0.1', '[::1]']);
const URL_CONTROL_PROXY = `http://localhost:${process.env.E2E_PUERTO_PROXY ?? '3103'}/__control/modo`;

export type ModoApi = 'normal' | '503' | 'red' | 'json-invalido' | 'lento';

export async function cambiarModoApi(modo: ModoApi) {
  const respuesta = await fetch(`${URL_CONTROL_PROXY}?valor=${modo}`);
  if (!respuesta.ok) {
    throw new Error(`No se pudo cambiar el modo de la API controlada a ${modo}`);
  }
}

export const test = base.extend<{ datos: DatosE2E; solicitudesExternas: string[] }>({
  datos: async ({}, usar) => {
    await usar(datosE2E());
  },
  solicitudesExternas: [
    async ({ page }, usar) => {
      const externas: string[] = [];
      await page.route('**/*', async (ruta) => {
        const url = new URL(ruta.request().url());
        if (url.protocol.startsWith('http') && !HOSTS_PERMITIDOS.has(url.hostname)) {
          externas.push(url.hostname);
          await ruta.abort('blockedbyclient');
          return;
        }
        await ruta.continue();
      });
      await usar(externas);
      await cambiarModoApi('normal');
    },
    { auto: true },
  ],
});

export function sinMarcador(texto: string, marcador: string) {
  return texto.replace(` ${marcador}`, '').trim();
}

export { expect };

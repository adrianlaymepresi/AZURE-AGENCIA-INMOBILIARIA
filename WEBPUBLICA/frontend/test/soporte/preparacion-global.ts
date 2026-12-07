import path from 'node:path';
import { ARCHIVO_DATOS_E2E, cargarSemillaBackend } from './datos-e2e';

export default async function preparacionGlobal() {
  const semilla = cargarSemillaBackend();
  await semilla.prepararDatosE2E(ARCHIVO_DATOS_E2E);
  process.stdout.write(`Datos QA E2E preparados en ${path.basename(ARCHIVO_DATOS_E2E)}\n`);
}

import { ARCHIVO_DATOS_E2E, cargarSemillaBackend } from './datos-e2e';

export default async function limpiezaGlobal() {
  if (process.env.E2E_CONSERVAR_DATOS === 'true') {
    return;
  }
  await cargarSemillaBackend().limpiarDatosE2E(ARCHIVO_DATOS_E2E);
}

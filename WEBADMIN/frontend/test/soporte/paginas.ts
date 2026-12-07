import { expect, type Locator, type Page } from '@playwright/test';

export function dialogoCon(page: Page, texto: string | RegExp): Locator {
  return page.getByRole('dialog').filter({ hasText: texto });
}

export function campo(contenedor: Page | Locator, etiqueta: string | RegExp) {
  const nombre = typeof etiqueta === 'string' ? new RegExp(`^${etiqueta}`) : etiqueta;
  return contenedor.getByRole('textbox', { name: nombre });
}

export async function buscar(
  page: Page,
  texto: string,
  opciones: { campo?: string; estado?: 'Activos' | 'Archivados' | 'Ambos' } = {},
) {
  const barra = page.locator('form.barra-busqueda');
  await barra.getByRole('textbox', { name: /^Buscar/ }).fill(texto);
  if (opciones.campo) {
    await barra.getByRole('combobox', { name: /^Filtrar por/ }).selectOption({ label: opciones.campo });
  }
  if (opciones.estado) {
    await barra.getByRole('combobox', { name: /^Mostrar/ }).selectOption({ label: opciones.estado });
  }
  await barra.getByRole('button', { name: 'Buscar' }).click();
}

export function filaCon(page: Page, texto: string | RegExp) {
  return page.getByRole('row').filter({ hasText: texto });
}

export async function confirmar(page: Page, textoBoton: string) {
  const dialogo = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: textoBoton, exact: true }) });
  await dialogo.getByRole('button', { name: textoBoton, exact: true }).click();
  await expect(dialogo).toBeHidden();
}

export async function cerrarErrores(page: Page) {
  const dialogo = dialogoCon(page, 'Corrige el formulario');
  await dialogo.getByRole('button', { name: 'Entendido' }).click();
  await expect(dialogo).toBeHidden();
}

export function letrasAleatorias(cantidad = 5) {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return Array.from({ length: cantidad }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
}

export function ciAleatorio() {
  return String(Math.floor(70_000_000 + Math.random() * 9_000_000));
}

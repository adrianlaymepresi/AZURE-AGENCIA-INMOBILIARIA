import type { Page } from '@playwright/test';
import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { campo, dialogoCon, filaCon } from '../../soporte/paginas';
import type { DatosE2E } from '../../soporte/datos-e2e';

function fechaLaPaz(desplazamientoDias: number) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date(Date.now() + desplazamientoDias * 86400000));
}

async function abrirNuevaCita(page: Page, datos: DatosE2E, fecha: string) {
  await page.getByRole('button', { name: 'Nueva cita' }).click();
  const formulario = dialogoCon(page, 'Nueva cita');
  await formulario.getByRole('button', { name: 'Asignar asesor' }).click();
  const selectorAsesor = dialogoCon(page, 'Asignar usuario asesor');
  await campo(selectorAsesor, 'Buscar asesor').fill(datos.usuarios.asesor.ci_empleado);
  await selectorAsesor.getByRole('button', { name: 'Buscar' }).click();
  await selectorAsesor.locator('article').first().getByRole('button', { name: 'Asignar' }).click();
  await formulario.getByRole('button', { name: 'Asignar propiedad' }).click();
  const selectorPropiedad = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Asignar propiedad', exact: true }) });
  await campo(selectorPropiedad, 'Buscar propiedad').fill(datos.propiedades.paraVisita.codigo_publico_propiedad);
  await selectorPropiedad.getByRole('combobox', { name: /^Filtrar por/ }).selectOption('codigo');
  await selectorPropiedad.getByRole('button', { name: 'Buscar' }).click();
  await selectorPropiedad.locator('article').filter({ hasText: datos.propiedades.paraVisita.codigo_publico_propiedad }).getByRole('button', { name: 'Asignar' }).click();
  await formulario.getByRole('button', { name: 'Asignar cliente' }).click();
  await page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Asignar cliente', exact: true }) }).getByRole('button', { name: 'Usar cliente anonimo' }).click();
  await formulario.getByLabel(/^Fecha de la cita/).fill(fecha);
  return formulario;
}

test.describe('HU-16 HU-17 HU-18 Visitas administrativas y dashboard', () => {
  test.beforeEach(async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);
  });

  test('HU-16 POSITIVO y LIMITE: programa una cita en un horario disponible y ese horario deja de ofrecerse para el mismo asesor', async ({ page, datos }) => {
    const fecha = fechaLaPaz(4);
    await page.goto('/visitas');

    const formulario = await abrirNuevaCita(page, datos, fecha);
    const selectorHora = formulario.getByRole('combobox', { name: /^Hora de inicio/ });
    await expect(selectorHora).toBeEnabled();
    const horario = await selectorHora.locator('option').nth(1).textContent();
    await selectorHora.selectOption({ index: 1 });
    await formulario.getByRole('button', { name: 'Crear cita' }).click();
    await expect(formulario).toBeHidden();

    await page.getByLabel(/^Buscar/).first().fill(fecha);
    await page.locator('form.barra-busqueda').getByRole('button', { name: 'Buscar' }).click();
    await expect(filaCon(page, datos.propiedades.paraVisita.codigo_publico_propiedad)).toHaveCount(1);

    const nuevoFormulario = await abrirNuevaCita(page, datos, fecha);
    await expect(nuevoFormulario.getByText('No hay otras citas activas ese dia', { exact: false })).toHaveCount(0);
    await expect(nuevoFormulario.getByRole('combobox', { name: /^Hora de inicio/ })).toBeEnabled();
    const opciones = await nuevoFormulario.getByRole('combobox', { name: /^Hora de inicio/ }).locator('option').allTextContents();
    expect(opciones).not.toContain(horario);
  });

  test('HU-17 POSITIVO: confirma y luego cancela una cita programada desde la tabla', async ({ page, datos }) => {
    const fecha = fechaLaPaz(6);
    await page.goto('/visitas');
    const formulario = await abrirNuevaCita(page, datos, fecha);
    await formulario.getByRole('combobox', { name: /^Hora de inicio/ }).selectOption({ index: 1 });
    await formulario.getByRole('button', { name: 'Crear cita' }).click();
    await expect(formulario).toBeHidden();
    await page.getByLabel(/^Buscar/).first().fill(fecha);
    await page.locator('form.barra-busqueda').getByRole('button', { name: 'Buscar' }).click();
    const fila = filaCon(page, datos.propiedades.paraVisita.codigo_publico_propiedad);

    await fila.getByRole('button', { name: 'Confirmar' }).click();
    await page.getByRole('dialog').getByRole('button').last().click();
    await expect(fila.getByText(/Confirmada/i)).toBeVisible();
    await fila.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByRole('dialog').getByRole('button').last().click();

    await page.reload();
    await page.getByLabel(/^Buscar/).first().fill(fecha);
    await page.locator('form.barra-busqueda').getByRole('combobox', { name: /^Mostrar/ }).selectOption('todos');
    await page.locator('form.barra-busqueda').getByRole('button', { name: 'Buscar' }).click();
    await expect(filaCon(page, datos.propiedades.paraVisita.codigo_publico_propiedad).getByText(/Cancelada/i)).toBeVisible();
  });

  test('HU-16 NEGATIVO: sin asesor ni propiedad asignados el selector de hora permanece deshabilitado', async ({ page }) => {
    await page.goto('/visitas');

    await page.getByRole('button', { name: 'Nueva cita' }).click();
    const formulario = dialogoCon(page, 'Nueva cita');

    await expect(formulario.getByRole('combobox', { name: /^Hora de inicio/ })).toBeDisabled();
  });

  test('HU-18 POSITIVO: el dashboard muestra la fecha operativa y las secciones de seguimiento del dia', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Visitas programadas para hoy' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lo que aun queda por atender hoy' })).toBeVisible();
  });

  test('REPORTES POSITIVO: el reporte de ventas muestra los indicadores principales', async ({ page }) => {
    await page.goto('/reportes');

    await expect(page.getByRole('heading', { name: 'Reportes', exact: true })).toBeVisible();
    for (const indicador of ['Ventas cobradas', 'Ganancia empresa', 'Comisiones asesores', 'Propiedades en pago']) {
      await expect(page.getByText(indicador).first()).toBeVisible();
    }
  });
});

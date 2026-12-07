import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { buscar, campo, dialogoCon, filaCon } from '../../soporte/paginas';

test.describe('HU-14 HU-15 Contratos y pagos desde la interfaz administrativa', () => {
  test.beforeEach(async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);
  });

  test('HU-14 POSITIVO: crea un contrato de venta al contado sobre una propiedad disponible y abre su cronograma', async ({ page, datos }) => {
    const propiedad = datos.propiedades.sinTelefono;
    await page.goto('/pagos');

    await page.getByRole('button', { name: 'Nuevo contrato' }).click();
    const formulario = dialogoCon(page, 'Nuevo contrato');
    await formulario.getByRole('button', { name: 'Asignar propiedad' }).click();
    const selectorPropiedad = dialogoCon(page, 'Asignar propiedad al contrato');
    await campo(selectorPropiedad, 'Buscar propiedad').fill(propiedad.codigo_publico_propiedad);
    await selectorPropiedad.getByRole('button', { name: 'Buscar' }).click();
    await selectorPropiedad.locator('article').filter({ hasText: propiedad.codigo_publico_propiedad }).getByRole('button', { name: 'Asignar' }).click();
    await formulario.getByRole('button', { name: 'Asignar cliente' }).click();
    const selectorCliente = dialogoCon(page, 'Asignar cliente al contrato');
    await campo(selectorCliente, 'Buscar cliente').fill(datos.clienteExistente.ci_cliente);
    await selectorCliente.getByRole('button', { name: 'Buscar' }).click();
    await selectorCliente.locator('article').filter({ hasText: datos.clienteExistente.ci_cliente }).getByRole('button', { name: 'Asignar' }).click();
    await campo(formulario, 'Precio de cierre').fill('29500');
    await formulario.getByRole('button', { name: 'Crear contrato' }).click();
    await expect(formulario).toBeHidden();

    const fila = filaCon(page, propiedad.codigo_publico_propiedad);
    await expect(fila).toBeVisible();
    await fila.getByRole('button').filter({ hasText: /cuotas|Ver|Pagos/i }).first().click();
    await expect(page).toHaveURL(/\/pagos\/[0-9a-f-]+$/);
    await expect(page.getByRole('button', { name: 'Pagar' })).toHaveCount(1);
    await expect(page.getByRole('heading', { name: `Pagos de ${propiedad.codigo_publico_propiedad}` })).toBeVisible();
  });

  test('HU-14 NEGATIVO: una propiedad que ya tiene contrato no aparece como disponible para un nuevo contrato', async ({ page, datos }) => {
    await page.goto('/pagos');

    await page.getByRole('button', { name: 'Nuevo contrato' }).click();
    await dialogoCon(page, 'Nuevo contrato').getByRole('button', { name: 'Asignar propiedad' }).click();
    const selector = dialogoCon(page, 'Asignar propiedad al contrato');
    await campo(selector, 'Buscar propiedad').fill(datos.propiedades.paraContrato.codigo_publico_propiedad);
    await selector.getByRole('button', { name: 'Buscar' }).click();

    await expect(selector.getByText('No se encontraron propiedades disponibles')).toBeVisible();
  });

  test('HU-15 POSITIVO: registra el pago de la cuota habilitada, cierra el contrato y lo reabre al anular el mismo dia', async ({ page, datos }) => {
    await page.goto(`/pagos/${datos.contratoVigente.id_contrato_operacion}`);
    const cuota = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Pagar' }) });

    await cuota.getByRole('button', { name: 'Pagar' }).click();
    const modalPago = dialogoCon(page, 'Registrar pago de cuota 1');
    await modalPago.getByRole('textbox', { name: /^Observaciones del pago/ }).fill('Pago E2E');
    await modalPago.getByRole('button', { name: 'Confirmar pago' }).click();
    await expect(modalPago).toBeHidden();

    await page.reload();
    const cuotaPagada = page.getByRole('row').filter({ hasText: 'Pago E2E' });
    await expect(cuotaPagada.getByText('Pagado')).toBeVisible();
    const codigo = datos.propiedades.paraContrato.codigo_publico_propiedad;
    await page.goto('/pagos');
    await buscar(page, codigo);
    await expect(filaCon(page, codigo).getByText('Cerrado')).toBeVisible();
    await page.goto(`/pagos/${datos.contratoVigente.id_contrato_operacion}`);

    await cuotaPagada.getByRole('button', { name: 'Anular' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Anular pago' }).click();
    await page.reload();
    await expect(page.getByRole('row').filter({ hasText: 'Pago E2E' }).getByText('Anulado', { exact: true })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'Pago E2E' }).getByRole('button', { name: 'Pagar' })).toBeVisible();
    await page.goto('/pagos');
    await buscar(page, codigo);
    await expect(filaCon(page, codigo).getByText('Vigente')).toBeVisible();
  });
});

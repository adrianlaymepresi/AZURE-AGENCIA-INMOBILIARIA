import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { buscar, campo, cerrarErrores, ciAleatorio, confirmar, dialogoCon, filaCon } from '../../soporte/paginas';

test.describe('HU-07 HU-08 Gestion de clientes y propietarios desde la interfaz', () => {
  test.beforeEach(async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);
  });

  test('HU-07 POSITIVO: registra un cliente desde el formulario y aparece normalizado tras recargar', async ({ page, datos }) => {
    const ci = ciAleatorio();
    await page.goto('/clientes');

    await page.getByRole('button', { name: 'Nuevo cliente' }).click();
    const formulario = dialogoCon(page, 'Nuevo cliente');
    await campo(formulario, 'CI cliente').fill(ci);
    await campo(formulario, 'Nombres').fill(`Cliente ${datos.marcador}`);
    await campo(formulario, 'Apellidos').fill('Nuevo Navegador');
    await formulario.getByRole('combobox', { name: /^Origen/ }).selectOption('web');
    await formulario.getByRole('button', { name: 'Crear cliente' }).click();
    await expect(formulario).toBeHidden();

    await page.reload();
    await buscar(page, ci, { campo: 'CI' });
    const fila = filaCon(page, `CLIENTE ${datos.marcador} NUEVO NAVEGADOR`);
    await expect(fila).toBeVisible();
    await expect(fila.getByText('Activo')).toBeVisible();
    await expect(fila.getByText('web')).toBeVisible();
  });

  test('HU-07 NEGATIVO: rechaza un CI de cliente duplicado mostrando el campo a corregir', async ({ page, datos }) => {
    await page.goto('/clientes');

    await page.getByRole('button', { name: 'Nuevo cliente' }).click();
    const formulario = dialogoCon(page, 'Nuevo cliente');
    await campo(formulario, 'CI cliente').fill(datos.clienteExistente.ci_cliente);
    await campo(formulario, 'Nombres').fill('Duplicado');
    await campo(formulario, 'Apellidos').fill('Prueba');
    await formulario.getByRole('button', { name: 'Crear cliente' }).click();

    const errores = dialogoCon(page, 'Corrige el formulario');
    await expect(errores.getByText('Ya existe un cliente con ese CI').first()).toBeVisible();
    await cerrarErrores(page);
    await expect(formulario).toBeVisible();
  });

  test('HU-07 POSITIVO: archiva un cliente, lo encuentra en archivados y lo reactiva', async ({ page, datos }) => {
    const ci = datos.clienteExistente.ci_cliente;
    await page.goto('/clientes');
    await buscar(page, ci, { campo: 'CI' });

    await filaCon(page, ci).or(filaCon(page, `CLIENTE ${datos.marcador}`)).first().getByRole('button', { name: 'Archivar' }).click();
    await confirmar(page, 'Archivar');
    await buscar(page, ci, { campo: 'CI', estado: 'Archivados' });
    const archivado = filaCon(page, `CLIENTE ${datos.marcador} QA EXISTENTE`);
    await expect(archivado.getByText('Archivado')).toBeVisible();
    await archivado.getByRole('button', { name: 'Reactivar' }).click();
    await confirmar(page, 'Reactivar');

    await buscar(page, ci, { campo: 'CI', estado: 'Activos' });
    await expect(filaCon(page, `CLIENTE ${datos.marcador} QA EXISTENTE`).getByText('Activo')).toBeVisible();
  });

  test('HU-07 NEGATIVO: no elimina un cliente con contrato vinculado y el registro permanece', async ({ page, datos }) => {
    await page.goto('/clientes');
    await buscar(page, datos.clienteExistente.ci_cliente, { campo: 'CI' });

    await filaCon(page, `CLIENTE ${datos.marcador}`).getByRole('button', { name: 'Eliminar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();

    await expect(page.getByText('No se puede eliminar el cliente porque tiene informacion vinculada')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
    await page.reload();
    await buscar(page, datos.clienteExistente.ci_cliente, { campo: 'CI' });
    await expect(filaCon(page, `CLIENTE ${datos.marcador}`)).toBeVisible();
  });

  test('HU-08 POSITIVO: registra y edita un propietario desde la interfaz', async ({ page, datos }) => {
    const ci = ciAleatorio();
    await page.goto('/propietarios');

    await page.getByRole('button', { name: 'Nuevo propietario' }).click();
    const formulario = dialogoCon(page, 'Nuevo propietario');
    await campo(formulario, 'CI propietario').fill(ci);
    await campo(formulario, 'Nombres').fill(`Propietario ${datos.marcador}`);
    await campo(formulario, 'Apellidos').fill('Interfaz');
    await formulario.getByRole('button', { name: 'Crear propietario' }).click();
    await expect(formulario).toBeHidden();

    await buscar(page, ci, { campo: 'CI' });
    await filaCon(page, `PROPIETARIO ${datos.marcador} INTERFAZ`).getByRole('button', { name: 'Editar' }).click();
    const edicion = dialogoCon(page, 'Editar propietario');
    await campo(edicion, 'Apellidos').fill('Editado');
    await edicion.getByRole('button', { name: 'Guardar propietario' }).click();
    await expect(edicion).toBeHidden();

    await page.reload();
    await buscar(page, ci, { campo: 'CI' });
    await expect(filaCon(page, `PROPIETARIO ${datos.marcador} EDITADO`)).toBeVisible();
  });

  test('HU-08 NEGATIVO: no elimina un propietario con propiedades vinculadas', async ({ page, datos }) => {
    const propietario = datos.propiedades.ventaCasa.propietario;
    await page.goto('/propietarios');
    await buscar(page, propietario.ci_propietario, { campo: 'CI' });

    await filaCon(page, `PROPIETARIO ${datos.marcador}`).getByRole('button', { name: 'Eliminar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click();

    await expect(page.getByText('No se puede eliminar el propietario porque tiene propiedades vinculadas')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
    await buscar(page, propietario.ci_propietario, { campo: 'CI' });
    await expect(filaCon(page, `PROPIETARIO ${datos.marcador}`)).toBeVisible();
  });
});

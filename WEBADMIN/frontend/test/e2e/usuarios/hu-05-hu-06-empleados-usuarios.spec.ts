import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { campo, cerrarErrores, ciAleatorio, dialogoCon, letrasAleatorias } from '../../soporte/paginas';

test.describe('HU-05 HU-06 Empleados y usuarios desde la interfaz', () => {
  test('HU-05 HU-06 POSITIVO: registra un empleado y el formulario de usuario lo asigna generando usuario y credencial inicial', async ({ page, datos }) => {
    const ci = ciAleatorio();
    const nombre = `Lucia ${datos.marcador}`;
    await iniciarSesionUi(page, datos.usuarios.broker);
    await page.goto('/empleados');

    await page.getByRole('button', { name: 'Nuevo empleado' }).click();
    const formularioEmpleado = dialogoCon(page, 'Nuevo empleado');
    await campo(formularioEmpleado, 'CI empleado').fill(ci);
    await campo(formularioEmpleado, 'Nombres').fill(nombre);
    await campo(formularioEmpleado, 'Apellidos').fill('Rojas');
    await campo(formularioEmpleado, 'Correo').fill(`lucia.${ci}@legacy-prime-qa.test`);
    await formularioEmpleado.getByRole('button', { name: 'Crear empleado' }).click();
    await expect(formularioEmpleado).toBeHidden();

    await page.goto('/usuarios');
    await page.getByRole('button', { name: 'Nuevo usuario' }).click();
    const formularioUsuario = dialogoCon(page, 'Nuevo usuario');
    await formularioUsuario.getByRole('button', { name: 'Buscar empleado' }).click();
    const selector = page.getByRole('dialog').last();
    await expect(selector.getByRole('heading', { name: 'Asignar empleado', exact: true })).toBeVisible();
    await campo(selector, 'Buscar empleado').fill(ci);
    await selector.getByRole('button', { name: 'Buscar' }).click();
    await selector.getByRole('button', { name: 'Asignar' }).first().click();
    const selectorRol = formularioUsuario.getByRole('combobox', { name: /^Rol/ });
    await expect(selectorRol).toBeEnabled();
    await expect(selectorRol.locator('option').first()).toHaveText('Selecciona un rol');
    await selectorRol.selectOption({ label: 'SECRETARIO' });
    await expect(campo(formularioUsuario, 'Usuario')).toHaveValue(`LUCIAROJAS${ci}`);
    await expect(campo(formularioUsuario, 'Contraseña inicial')).toHaveValue(`${ci}SECRETARIO`);
  });

  test('HU-05 NEGATIVO: rechaza un empleado con CI duplicado', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);
    await page.goto('/empleados');

    await page.getByRole('button', { name: 'Nuevo empleado' }).click();
    const formulario = dialogoCon(page, 'Nuevo empleado');
    await campo(formulario, 'CI empleado').fill(datos.usuarios.broker.ci_empleado);
    await campo(formulario, 'Nombres').fill(`Duplicado ${letrasAleatorias()}`);
    await campo(formulario, 'Apellidos').fill('Prueba');
    await campo(formulario, 'Correo').fill(`dup.${ciAleatorio()}@legacy-prime-qa.test`);
    await formulario.getByRole('button', { name: 'Crear empleado' }).click();

    await expect(dialogoCon(page, 'Corrige el formulario').getByText('Ya existe un empleado con ese CI').first()).toBeVisible();
    await cerrarErrores(page);
  });

  test('HU-06 NEGATIVO: la SECRETARIA consulta usuarios pero no ve la accion de crear usuarios', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);
    await page.goto('/usuarios');

    await expect(page.getByRole('heading', { name: 'Usuarios', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nuevo usuario' })).toHaveCount(0);
  });
});

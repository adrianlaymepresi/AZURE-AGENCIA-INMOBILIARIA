# Hallazgos de la ejecución BDD

## Persistencia de sesión y cierre del escenario

Al cancelar el cierre de sesión, el panel conserva sus solicitudes GET a la API. El primer acceso a la configuración crea el archivo `configuraciones/sistema.json` cuando falta. Una solicitud pendiente podía recrearlo después de la restauración, y el inventario detectaba una diferencia en `qa-configuraciones`. El dosificador QA ahora suspende la admisión de solicitudes y espera a que termine la respuesta del backend antes de restaurar el escenario. Conserva los manifiestos si la espera falla o la comparación detecta residuos.

En el runner gráfico de Chrome se seleccionó `02_persistencia_sesion.feature` dos veces seguidas. Pasaron los cuatro escenarios en las dos ejecuciones, incluido `HU02-03`. [Primera ejecución](reportes/chrome-grafico-hu02-1.json) · [Segunda ejecución](reportes/chrome-grafico-hu02-2.json).

## El formulario de usuarios propone una credencial que la API rechaza

**Esperado.** El bróker crea un usuario, el alta devuelve `201`, la cuenta queda vinculada al empleado y al rol seleccionados y la credencial permite iniciar sesión.

**Obtenido.** En `HU06-03`, con un empleado QA sin cuenta, el formulario generó la contraseña como CI más rol en mayúsculas. El campo `Contraseña inicial` es de solo lectura. La credencial para `SECRETARIO` carece de minúsculas y caracteres especiales. El DTO exige ambas clases y `POST /api/usuarios` devolvió `400` en Chrome a las 19:31:13, hora de La Paz. Los otros tres casos del feature pasaron en el runner gráfico. [Resultado de HU-06](reportes/chrome-grafico-hu06.json) · [Registro de la API QA](reportes/api-qa.ndjson).

Las semillas asignan contraseñas sintéticas que cumplen la política vigente y permiten comprobar otros flujos. El caso de alta conserva la expectativa de `201`, la comprobación del vínculo en QA y el inicio de sesión con la credencial ofrecida. Las dos comprobaciones posteriores requieren que el alta tenga éxito. Una corrección del sistema requiere que la credencial que ofrece el formulario cumpla la política y coincida con la que se protege y almacena.

## WEBADMIN deja promesas rechazadas sin manejar

| Escenario | Solicitud de prueba | HTTP esperado | Mensaje |
|---|---|---:|---|
| HU03-02 | `PATCH /api/auth/cambiar-contrasenia` | 400 | La contrasenia actual no es correcta |
| HU04-01 | `POST /api/roles` | 409 | Ya existe un rol con ese nombre |
| HU05-01 | `POST /api/empleados` | 409 | Ya existe un empleado con ese CI |
| HU05-05 | `POST /api/empleados` | 409 | Ya existe un empleado con ese correo |
| HU07-02 | `POST /api/clientes` | 409 | Ya existe un cliente con ese CI |
| HU08-02 | `POST /api/propietarios` | 409 | Ya existe un propietario con ese CI |
| HU11-02 | `PATCH /api/propiedades/{id}/detalle` | 400 | El numero de dormitorios no puede ser mayor al numero de ambientes |

El manejador `cy.on('uncaught:exception')` de cada uno de estos escenarios acepta una sola promesa rechazada con el mensaje exacto, tras observar la respuesta HTTP esperada para su solicitud real. La aserción verifica el mensaje visible en el diálogo. El escenario debe poder corregir un campo y cerrar el formulario con la sesión activa, sin recargar. Se comparan todas las filas QA mediante una huella, incluida la credencial protegida en el servidor. La limpieza verifica que se restaure el estado original. Cada excepción se registra aparte, con el resultado de sus comprobaciones. [Registro técnico](reportes/excepciones-frontend.ndjson) · [Cypress y Cucumber previos al ajuste](reportes/antes-ajuste-excepciones/cucumber.html).

En HU-03, `Encabezado.tsx` muestra el error y vuelve a lanzarlo. CA3 permanece parcial con el manejo controlado incumplido. El manejador de Cypress se limita a la ventana del envío y se desactiva al verificar el mensaje. [Eventos de Cypress](https://docs.cypress.io/api/cypress-api/catalog-of-events#To-catch-a-single-uncaught-exception).

## Una dirección histórica sin coordenadas interrumpe el listado

El esquema documental QA admite coordenadas nulas. Si una dirección existente carece de ellas, WEBADMIN intenta formatearlas con `toFixed()` y el listado lanza `Cannot read properties of null (reading 'toFixed')`. Se esperaba poder consultar el registro y seguir trabajando con el resto del listado. La llamada está en `TablaDirecciones.tsx`. El caso específico usa el fixture nulo y las pruebas de alta trabajan con el conjunto de direcciones completas.

`HU06-03` y `HU09-04` conservan sus expectativas y llevan `@hallazgo_conocido`. El filtro habitual se aplica también al runner gráfico. `npm run bdd:hallazgos` permite reproducir ambos casos y genera reportes por separado. [Evidencia de los hallazgos](reportes/hallazgos/cucumber.html).

## Seguimiento de la auditoría anterior

| Defecto | Estado de la comprobación BDD |
|---|---|
| D-01, contratos operativos concurrentes | La invariante de HU-14 reprodujo dos respuestas `201` para la misma propiedad, donde esperaba `201` y `409`. `pagos.service.ts` consulta la unicidad antes de crear el contrato en otra operación. |
| D-02, cruces de agenda concurrentes | La invariante de HU-16 reprodujo dos respuestas `201` para el mismo asesor y horario, donde esperaba `201` y `409`. `visitas.service.ts` comprueba el cruce antes de guardar. |
| D-03, parámetro booleano | Reproducido sobre la copia compilada del DTO. `plainToInstance(PaginacionQueryDto, { soloActivos: 'false' }).soloActivos` devolvió `true`. Se esperaba `false`. La comprobación fue aislada y no forma parte del conteo de Cypress. |

D-01 y D-02 se contrastaron con las dos pruebas de integración existentes sobre Supabase QA. El reporte complementario está en [invariantes-qa.json](reportes/invariantes-qa.json). La auditoría posterior registró cero residuos. Estas pruebas de integración no se incluyen en los resultados de Cypress.

RF-06 enumera cuatro roles y dice que son los únicos. HU-04 pide que el administrador pueda crear otros roles operativos. El caso de HU-04 sigue el criterio de alta y desactiva después el rol temporal que creó.

## Entorno de ejecución

Se mantuvo la espera de hidratación del formulario de acceso, que evita que Next.js reciba un envío HTML prematuro. El flujo de cambio de contraseña acepta la confirmación de la interfaz y verifica el nuevo inicio de sesión con una cuenta sintética.

Cypress 16.4.0 permite cambiar de feature en Chrome 158. El lanzador asigna un perfil local a `PRUEBAS-BDD` y crea copias nuevas desde los servicios originales antes de cada ejecución. [Notas de Cypress](https://docs.cypress.io/app/references/changelog#1630) · [Ubicación del perfil de Cypress](https://docs.cypress.io/app/references/advanced-installation#cypress-app-data-location-on-each-operating-system).

La pasada preliminar con el código restaurado ejecutó 109 escenarios en 30 features. Registró ocho fallos del sistema y siete de automatización. En HU01-04, la espera del evento `load` agotó su tiempo tras la redirección. HU05-05 necesitaba que la semilla devolviera el correo del empleado. Cinco escenarios encontraron un bloqueo `EPERM` al reemplazar el diario temporal. La navegación de HU01-04 se verifica ahora con la solicitud a la ruta protegida y el nuevo documento del navegador. Las escrituras de manifiestos reintentan los bloqueos transitorios manteniendo el reemplazo atómico. [Resumen preliminar](reportes/validacion-preliminar-restaurado/resumen.json) · [Cucumber preliminar](reportes/validacion-preliminar-restaurado/cucumber.html).

En la pasada anterior a este ajuste, HU01-04 y los cinco escenarios afectados por `EPERM` aprobaron. Con el correo de QA disponible, HU05-05 llegó a la API y reprodujo el rechazo sin manejar descrito arriba. Esa pasada conservó los nueve fallos. [Resumen archivado](reportes/antes-ajuste-excepciones/resumen.json) · [Auditoría actual de QA](reportes/auditoria-qa.json).

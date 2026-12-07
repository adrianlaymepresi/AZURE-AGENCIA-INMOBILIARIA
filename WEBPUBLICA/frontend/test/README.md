# Regresión de continuidad pública

Desde `WEBPUBLICA/frontend`, con dependencias instaladas:

```powershell
npm.cmd run test:publico
```

La prueba inicia una API ficticia local y Next con Webpack en puertos libres. Se usa Webpack en esta prueba para evitar el fallo de carga CSS observado con el servidor de desarrollo Turbopack del entorno; el comando habitual de desarrollo y el build del proyecto conservan su configuración. No requiere backend ni Supabase y no utiliza datos reales. Verifica las respuestas HTTP y el HTML renderizado: rutas con datos, caída de conexión, HTTP 503, respuesta inválida/incompleta, lista vacía, 404 real, conservación de filtros, tipo de cambio ausente, tiempo de espera y recuperación. Para los 404 se comprueba el estado HTTP y la presencia de la página not-found en la respuesta; en desarrollo Next puede enviarla dentro del payload RSC que hidrata el navegador.

Si la rama SCRUM-53 está integrada, también comprueba el límite de tres tarjetas, la conversión de precios y el aislamiento de los fallos de equipo/catálogo. Esas dos comprobaciones se omiten cuando el componente de vista previa aún no está presente.

El script detiene los servidores que crea. Necesita permiso para ejecutar Node y sus procesos hijos. Evitar ejecutar otra instancia de Next sobre el mismo frontend mientras corre la prueba, porque comparten `.next`.

Estas comprobaciones no sustituyen la revisión visual ni la interacción con teclado en un navegador. Ejecutar también `npm.cmd run lint` y `npm.cmd run build` antes de publicar.

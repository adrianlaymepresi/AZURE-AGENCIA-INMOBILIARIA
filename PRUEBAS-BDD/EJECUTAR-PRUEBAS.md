# Ejecutar las pruebas BDD de Legacy Prime

Necesitas Node.js 24, las dependencias de WEBADMIN/backend, WEBADMIN/frontend y WEBPUBLICA/frontend ya instaladas, y Docker Desktop con el motor Linux en ejecución. Los siguientes comandos funcionan desde PowerShell y Git Bash, partiendo de la raíz del repositorio.

```sh
cd PRUEBAS-BDD
npm ci --ignore-scripts
npm run bdd:instalar-binario
npm run bdd:qa:iniciar
npm run bdd:verificar
npm run bdd:abrir
```

En Cypress elige **E2E Testing**, **Chrome** y el archivo `.feature`. Los 30 archivos se pueden ejecutar individualmente. Mantén abierta la terminal del lanzador hasta cerrar Cypress. Para la evaluación sin interfaz gráfica, usa una de estas opciones desde `PRUEBAS-BDD`.

```sh
npm run bdd:admin -- 01
npm run bdd:publica -- 23
npm run bdd:admin
npm run bdd:publica
npm run bdd:todo
npm run bdd:auditar
```

La batería habitual ejecuta 109 escenarios. El filtro `not @hallazgo_conocido` también se aplica en la interfaz gráfica. HU-06 y HU-09 conservan los otros escenarios de cada feature. Para reproducir los dos hallazgos conocidos desde PowerShell, cierra Cypress y ejecuta lo siguiente.

```powershell
$env:BDD_NAVEGADOR = 'chrome'
npm run bdd:hallazgos
npm run bdd:auditar
```

También puedes reproducir uno con `npm run bdd:hallazgos -- 06` o `npm run bdd:hallazgos -- 09`. El comando conserva las aserciones originales y sale con código 1 mientras se reproduzca alguno de los fallos. Sus reportes van a `reportes/hallazgos/`. Las excepciones de frontend reconocidas durante la batería habitual quedan en `reportes/excepciones-frontend.ndjson`.

El argumento opcional selecciona el feature por su prefijo numérico. Ejecuta una instancia a la vez para que los escenarios tengan uso exclusivo del ambiente QA. La API recibe tráfico a través del puerto 3101 y el proceso NestJS de la suite usa internamente 3111. WEBADMIN y WEBPUBLICA usan 3100 y 3102. Supabase QA escucha en 55421 y Postgres en 55422. El lanzador comprueba la disponibilidad de los puertos, prepara copias del código sin `.env` en `.runtime` y configura su conexión local. El proxy dosifica el tráfico sin cambiar los límites de la API.

Puedes pasar varios números en un único argumento, por ejemplo `npm run bdd:todo -- "03,06,25"`. En PowerShell, configura Chrome para ejecuciones por consola con `$env:BDD_NAVEGADOR = 'chrome'`. Cypress 16.4.0 usa un perfil de ejecución en `.cache/perfil`. Cada arranque genera las tres copias de los servicios en un directorio nuevo de `.runtime` a partir del código del repositorio. WEBPUBLICA se compila en modo de producción para comprobar la respuesta SSR de las rutas inexistentes.

Si algún escenario falla, el comando termina con código 1 y conserva los resultados. Consulta `HALLAZGOS-BDD.md` para los defectos reproducidos. Las pruebas de mapa verifican controles, marcadores, coordenadas y navegación con el entorno local. La disponibilidad de teselas externas queda fuera de esa comprobación.

Cada escenario crea cuentas y registros sintéticos con un marcador propio. El `Before` prepara los datos. El `After` pausa el tráfico QA y espera a que la API termine sus solicitudes pendientes antes de restaurar el estado, incluidos los objetos de configuración. El lanzador vuelve a verificar la limpieza al cerrar. Si se interrumpió el proceso, conserva `.qa` e inicia Docker antes de recuperar los datos.

```sh
npm run bdd:qa:iniciar
npm run bdd:limpiar
npm run bdd:auditar
```

Mantén `.qa` fuera del repositorio y de cualquier evidencia compartida. Contiene los manifiestos de recuperación y datos privados temporales del QA. Los resultados de Cypress y Cucumber están en `reportes/`, junto con JUnit, el resumen JSON, capturas de fallos y las verificaciones de limpieza. `bdd:verificar` valida los pasos sin abrir el navegador. `bdd:auditar` inspecciona directamente las tablas y los cuatro buckets QA para identificar residuos.

El inventario y los scripts de recuperación son exclusivos de Supabase local. Usa el lanzador documentado para activar las guardias de ejecución. Si falla una comprobación, conserva los manifiestos y revisa los registros de `reportes/` antes de volver a ejecutar la suite.

Comando	                |  ¿Qué hace?
npm run bdd:qa:iniciar	|  Inicia la base de datos Supabase QA mediante Docker.
npm run bdd:abrir	    |  Prepara el backend y los frontends QA, y abre la interfaz gráfica de Cypress.
npx cypress open	    |  Solamente abre Cypress, sin preparar el ambiente QA.
npm run bdd:todo	    |  Ejecuta automáticamente los 30 features.

--------------------------------------------------------------------------

PASO 1: Abrir Docker Desktop y comprobar que su motor esté funcionando.

PASO 2: Abrir VS Code con el proyecto integrador [ProyectoIntegradorAgenciaInmobiliaria]

PASO 3: Abrir una terminal desde la raíz y ejecutar:

- OPCION A

cd PRUEBAS-BDD

npm run bdd:qa:iniciar

npm run bdd:abrir

PASO 6: Dentro de Cypress, seleccionar:
- E2E Testing.
- Chrome.
- Start E2E Testing.
- 01_inicio_sesion.feature.
y asi ir seleccionando en orden ascendente

- OPCION B

cd PRUEBAS-BDD
npm run bdd:qa:iniciar
npm run bdd:todo
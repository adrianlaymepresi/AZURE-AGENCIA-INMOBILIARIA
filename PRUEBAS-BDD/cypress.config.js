const { defineConfig } = require('cypress');
const fs = require('node:fs');
const createBundler = require('@bahmutov/cypress-esbuild-preprocessor');
const { addCucumberPreprocessorPlugin } = require('@badeball/cypress-cucumber-preprocessor');
const { createEsbuildPlugin } = require('@badeball/cypress-cucumber-preprocessor/esbuild');
const qa = require('./scripts/qa.cjs');

async function limpiarEscenario() {
  await qa.trafico('pausar');
  return qa.limpiar();
}

module.exports = defineConfig({
  video: false,
  screenshotOnRunFailure: true,
  trashAssetsBeforeRuns: false,
  screenshotsFolder: 'reportes/capturas',
  downloadsFolder: 'reportes/descargas',
  defaultCommandTimeout: 15000,
  pageLoadTimeout: 120000,
  viewportWidth: 1440,
  viewportHeight: 1000,
  retries: 0,
  reporter: 'junit',
  reporterOptions: { mochaFile: 'reportes/junit-[hash].xml', toConsole: false },
  e2e: {
    baseUrl: 'http://localhost:3100',
    specPattern: 'cypress/e2e/features/*.feature',
    supportFile: 'cypress/support/e2e.js',
    async setupNodeEvents(on, config) {
      const hallazgos = process.env.BDD_HALLAZGOS === '1';
      config.expose.tags = hallazgos ? '@hallazgo_conocido' : 'not @hallazgo_conocido';
      if (hallazgos) {
        fs.mkdirSync('reportes/hallazgos', { recursive: true });
        Object.assign(config.expose, {
          jsonOutput: 'reportes/hallazgos/cucumber.json',
          htmlOutput: 'reportes/hallazgos/cucumber.html',
          messagesOutput: 'reportes/hallazgos/cucumber.ndjson',
        });
        config.screenshotsFolder = 'reportes/hallazgos/capturas';
        config.reporterOptions.mochaFile = 'reportes/hallazgos/junit-[hash].xml';
      }
      await addCucumberPreprocessorPlugin(on, config);
      on('file:preprocessor', createBundler({ plugins: [createEsbuildPlugin(config)] }));
      on('task', {
        'qa:preparar': async opciones => {
          await qa.trafico('pausar');
          await qa.dosificar();
          const datos = await qa.preparar(opciones);
          await qa.trafico('reanudar');
          return datos;
        },
        'qa:limpiar': limpiarEscenario,
        'qa:integridad': () => qa.integridad(),
        'qa:huellaRegistros': () => qa.huellaRegistros(),
        'qa:cerrarRechazo': async evidencia => {
          let limpieza;
          try {
            limpieza = await limpiarEscenario();
            return limpieza;
          } finally {
            fs.appendFileSync('reportes/excepciones-frontend.ndjson', JSON.stringify({
              fecha: new Date().toISOString(), ...evidencia, limpieza: limpieza?.integridad ?? 'NO VERIFICADA',
            }) + '\n');
          }
        },
        'qa:objeto': objeto => qa.objeto(objeto),
        'qa:visita': dias => qa.prepararVisita(dias ?? 6),
      });
      return config;
    },
  },
});

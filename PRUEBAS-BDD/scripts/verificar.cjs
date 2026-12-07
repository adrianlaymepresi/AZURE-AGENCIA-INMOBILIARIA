'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Parser, AstBuilder, GherkinClassicTokenMatcher, compile } = require('@cucumber/gherkin');
const { IdGenerator } = require('@cucumber/messages');
const { CucumberExpression, ParameterTypeRegistry } = require('@cucumber/cucumber-expressions');
const raiz = path.resolve(__dirname, '..');
const definiciones = [];
const registrar = expresion => definiciones.push(new CucumberExpression(expresion, new ParameterTypeRegistry()));
const fuente = fs.readFileSync(path.join(raiz, 'cypress/e2e/step-definitions/testing.cy.js'), 'utf8');
vm.runInNewContext(fuente, {
  afterEach() {},
  require: nombre => {
    if (nombre !== '@badeball/cypress-cucumber-preprocessor') throw new Error(`Importación no prevista: ${nombre}`);
    return { Given: registrar, When: registrar, Then: registrar, Before() {}, After() {} };
  },
});
const directorio = path.join(raiz, 'cypress/e2e/features');
const archivos = fs.readdirSync(directorio).filter(f => f.endsWith('.feature')).sort();
const resultados = [];
const errores = [];
const hallazgos = [];
for (const archivo of archivos) {
  const texto = fs.readFileSync(path.join(directorio, archivo), 'utf8');
  const nuevoId = IdGenerator.incrementing();
  const documento = new Parser(new AstBuilder(nuevoId), new GherkinClassicTokenMatcher()).parse(texto);
  const escenarios = compile(documento, archivo, nuevoId);
  hallazgos.push(...escenarios.filter(e => e.tags.some(t => t.name === '@hallazgo_conocido')).map(e => e.name.split(' ')[0]));
  for (const escenario of escenarios) for (const paso of escenario.steps) {
    const cantidad = definiciones.filter(d => d.match(paso.text)).length;
    if (cantidad !== 1) errores.push({ archivo, escenario: escenario.name, paso: paso.text, coincidencias: cantidad });
  }
  resultados.push({ archivo, escenarios: escenarios.length, tipos: escenarios.map(e => e.tags.map(t => t.name).filter(t => ['@positivo','@negativo','@alternativo'].includes(t))[0]) });
}
if (archivos.length !== 30) errores.push('Se requieren exactamente 30 features');
if (hallazgos.join(',') !== 'HU06-03,HU09-04') errores.push('La etiqueta de hallazgo solo corresponde a HU06-03 y HU09-04');
if (fs.readdirSync(path.join(raiz,'cypress/e2e/step-definitions')).filter(f=>f.endsWith('.js')).length !== 1) errores.push('Debe existir un único archivo de pasos');
const informe = { fecha: new Date().toISOString(), features: archivos.length, escenarios: resultados.reduce((s,r)=>s+r.escenarios,0), definiciones: definiciones.length, errores, resultados, alcance: 'Validación estática Gherkin y correspondencia única de pasos; NO es ejecución funcional' };
fs.writeFileSync(path.join(raiz, 'reportes/verificacion.json'), JSON.stringify(informe, null, 2));
console.log(JSON.stringify({ features: informe.features, escenarios: informe.escenarios, funcionales: informe.escenarios - hallazgos.length, hallazgos, definiciones: informe.definiciones, errores }, null, 2));
process.exitCode = errores.length ? 1 : 0;

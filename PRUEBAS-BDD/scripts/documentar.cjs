'use strict';
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const leerJson = archivo => JSON.parse(fs.readFileSync(path.join(raiz, archivo), 'utf8'));
const informe = leerJson('reportes/resumen.json');
const indice = leerJson('cypress/fixtures/indice.json');
const conocidos = indice.filter(caso => caso.hallazgoConocido);
const seleccionados = indice.filter(caso => !caso.hallazgoConocido);
const titulosEjecutados = (informe.features ?? []).flatMap(feature => feature.casos.map(caso => caso.titulo));
if (informe.features?.length !== 30 || informe.total !== seleccionados.length ||
    conocidos.some(caso => titulosEjecutados.some(titulo => titulo.startsWith(`${caso.id} `)))) {
  throw new Error('La matriz y el informe requieren el resumen de los 30 features completos');
}
const informeHallazgos = fs.existsSync(path.join(raiz, 'reportes/hallazgos/resumen.json')) ? leerJson('reportes/hallazgos/resumen.json') : null;
const resultadosGraficos = ['03', '06', '09'].map(numero => `reportes/chrome-ajuste-hu${numero}.json`)
  .filter(archivo => fs.existsSync(path.join(raiz, archivo)))
  .map(archivo => {
    const resultado = leerJson(archivo);
    return `[HU-${resultado.spec.split('/').at(-1).slice(0, 2)}, ${resultado.stats.passed} aprobados](${archivo})`;
  });
const archivoExcepciones = path.join(raiz, 'reportes/excepciones-frontend.ndjson');
const inicioEjecucion = Date.parse(informe.inicio);
const excepciones = fs.existsSync(archivoExcepciones)
  ? fs.readFileSync(archivoExcepciones, 'utf8').split('\n').filter(Boolean).map(linea => JSON.parse(linea))
    .filter(evento => Date.parse(evento.fecha) >= inicioEjecucion && Date.parse(evento.fecha) <= inicioEjecucion + informe.tiempoTotalMs && evento.excepciones > 0)
  : [];
const idsExcepciones = new Set(excepciones.map(evento => evento.escenario));
const historias = fs.readFileSync(path.resolve(raiz, '../WEBADMIN/HISTORIAS-USUARIO-SISTEMA-GENERAL.md'), 'utf8');
const auditoria = fs.existsSync(path.join(raiz, 'reportes/auditoria-qa.json')) ? leerJson('reportes/auditoria-qa.json') : null;
const tiempoHastaAuditoria = auditoria ? Date.parse(auditoria.fecha) - Date.parse(informe.inicio) : 0;
const invariantes = fs.existsSync(path.join(raiz, 'reportes/invariantes-qa.json')) ? leerJson('reportes/invariantes-qa.json') : null;
const normalizar = s => s.trim().replace(/\s+/g, ' ');
const celda = s => normalizar(String(s)).replace(/\|/g, '\\|');
const seg = ms => `${(ms / 1000).toLocaleString('es-BO', { maximumFractionDigits: 1 })} s`;
const resultados = new Map((informe.features ?? []).map(f => [f.archivo, f]));
const estados = { passed: 'Aprobado', failed: 'Fallido', skipped: 'Bloqueado', pending: 'Pendiente' };
// Un escenario puede comprobar varios criterios. Los parciales se enumeran explícitamente.
const criteriosAdicionales = {
  'HU04-04': [3], 'HU05-04': [4], 'HU07-03': [4], 'HU08-05': [5], 'HU10-04': [3], 'HU12-01': [1], 'HU13-05': [3, 5], 'HU15-02': [5], 'HU22-01': [2],
  'HU23-01': [2], 'HU23-03': [4], 'HU24-01': [2, 3], 'HU25-01': [1], 'HU26-04': [5], 'HU27-01': [1], 'HU28-03': [1],
};
const parciales = {
  'HU-01': { 3: 'Contraseña incorrecta. Faltan usuario inexistente e inactivo.', 4: 'Se comprueba la protección de una ruta sin sesión. Las restricciones por rol se comprueban en HU-04 a HU-06.' },
  'HU-02': { 1: 'Recarga de página. Falta cerrar y volver a abrir el navegador.', 2: 'Se elimina la cookie de acceso para ejercitar la renovación. Falta caducar el JWT con reloj controlado.' },
  'HU-03': { 1: 'Se comprueba identidad y ausencia de credenciales en pantalla. Faltan todos los campos del perfil.', 3: `Se comprueba el rechazo funcional para una contraseña actual incorrecta.${idsExcepciones.has('HU03-02') ? ' El manejo controlado está incumplido por la promesa rechazada sin manejar.' : ''} Falta nueva contraseña débil.` },
  'HU-04': { 1: 'Creación y búsqueda. Falta verificar la disponibilidad del nuevo rol en el selector de usuarios.' },
  'HU-09': { 1: 'El registro manual se prueba en el criterio 4. Falta usar esa dirección nueva desde el selector de propiedades.' },
  'HU-10': { 1: 'El alta desde una propiedad base comprueba propietario, dirección y colocador. Falta comprobar el captador.' },
  'HU-11': { 2: 'Faltan variantes de cantidades negativas y superficies.' },
  'HU-14': { 2: 'Disponibilidad secuencial en el selector. Falta evaluar la concurrencia.' },
  'HU-16': { 1: 'Falta completar el flujo con cliente registrado. El alta anónima se prueba por separado.' },
  'HU-19': { 4: 'Se prueba cero. Faltan los demás límites del rango.' },
  'HU-22': { 2: 'Se comprueba la visibilidad de la tarjeta. HU-27 cubre el acceso al perfil.' },
  'HU-24': { 3: 'Se combinan precio, dormitorios y piscina. Faltan pruebas individuales de superficie y ubicación.' },
  'HU-25': { 4: 'Se comprueba la navegación al detalle. Falta inspeccionar la información previa al detalle.' },
  'HU-26': { 2: 'Se comprueba la ampliación. Falta comprobar el orden completo de la galería.' },
  'HU-29': { 1: 'Catálogo. Faltan aserciones equivalentes en mapa y detalle.' },
  'HU-30': { 3: 'Se comprueba la apertura del menú. Falta navegar por todas las secciones desde el menú.' },
};
const motivosPendientes = {
  'HU-02': 'La suite no prepara una sesión cuya renovación también haya vencido.',
  'HU-06': 'Falta verificar la variante desde la interfaz. El alta con credencial propuesta tiene el defecto D-05.',
  'HU-09': 'Falta repetir el alta desde el formulario con la dirección ya registrada como precondición.',
  'HU-10': 'La suite verifica el código al cambiar la operación. Faltan variantes de alta inicial y de asignación de asesores.',
  'HU-11': 'Faltan datos de prueba para esta variante de cantidades o ubicación interna.',
  'HU-14': 'Faltan variantes de modalidad y cronograma sobre contratos de prueba.',
  'HU-16': 'Falta un flujo de UI que ejercite el cruce secuencial. Las solicitudes simultáneas se comprobaron aparte.',
  'HU-17': 'Faltan precondiciones de estado y hora para la transición indicada.',
  'HU-18': 'No se prepararon citas confirmadas de días anteriores para esta variante.',
  'HU-19': 'Falta una prueba de lectura con el archivo de configuración ausente como precondición explícita.',
  'HU-20': 'Faltan datos suficientes para paginar y una comprobación del contenido copiado o exportado.',
  'HU-21': 'Falta preparar una sección del equipo sin miembros visibles.',
  'HU-26': 'Falta una comprobación explícita del mapa de ubicación de la propiedad.',
  'HU-27': 'Falta un asesor activo con la combinación de contacto o propiedades de esta variante.',
  'HU-29': 'Falta iniciar la vista pública con la configuración deliberadamente ausente.',
  'HU-30': 'Falta comprobar esa distribución en las vistas y tamaños especificados.',
};
function estadoCaso(caso) {
  if (caso.hallazgoConocido) return 'Hallazgo conocido excluido';
  const casos = resultados.get(caso.archivo)?.casos || [];
  const candidato = casos.find(c => c.titulo === `${caso.id} ${caso.titulo}`)
    || (caso.ejemplo ? casos.filter(c => c.titulo.startsWith(caso.id))[caso.ejemplos.indexOf(caso.ejemplo)] : casos.find(c => c.titulo.startsWith(caso.id)));
  return estados[candidato?.estado] || 'No ejecutado';
}
const criteriosCaso = caso => caso.id === 'HU09-04' ? [] : [...new Set([caso.criterio, ...(criteriosAdicionales[caso.id] || [])])];
const lineas = ['# Matriz de trazabilidad BDD', '', 'Cada CA corresponde a la posición del criterio en la historia original. El estado proviene del último resumen funcional. Un escenario aprobado con una excepción técnica registrada conserva su resultado funcional. La evaluación del manejo del error aparece en el criterio correspondiente.', '', '| Historia y criterio | Escenario | Tipo | Resultado esperado en la prueba | Ejecución |', '|---|---|---|---|---|'];
for (const caso of indice) {
  let enResultado = false;
  const esperado = caso.pasos.split('\n').flatMap(paso => {
    if (/^(Given|When) /.test(paso)) enResultado = false;
    if (paso.startsWith('Then ')) enResultado = true;
    return enResultado ? [paso.replace(/^(Then|And|But) /, '')] : [];
  }).join(' / ');
  const criterios = criteriosCaso(caso);
  const tecnica = idsExcepciones.has(caso.id) ? ' · excepción técnica registrada' : '';
  lineas.push(`| ${caso.hu} ${criterios.length ? `CA ${criterios.join(', ')}` : 'compatibilidad'} | [${caso.id} ${celda(caso.titulo)}](cypress/e2e/features/${caso.archivo}) | ${caso.tipo} | ${celda(esperado)} | ${estadoCaso(caso)}${tecnica} |`);
}
lineas.push('', '## Criterios con fallos, hallazgos, parciales o pendientes', '', '| Historia | CA | Resultado o alcance restante |', '|---|---:|---|');
const cobertura = { aprobados: 0, parciales: 0, conFallos: 0, conHallazgos: 0, pendientes: 0 };
for (const coincidencia of historias.matchAll(/^## (HU-\d+)\. ([^\r\n]+)\r?\n([\s\S]*?)(?=^## HU-|$(?![\s\S]))/gm)) {
  const [, hu,, contenido] = coincidencia;
  if (Number(hu.slice(3)) > 30) break;
  const criterios = [...contenido.matchAll(/^  THEN (.+)/gm)].map(m => m[1]);
  const escenarios = indice.filter(caso => caso.hu === hu);
  criterios.forEach((criterio, i) => {
    const n = i+1;
    const nota = parciales[hu]?.[n];
    const relacionados = escenarios.filter(caso => criteriosCaso(caso).includes(n));
    const fallidos = [...new Set(relacionados.filter(caso => estadoCaso(caso) === 'Fallido').map(caso => caso.id))];
    const hallazgos = relacionados.filter(caso => caso.hallazgoConocido).map(caso => caso.id);
    if (fallidos.length) {
      cobertura.conFallos++;
      lineas.push(`| ${hu} | ${n} | Falló ${fallidos.join(', ')}. ${celda(criterio)}${nota ? ` ${celda(nota)}` : ''} |`);
    }
    else if (hallazgos.length) {
      cobertura.conHallazgos++;
      lineas.push(`| ${hu} | ${n} | Hallazgo conocido excluido. ${hallazgos.join(', ')} conserva la expectativa ${celda(criterio)} El alta sigue pendiente de solución. |`);
    }
    else if (!relacionados.some(caso => estadoCaso(caso) === 'Aprobado')) {
      cobertura.pendientes++;
      const motivo = motivosPendientes[hu] || 'La batería no incluye un escenario independiente para esta variante.';
      lineas.push(`| ${hu} | ${n} | Pendiente. ${celda(criterio)} Motivo. ${celda(motivo)} |`);
    }
    else if (nota) { cobertura.parciales++; lineas.push(`| ${hu} | ${n} | Parcial. ${celda(nota)} |`); }
    else cobertura.aprobados++;
  });
}
fs.writeFileSync(path.join(raiz, 'MATRIZ-TRAZABILIDAD-BDD.md'), lineas.join('\n') + '\n');
const tipos = Object.fromEntries(['positivo','negativo','alternativo'].map(tipo => [tipo, indice.filter(c => c.tipo === tipo).length]));
const tiposSeleccionados = Object.fromEntries(Object.keys(tipos).map(tipo => [tipo, seleccionados.filter(c => c.tipo === tipo).length]));
const resumen = [
  '# Resultados BDD de Legacy Prime', '',
  `El proyecto contiene **${resultados.size} features** para HU-01 a HU-30 y **${indice.length} escenarios**. La batería habitual selecciona **${seleccionados.length}**. Incluye ${tiposSeleccionados.positivo} positivos, ${tiposSeleccionados.negativo} negativos y ${tiposSeleccionados.alternativo} alternativos. Se excluyen ${conocidos.length} hallazgos conocidos (${conocidos.map(caso => caso.id).join(' y ')}).`, '',
  `La última ejecución completa registró **${informe.aprobados} aprobados**, **${informe.fallidos} fallidos**, ${informe.pendientes} pendientes y ${informe.omitidos} omitidos. Tiempo de pruebas ${seg(informe.duracionCypressMs)}. Tiempo desde el arranque hasta el resultado de Cypress ${seg(informe.tiempoTotalMs)}.${tiempoHastaAuditoria >= informe.tiempoTotalMs ? ` Tiempo hasta la auditoría posterior ${seg(tiempoHastaAuditoria)}.` : ''}`, '',
  `La matriz registra ${cobertura.aprobados} criterios aprobados, ${cobertura.parciales} parciales, ${cobertura.conFallos} con fallos funcionales, ${cobertura.conHallazgos} con un hallazgo excluido y ${cobertura.pendientes} pendientes.`, '',
  `Gherkin se ejecutó con Cypress ${informe.versionCypress} y el preprocesador Cucumber 28.0.1 en Windows con Node 24. Se utilizó ${informe.navegador} ${informe.versionNavegador}. Los servicios adicionales usan Supabase QA local y datos sintéticos. Las copias QA se crearon a partir del código original restaurado.`, '',
  'La ejecución previa al ajuste registró 102 aprobados y 9 fallidos sobre 111 escenarios. [Evidencia archivada](reportes/antes-ajuste-excepciones/resumen.json).', '',
  `La batería registró ${excepciones.length} escenarios con excepciones de frontend conocidas. El registro técnico contiene método, ruta, respuesta esperada y observada, estado de la interfaz, persistencia y limpieza. [Registro técnico](reportes/excepciones-frontend.ndjson).`, '',
  ...(resultadosGraficos.length ? [`Resultados del runner gráfico de Chrome. ${resultadosGraficos.join(' · ')}.`, ''] : []),
  ...(informeHallazgos ? [`El comando independiente ejecutó ${informeHallazgos.total} escenarios y registró ${informeHallazgos.fallidos} fallos. [Reporte independiente](reportes/hallazgos/resumen.json).`, ''] : []),
  '## Resultado por historia', '', '| Feature | Aprobados | Fallidos | Pendientes u omitidos | Tiempo |', '|---|---:|---:|---:|---:|',
];
for (const [archivo, r] of resultados) {
  const contar = estado => r.casos.filter(c => c.estado === estado).length;
  resumen.push(`| ${archivo} | ${contar('passed')} | ${contar('failed')} | ${contar('pending')+contar('skipped')} | ${seg(r.duracionMs || 0)} |`);
}
resumen.push('', '## Integridad del entorno QA', '', auditoria
  ? `La auditoría encontró ${auditoria.residuos} registros residuales, ${auditoria.objetosRestantes} objetos y ${auditoria.manifiestos.length} manifiestos de recuperación. Los roles base pertenecen a la infraestructura QA.`
  : 'La auditoría posterior al cierre está pendiente.', '',
  '## Evidencias', '',
  'Ver `reportes/resumen.json`, `reportes/cucumber.json`, `reportes/cucumber.html`, los informes `reportes/junit-*.xml`, `reportes/capturas/` y `reportes/auditoria-qa.json`.', '',
  'Los defectos y las limitaciones de la ejecución se documentan en `HALLAZGOS-BDD.md`.', '');
if (invariantes) resumen.push(`La auditoría inicial ejecutó ${invariantes.numTotalTests} invariantes de concurrencia sobre Supabase QA y fallaron ${invariantes.numFailedTests}. El resultado histórico se conserva en \`reportes/invariantes-qa.json\` y queda fuera del conteo de Cypress.`, '');
fs.writeFileSync(path.join(raiz, 'INFORME-RESULTADOS-BDD.md'), resumen.join('\n'));
console.log(JSON.stringify({ tipos, tiposSeleccionados, cobertura, excepciones: excepciones.length }, null, 2));

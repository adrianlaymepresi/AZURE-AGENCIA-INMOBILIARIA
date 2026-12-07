# Resultados BDD de Legacy Prime

El proyecto contiene **30 features** para HU-01 a HU-30 y **111 escenarios ejecutables**. Hay 56 positivos, 39 negativos y 16 alternativos.

La última ejecución completa registró **102 aprobados**, **9 fallidos**, 0 pendientes y 0 omitidos. Tiempo de pruebas 614,1 s. Tiempo desde el arranque hasta el resultado de Cypress 676,7 s. Tiempo hasta la auditoría posterior 680,4 s.

La matriz registra 82 criterios aprobados, 17 con comprobaciones parciales, 7 con al menos un escenario fallido y 35 pendientes.

Gherkin se ejecutó con Cypress 16.4.0 y el preprocesador Cucumber 28.0.1 en Windows con Node 24. Se utilizó chrome 158.0.8127.37. Los servicios adicionales usan Supabase QA local y datos sintéticos. Las copias QA se crearon a partir del código original restaurado.

La ejecución inicial registró 92 aprobados y 8 fallidos sobre 100 escenarios. Sus reportes se conservan en `reportes/antes-correcciones/`.

En modo gráfico de Chrome se verificaron los 30 features visibles y se ejecutaron dos veces HU-02 y una vez HU-06. Las dos ejecuciones de HU-02 terminaron con 4 de 4 aprobados. HU-06 terminó con 3 aprobados y 1 fallido. Las evidencias están en `reportes/chrome-grafico-hu02-1.json`, `reportes/chrome-grafico-hu02-2.json` y `reportes/chrome-grafico-hu06.json`.

## Resultado por historia

| Feature | Aprobados | Fallidos | Pendientes u omitidos | Tiempo |
|---|---:|---:|---:|---:|
| 01_inicio_sesion.feature | 6 | 0 | 0 | 13,8 s |
| 02_persistencia_sesion.feature | 4 | 0 | 0 | 11,8 s |
| 03_perfil.feature | 3 | 1 | 0 | 43 s |
| 04_roles.feature | 3 | 1 | 0 | 14,6 s |
| 05_empleados.feature | 4 | 2 | 0 | 56,2 s |
| 06_usuarios.feature | 3 | 1 | 0 | 15,3 s |
| 07_clientes.feature | 3 | 1 | 0 | 49,5 s |
| 08_propietarios.feature | 4 | 1 | 0 | 52,6 s |
| 09_direcciones.feature | 3 | 1 | 0 | 17,6 s |
| 10_propiedades.feature | 4 | 0 | 0 | 45,4 s |
| 11_detalle_propiedad.feature | 1 | 1 | 0 | 10 s |
| 12_imagenes.feature | 6 | 0 | 0 | 48,2 s |
| 13_documentos.feature | 5 | 0 | 0 | 53,5 s |
| 14_contratos.feature | 4 | 0 | 0 | 19,1 s |
| 15_pagos.feature | 4 | 0 | 0 | 37,2 s |
| 16_programacion_visitas.feature | 3 | 0 | 0 | 17,3 s |
| 17_estados_visitas.feature | 2 | 0 | 0 | 11 s |
| 18_dashboard.feature | 3 | 0 | 0 | 8,7 s |
| 19_tipo_cambio.feature | 2 | 0 | 0 | 28,7 s |
| 20_busquedas_filtros.feature | 2 | 0 | 0 | 10,7 s |
| 21_inicio_publico.feature | 3 | 0 | 0 | 5,7 s |
| 22_equipo_visible.feature | 3 | 0 | 0 | 4,7 s |
| 23_catalogo.feature | 3 | 0 | 0 | 4,6 s |
| 24_filtros.feature | 3 | 0 | 0 | 5,9 s |
| 25_mapa.feature | 3 | 0 | 0 | 4,5 s |
| 26_detalle_publico.feature | 5 | 0 | 0 | 6,4 s |
| 27_perfil_asesor.feature | 3 | 0 | 0 | 4,3 s |
| 28_whatsapp.feature | 3 | 0 | 0 | 4,4 s |
| 29_precios_tipo_cambio.feature | 3 | 0 | 0 | 4,2 s |
| 30_responsive.feature | 4 | 0 | 0 | 5,3 s |

## Integridad del entorno QA

La auditoría encontró 0 registros residuales, 0 objetos y 0 manifiestos de recuperación. Los roles base pertenecen a la infraestructura QA.

## Evidencias

Ver `reportes/resumen.json`, `reportes/cucumber.json`, `reportes/cucumber.html`, los informes `reportes/junit-*.xml`, `reportes/capturas/` y `reportes/auditoria-qa.json`.

Los defectos y las limitaciones de la ejecución se documentan en `HALLAZGOS-BDD.md`.

La auditoría inicial ejecutó 2 invariantes de concurrencia sobre Supabase QA y fallaron 2. El resultado histórico se conserva en `reportes/invariantes-qa.json` y queda fuera del conteo de Cypress.

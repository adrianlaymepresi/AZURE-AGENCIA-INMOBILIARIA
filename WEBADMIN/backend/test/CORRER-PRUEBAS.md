# Pruebas del backend (NestJS) — LEGACY PRIME

Todos los comandos se ejecutan desde `WEBADMIN/backend`. Fueron comprobados en Windows 11 con Git Bash, Node 24.11.1 y npm 11.19.0. En Ubuntu son idénticos.

```bash
cd WEBADMIN/backend
npm ci
```

## 1. Qué necesita cada categoría

| Categoría | Script | Configuración | Casos ejecutados | Necesita Supabase QA local |
|---|---|---|---:|---|
| Unitarias | `npm run test:unitarias` (igual que `npm test`) | `test/jest-unitarias.json` | 556 | No |
| Integración de servicios | `npm run test:integracion` | `test/jest-integracion.json` | 67 | No |
| Integración con persistencia real | `npm run test:integracion:real` | `test/jest-integracion-real.json` | 164 | **Sí** |
| Invariantes de concurrencia | `npm run test:invariantes` | `test/jest-invariantes.json` | 2 (fallan por los defectos D-01 y D-02) | **Sí** |
| E2E de API (Supertest) | `npm run test:e2e` | `test/jest-e2e.json` | 77 | No |
| Funcionales | `npm run test:funcionales` | `test/jest-funcionales.json` | 20 | No |
| No funcionales | `npm run test:no-funcionales` | `test/jest-no-funcionales.json` | 24 | No |
| Todas las anteriores salvo invariantes | `npm run test:ci` | encadena las seis configuraciones | 908 | **Sí** |
| Cobertura consolidada | `npm run test:cobertura` | `test/jest-cobertura.json` | 908 en una sola ejecución | **Sí** |
| Cobertura solo de unitarias | `npm run test:cobertura:unitarias` | `test/jest-unitarias.json` | 556 | No |

Las pruebas que no usan Supabase QA emplean un cliente Supabase falso (`test/soporte/supabase-falso.ts`) o repositorios simulados, y secretos JWT ficticios. **Ninguna prueba lee el `.env` del backend**: las que levantan `AppModule` cambian el directorio de trabajo a una carpeta temporal sin `.env` antes de importarlo.

`test:invariantes` está fuera de `test:ci` a propósito. Sus dos pruebas documentan defectos de concurrencia aún abiertos (contrato duplicado y cruce de agenda). Si se incluyeran, el pipeline quedaría rojo hasta que se corrija el código productivo. Cuando D-01 y D-02 estén corregidos, añádelas al final de `test:ci`.

## 2. Supabase QA local (integración real, invariantes, cobertura y Playwright)

Requisitos: Docker Desktop (Windows) o Docker Engine (Ubuntu) en ejecución. El CLI de Supabase **3.4.0** ya está como devDependency, así que no hace falta instalarlo aparte.

```bash
npm run qa:supabase:iniciar    # primera vez: descarga imágenes; aplica el esquema de test/soporte/supabase-qa/supabase/migrations
npm run qa:supabase:estado     # verifica destino local, esquema y buckets qa-*; no imprime claves
npm run qa:supabase:detener    # detiene y borra los contenedores QA (--no-backup)
npm run qa:limpiar             # borra solo residuos sintéticos QA (correos @legacy-prime-qa.test, prefijos QA)
```

- Puertos: API 55421, PostgreSQL 55422, shadow 55420. No coinciden con los puertos por defecto de Supabase (54321/54322), así que otro proyecto local del usuario puede seguir funcionando a la vez.
- Proyecto `legacy-prime-qa`. Buckets: `qa-imagenes-propiedades`, `qa-imagenes-usuarios`, `qa-documentos-propiedades` (privado) y `qa-configuraciones` (privado).
- La URL y la clave se obtienen automáticamente con `supabase status`. También se pueden pasar con `QA_SUPABASE_URL` y `QA_SUPABASE_SECRET_KEY`.
- **Guardias de seguridad** (`test/soporte/qa/entorno-qa.cjs`): si el host no es local, se aborta salvo que se declaren a la vez `QA_SUPABASE_PERMITIR_EXTERNO=true` y `QA_SUPABASE_HOST_PERMITIDO=<host exacto>`. También se aborta si la URL coincide con la del `.env` operativo o si la clave coincide con alguna credencial operativa. **Nunca uses el proyecto de producción.**
- Cada prueba crea sus datos con identificador de ejecución y los elimina en `afterAll`/`finally`. `qa:limpiar` es solo un recurso de emergencia tras una ejecución interrumpida.

## 3. Ejecutar por categoría

```bash
npm run test:unitarias
npm run test:integracion
npm run test:integracion:real        # requiere Supabase QA
npm run test:invariantes             # requiere Supabase QA; hoy falla (defectos documentados)
npm run test:e2e
npm run test:funcionales
npm run test:no-funcionales
npm run test:ci                      # requiere Supabase QA; exit 0 esperado
```

## 4. Ejecutar por carpeta, módulo, archivo o escenario

Patrón general: `npx jest --config <configuración> <ruta o patrón> [-t "<texto del caso>"]`. También funciona con el script: `npm run <script> -- <ruta>`.

```bash
# Carpeta o módulo
npx jest --config test/jest-unitarias.json test/unitarias/pagos
npm run test:unitarias -- test/unitarias/auth
npx jest --config test/jest-integracion.json test/integracion/servicios/visitas
npx jest --config test/jest-integracion-real.json test/integracion/persistencia/contratos-pagos
npx jest --config test/jest-e2e.json test/e2e/api/usuarios
npx jest --config test/jest-e2e.json test/e2e/salud

# Archivo concreto
npx jest --config test/jest-unitarias.json test/unitarias/visitas/hu-16-cruce-agenda.unit.spec.ts
npx jest --config test/jest-funcionales.json test/funcionales/regresion/hu-15-pagos.regresion.spec.ts
npx jest --config test/jest-no-funcionales.json test/no-funcionales/seguridad/hu-01-hu-31-seguridad-autenticacion.spec.ts

# Escenario o historia de usuario (busca en describe + título del caso)
npx jest --config test/jest-unitarias.json -t "HU-15"
npx jest --config test/jest-integracion-real.json test/integracion/persistencia/auth -t "HU-01"

# Una invariante concreta
npx jest --config test/jest-invariantes.json test/integracion/invariantes/hu-14-contrato-unico-concurrencia.invariante.spec.ts
```

Carpetas disponibles:

- `test/unitarias/`: `app`, `archivos`, `auth`, `comun`, `contratos`, `direcciones`, `dto`, `movil`, `pagos`, `propiedades`, `publico`, `repositorios`, `seguridad`, `usuarios`, `visitas`.
- `test/integracion/servicios/`: `archivos`, `auth`, `contratos-pagos`, `movil`, `propiedades`, `publico`, `usuarios`, `visitas`.
- `test/integracion/persistencia/`: `archivos`, `auth`, `clientes-propietarios`, `consultas`, `contratos-pagos`, `movil`, `propiedades`, `publico`, `usuarios`, `visitas`.
- `test/integracion/invariantes/`: 2 archivos.
- `test/e2e/api/`: `archivos`, `auth`, `contratos-pagos`, `movil`, `propiedades`, `publico`, `usuarios`, `visitas`. `test/e2e/salud/`: AppModule completo con Helmet, CORS, guards y Throttler.
- `test/funcionales/`: `aceptacion-funcional`, `humo`, `interfaz-api`, `regresion`, `sanidad`, `sistema`.
- `test/no-funcionales/`: `carga`, `compatibilidad`, `conformidad`, `estres`, `instalacion-ejecucion`, `localizacion`, `recuperacion`, `rendimiento`, `seguridad`, `usabilidad-api`, `volumen`. Las de carga, estrés y rendimiento son micropruebas sobre servicios simulados: **no** son pruebas de carga reales.

## 5. Cobertura

```bash
npm run test:cobertura              # consolidada: unitarias + integración + persistencia + e2e + funcionales + no funcionales
npm run test:cobertura:unitarias    # solo unitarias, sin Supabase QA
```

Los reportes quedan en `coverage/consolidada/` (HTML en `coverage/consolidada/index.html`, además de `lcov.info`, `coverage-final.json` y `coverage-summary.json`) o en `coverage/` (solo unitarias). La cobertura consolidada sale de **una única ejecución** de Jest; no es un promedio de varias ejecuciones. La carpeta `coverage/` está en `.gitignore`.

Último resultado verificado: sentencias 99.64 %, ramas 91.85 %, funciones 99.66 % y líneas 99.62 %. Solo unitarias: 76.5 / 80.89 / 77.77 / 77.14 %.

## 6. Diagnóstico

```bash
npx jest --config test/jest-unitarias.json --verbose            # lista cada caso
npx jest --config test/jest-integracion-real.json --runInBand --detectOpenHandles
npx jest --config test/jest-e2e.json --listTests                  # archivos que entrarían
```

- `Configuracion QA incompleta` o `[QA bloqueado]`: Supabase QA no está iniciado, o el destino no es local. Ejecuta `npm run qa:supabase:iniciar` y luego `npm run qa:supabase:estado`.
- Docker detenido: `supabase start` falla al conectar con el daemon. Inicia Docker y repite.
- Timeouts en la primera ejecución: las configuraciones de persistencia usan `testTimeout` de 30 s y `--runInBand`. Si el equipo está muy cargado, repite la ejecución antes de investigar.

## 7. En CI (GitHub Actions, Ubuntu): pasos validados localmente, workflow no creado

```bash
cd WEBADMIN/backend
npm ci
npm run qa:supabase:iniciar
npm run qa:supabase:estado
npm run test:ci
npm run test:cobertura
npm run qa:supabase:detener
```

`ubuntu-latest` trae Docker, que es lo que necesita `supabase start`. No pases secretos de producción al job: los secretos JWT de las pruebas se generan en cada ejecución y la clave de Supabase QA la entrega el propio CLI local. Ejecución secuencial recomendada: persistencia, invariantes y Playwright comparten la misma instancia QA.

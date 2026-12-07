# Pruebas de la aplicación móvil (Flutter)

Los comandos se ejecutan desde `MOVIL/app_agencia_movil`. Se comprobaron con Flutter 3.47.5 y Dart 3.13.4 (stable) en Windows 11.

```bash
flutter pub get
flutter test                                                              # 5 casos
flutter test test/features/visitas/domain/reglas_asistencia_test.dart    # 4 casos de reglas de asistencia (HU-44)
flutter test test/widget_test.dart                                        # 1 humo de arranque
flutter test --plain-name "limite de asistencia"                          # por nombre de caso
flutter analyze
```

Estas pruebas no necesitan dispositivo, backend ni Supabase. **Alcance real:** cuatro casos verifican las reglas de dominio de asistencia (ventana y recordatorios) y uno es una prueba de humo de que la aplicación carga. No existen pruebas de `integration_test` en Android. Login, persistencia segura, GPS, cámara, rutas y permisos no se prueban de forma nativa.

La API que consume la app (login, perfil, agenda, disponibilidad, asistencia y propiedades móviles) sí está cubierta en el backend:

- `WEBADMIN/backend/test/integracion/persistencia/movil` (24 casos con Supabase QA real).
- `WEBADMIN/backend/test/e2e/api/movil` y `test/e2e/api/auth/hu-31-login-movil.e2e-spec.ts`.

Ver `WEBADMIN/backend/test/CORRER-PRUEBAS.md`.

**Aviso:** `flutter pub get` y `flutter test` pueden reescribir `pubspec.lock` (metadatos de resolución) y el SDK puede tocar `analysis_options.yaml`. Si después de ejecutarlas `git status` muestra esos archivos modificados y no hiciste cambios intencionales, restáuralos con:

```bash
git restore pubspec.lock analysis_options.yaml
```

En CI (Ubuntu): `subosito/flutter-action` u otra instalación con la versión de Flutter fijada, y luego `flutter pub get --enforce-lockfile`, `flutter analyze` y `flutter test`. Workflow no creado.

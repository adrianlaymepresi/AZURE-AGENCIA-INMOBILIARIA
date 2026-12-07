CELULAR ADRIAN:

cd MOVIL/app_agencia_movil

VERIFICAR DEVICES

flutter devices

CARGAR APK

flutter run -d RFCT41BB0MF --dart-define=API_BASE_URL=https://legacy-prime-backend.onrender.com/api

GENERAR EL APK PARA PRODUCCION CON EL BACKEND YA DESPLEGADO

flutter build apk --release --dart-define=API_BASE_URL=https://legacy-prime-backend.onrender.com/api

RUTA DEL APK GENERADO: MOVIL\app_agencia_movil\build\app\outputs\flutter-apk\app-release.apk

LA APK ESTA EN ESTARIA DIRECCION: 

MOVIL/app_agencia_movil/build/app/outputs/flutter-apk/app-release.apk
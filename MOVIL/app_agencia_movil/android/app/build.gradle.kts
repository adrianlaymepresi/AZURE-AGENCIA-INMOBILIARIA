import java.io.File
import java.util.Properties

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

fun cargarPropiedadesDesdeArchivo(archivo: File): Properties {
    val propiedades = Properties()
    if (archivo.exists()) {
        archivo.inputStream().use { propiedades.load(it) }
    }
    return propiedades
}

android {
    namespace = "com.example.app_agencia_movil"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.example.app_agencia_movil"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName

        val localProperties = cargarPropiedadesDesdeArchivo(rootProject.file("local.properties"))
        val raizProyecto = rootProject.projectDir.parentFile.parentFile.parentFile
        val webadminFrontendEnv = cargarPropiedadesDesdeArchivo(
            raizProyecto.resolve("WEBADMIN/frontend/.env")
        )
        val backendEnv = cargarPropiedadesDesdeArchivo(
            raizProyecto.resolve("WEBADMIN/backend/.env")
        )
        val googleMapsApiKey = localProperties.getProperty("GOOGLE_MAPS_API_KEY")
            ?: localProperties.getProperty("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY")
            ?: System.getenv("GOOGLE_MAPS_API_KEY")
            ?: System.getenv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY")
            ?: webadminFrontendEnv.getProperty("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY")
            ?: backendEnv.getProperty("GOOGLE_MAPS_API_KEY")
            ?: ""
        manifestPlaceholders["GOOGLE_MAPS_API_KEY"] = googleMapsApiKey
    }

    buildTypes {
        release {
            // TODO: Add your own signing config for the release build.
            // Signing with the debug keys for now, so `flutter run --release` works.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.0.3")
}

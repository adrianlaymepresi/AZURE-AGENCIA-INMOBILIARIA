class AppConfig {
  const AppConfig._();

  static const String _apiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static const Duration requestTimeout = Duration(seconds: 20);
  static const String mapTileUrlTemplate =
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  static const String mapUserAgentPackageName = 'com.example.app_agencia_movil';
  static const String routingDrivingBaseUrl = 'https://router.project-osrm.org';
  static const String routingWalkingBaseUrl =
      'https://routing.openstreetmap.de/routed-foot';
  static const double attendanceRadiusMeters = 125;

  static bool get isApiBaseUrlConfigured => _apiBaseUrl.trim().isNotEmpty;

  static String get apiBaseUrl {
    final value = _apiBaseUrl.trim();

    if (value.isEmpty) {
      throw StateError('API_BASE_URL no fue configurada.');
    }

    return value.endsWith('/') ? value.substring(0, value.length - 1) : value;
  }
}

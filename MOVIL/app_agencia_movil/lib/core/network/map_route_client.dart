import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

import '../config/app_config.dart';
import 'api_exception.dart';

class MapRoute {
  const MapRoute({
    required this.points,
    required this.distanceMeters,
    required this.durationSeconds,
  });

  final List<LatLng> points;
  final double distanceMeters;
  final double durationSeconds;
}

class MapRouteClient {
  MapRouteClient({http.Client? httpClient})
      : _httpClient = httpClient ?? http.Client();

  final http.Client _httpClient;

  Future<MapRoute> getRoute({
    required String profile,
    required LatLng origin,
    required LatLng destination,
  }) async {
    final baseUrl = profile == 'foot'
        ? AppConfig.routingWalkingBaseUrl
        : AppConfig.routingDrivingBaseUrl;
    final coordinates =
        '${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}';
    final uri = Uri.parse(
      '$baseUrl/route/v1/$profile/$coordinates',
    ).replace(
      queryParameters: const {
        'overview': 'full',
        'geometries': 'geojson',
        'alternatives': 'false',
        'steps': 'false',
      },
    );

    try {
      final response = await _httpClient
          .get(uri)
          .timeout(const Duration(seconds: 18));
      final jsonMap = jsonDecode(response.body) as Map<String, dynamic>;

      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(message: 'No se pudo calcular la ruta.');
      }

      final routes = jsonMap['routes'] is List ? jsonMap['routes'] as List : [];
      if (routes.isEmpty || routes.first is! Map<String, dynamic>) {
        throw ApiException(message: 'No se encontro una ruta disponible.');
      }

      final route = routes.first as Map<String, dynamic>;
      final geometry = route['geometry'] is Map<String, dynamic>
          ? route['geometry'] as Map<String, dynamic>
          : <String, dynamic>{};
      final coordinatesList =
          geometry['coordinates'] is List ? geometry['coordinates'] as List : [];
      final points = coordinatesList
          .whereType<List>()
          .where((item) => item.length >= 2)
          .map(
            (item) => LatLng(
              double.parse(item[1].toString()),
              double.parse(item[0].toString()),
            ),
          )
          .toList();

      if (points.isEmpty) {
        throw ApiException(message: 'La ruta no tiene puntos para dibujar.');
      }

      return MapRoute(
        points: points,
        distanceMeters:
            double.tryParse(route['distance']?.toString() ?? '') ?? 0,
        durationSeconds:
            double.tryParse(route['duration']?.toString() ?? '') ?? 0,
      );
    } on TimeoutException {
      throw ApiException(
        message: 'El calculo de ruta tardo demasiado. Intenta nuevamente.',
      );
    } on SocketException {
      throw ApiException(
        message: 'No se pudo conectar al servicio gratuito de rutas.',
      );
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(message: 'Ocurrio un error al calcular la ruta.');
    }
  }
}

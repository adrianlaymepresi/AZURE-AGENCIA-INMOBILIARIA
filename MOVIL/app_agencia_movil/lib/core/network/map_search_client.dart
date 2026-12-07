import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

import '../config/app_config.dart';
import 'api_exception.dart';

class MapSearchResult {
  const MapSearchResult({
    required this.label,
    required this.point,
  });

  final String label;
  final LatLng point;
}

class MapSearchClient {
  MapSearchClient({http.Client? httpClient})
      : _httpClient = httpClient ?? http.Client();

  final http.Client _httpClient;

  Future<MapSearchResult> searchOrigin(String query) async {
    final normalizedQuery = _normalizeQuery(query);
    if (normalizedQuery.isEmpty) {
      throw ApiException(message: 'Ingresa una referencia para buscar origen.');
    }

    final uri = Uri.https(
      'nominatim.openstreetmap.org',
      '/search',
      {
        'q': normalizedQuery,
        'format': 'jsonv2',
        'limit': '1',
        'countrycodes': 'bo',
        'addressdetails': '1',
      },
    );

    try {
      final response = await _httpClient.get(
        uri,
        headers: const {
          HttpHeaders.userAgentHeader: AppConfig.mapUserAgentPackageName,
        },
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(message: 'No se pudo buscar el origen.');
      }

      final items = jsonDecode(response.body) as List<dynamic>;
      if (items.isEmpty || items.first is! Map<String, dynamic>) {
        throw ApiException(
          message: 'No se encontro una ubicacion para ese origen.',
        );
      }

      final item = items.first as Map<String, dynamic>;
      final latitude = double.tryParse(item['lat']?.toString() ?? '');
      final longitude = double.tryParse(item['lon']?.toString() ?? '');

      if (latitude == null || longitude == null) {
        throw ApiException(message: 'El origen encontrado no tiene coordenadas.');
      }

      return MapSearchResult(
        label: item['display_name']?.toString() ?? normalizedQuery,
        point: LatLng(latitude, longitude),
      );
    } on TimeoutException {
      throw ApiException(message: 'La busqueda del origen tardo demasiado.');
    } on SocketException {
      throw ApiException(
        message: 'No se pudo conectar al buscador gratuito de mapas.',
      );
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(message: 'Ocurrio un error al buscar el origen.');
    }
  }

  String _normalizeQuery(String query) {
    final value = query.trim();
    if (value.isEmpty) {
      return '';
    }

    final lower = value.toLowerCase();
    final hasBolivia = lower.contains('bolivia') || lower.contains('bo,');
    final hasKnownCity = lower.contains('sucre') ||
        lower.contains('la paz') ||
        lower.contains('cochabamba') ||
        lower.contains('santa cruz') ||
        lower.contains('oruro') ||
        lower.contains('potosi') ||
        lower.contains('tarija') ||
        lower.contains('trinidad') ||
        lower.contains('cobija');

    if (hasBolivia || hasKnownCity) {
      return hasBolivia ? value : '$value, Bolivia';
    }

    return '$value, Sucre, Bolivia';
  }
}

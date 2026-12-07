import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../config/app_config.dart';
import '../storage/secure_storage_service.dart';
import 'api_exception.dart';
import 'api_response.dart';
import 'endpoints.dart';

class ApiClient {
  ApiClient({
    required SecureStorageService secureStorageService,
    http.Client? httpClient,
    Future<void> Function()? onSessionExpired,
  })  : _secureStorageService = secureStorageService,
        _httpClient = httpClient ?? http.Client(),
        _onSessionExpired = onSessionExpired;

  final SecureStorageService _secureStorageService;
  final http.Client _httpClient;
  final Future<void> Function()? _onSessionExpired;
  Future<bool>? _refreshTokenRequest;

  Future<ApiResponse<dynamic>> get(
    String endpoint, {
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) {
    return _request(
      'GET',
      endpoint,
      queryParameters: queryParameters,
      authenticated: authenticated,
    );
  }

  Future<ApiResponse<dynamic>> post(
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) {
    return _request(
      'POST',
      endpoint,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
    );
  }

  Future<ApiResponse<dynamic>> put(
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) {
    return _request(
      'PUT',
      endpoint,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
    );
  }

  Future<ApiResponse<dynamic>> patch(
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) {
    return _request(
      'PATCH',
      endpoint,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
    );
  }

  Future<ApiResponse<dynamic>> delete(
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) {
    return _request(
      'DELETE',
      endpoint,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
    );
  }

  Future<ApiResponse<dynamic>> patchMultipart(
    String endpoint, {
    required String fileField,
    required String filePath,
    required String fileName,
    String mimeType = 'image/jpeg',
    bool authenticated = true,
  }) async {
    try {
      var response = await _sendMultipartRequest(
        endpoint,
        fileField: fileField,
        filePath: filePath,
        fileName: fileName,
        mimeType: mimeType,
        authenticated: authenticated,
      );

      if (_shouldRefresh(response, endpoint, authenticated)) {
        final refreshed = await _refreshTokens();

        if (refreshed) {
          response = await _sendMultipartRequest(
            endpoint,
            fileField: fileField,
            filePath: filePath,
            fileName: fileName,
            mimeType: mimeType,
            authenticated: authenticated,
          );
        } else {
          await _handleExpiredSession();
        }
      }

      return _handleResponse(response);
    } on TimeoutException {
      throw ApiException(
        message:
            'La solicitud tardo demasiado. Revisa tu conexion y el estado del backend.',
      );
    } on SocketException {
      throw ApiException(
        message:
            'No se pudo conectar con el backend. Verifica la IP, el puerto y tu red Wi-Fi.',
      );
    } on FormatException {
      throw ApiException(
        message:
            'La respuesta del backend no tiene un formato valido para la app movil.',
      );
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        message: 'Ocurrio un error inesperado al enviar el archivo.',
      );
    }
  }

  Future<ApiResponse<dynamic>> _request(
    String method,
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    required bool authenticated,
  }) async {
    try {
      var response = await _sendJsonRequest(
        method,
        endpoint,
        body: body,
        queryParameters: queryParameters,
        authenticated: authenticated,
      );

      if (_shouldRefresh(response, endpoint, authenticated)) {
        final refreshed = await _refreshTokens();

        if (refreshed) {
          response = await _sendJsonRequest(
            method,
            endpoint,
            body: body,
            queryParameters: queryParameters,
            authenticated: authenticated,
          );
        } else {
          await _handleExpiredSession();
        }
      }

      return _handleResponse(response);
    } on TimeoutException {
      throw ApiException(
        message:
            'La solicitud tardo demasiado. Revisa tu conexion y el estado del backend.',
      );
    } on SocketException {
      throw ApiException(
        message:
            'No se pudo conectar con el backend. Verifica la IP, el puerto y tu red Wi-Fi.',
      );
    } on FormatException {
      throw ApiException(
        message:
            'La respuesta del backend no tiene un formato valido para la app movil.',
      );
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        message: 'Ocurrio un error inesperado al consumir la API.',
      );
    }
  }

  Future<http.Response> _sendJsonRequest(
    String method,
    String endpoint, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    required bool authenticated,
  }) async {
    final uri = _buildUri(endpoint, queryParameters);
    final request = http.Request(method, uri);
    request.headers.addAll(await _buildHeaders(authenticated));

    if (body != null) {
      request.body = jsonEncode(body);
    }

    final streamedResponse = await _httpClient
        .send(request)
        .timeout(AppConfig.requestTimeout);

    return http.Response.fromStream(streamedResponse);
  }

  Future<http.Response> _sendMultipartRequest(
    String endpoint, {
    required String fileField,
    required String filePath,
    required String fileName,
    required String mimeType,
    required bool authenticated,
  }) async {
    final uri = _buildUri(endpoint, null);
    final request = http.MultipartRequest('PATCH', uri);
    request.headers.addAll(await _buildHeadersForMultipart(authenticated));
    request.files.add(
      await http.MultipartFile.fromPath(
        fileField,
        filePath,
        filename: fileName,
        contentType: _parseMediaType(mimeType),
      ),
    );

    final streamedResponse = await _httpClient
        .send(request)
        .timeout(AppConfig.requestTimeout);

    return http.Response.fromStream(streamedResponse);
  }

  Uri _buildUri(String endpoint, Map<String, dynamic>? queryParameters) {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}$endpoint');

    if (queryParameters == null || queryParameters.isEmpty) {
      return uri;
    }

    return uri.replace(
      queryParameters: {
        ...uri.queryParameters,
        ...queryParameters.map(
          (key, value) => MapEntry(key, value.toString()),
        ),
      },
    );
  }

  Future<Map<String, String>> _buildHeaders(bool authenticated) async {
    final headers = <String, String>{
      HttpHeaders.acceptHeader: 'application/json',
      HttpHeaders.contentTypeHeader: 'application/json',
    };

    if (!authenticated) {
      return headers;
    }

    final token = await _secureStorageService.readAccessToken();

    if (token != null && token.isNotEmpty) {
      headers[HttpHeaders.authorizationHeader] = 'Bearer $token';
    }

    return headers;
  }

  Future<Map<String, String>> _buildHeadersForMultipart(
    bool authenticated,
  ) async {
    final headers = <String, String>{
      HttpHeaders.acceptHeader: 'application/json',
    };

    if (!authenticated) {
      return headers;
    }

    final token = await _secureStorageService.readAccessToken();

    if (token != null && token.isNotEmpty) {
      headers[HttpHeaders.authorizationHeader] = 'Bearer $token';
    }

    return headers;
  }

  bool _shouldRefresh(
    http.Response response,
    String endpoint,
    bool authenticated,
  ) {
    if (!authenticated || response.statusCode != HttpStatus.unauthorized) {
      return false;
    }

    return endpoint != Endpoints.authMobileLogin &&
        endpoint != Endpoints.authMobileRefresh;
  }

  Future<bool> _refreshTokens() {
    final request = _refreshTokenRequest;

    if (request != null) {
      return request;
    }

    final newRequest = _refreshTokensInternal().whenComplete(() {
      _refreshTokenRequest = null;
    });
    _refreshTokenRequest = newRequest;

    return newRequest;
  }

  Future<bool> _refreshTokensInternal() async {
    try {
      final refreshToken = await _secureStorageService.readRefreshToken();

      if (refreshToken == null || refreshToken.isEmpty) {
        return false;
      }

      final response = await _sendJsonRequest(
        'POST',
        Endpoints.authMobileRefresh,
        authenticated: false,
        body: {
          'token_refresco': refreshToken,
        },
      );

      if (response.statusCode < 200 || response.statusCode >= 300) {
        return false;
      }

      final apiResponse = _parseApiResponse(response);

      if (!apiResponse.success || apiResponse.data is! Map<String, dynamic>) {
        return false;
      }

      final data = apiResponse.data as Map<String, dynamic>;
      final accessToken = data['token_acceso']?.toString() ?? '';
      final newRefreshToken =
          data['token_refresco']?.toString() ?? refreshToken;

      if (accessToken.isEmpty || newRefreshToken.isEmpty) {
        return false;
      }

      await _secureStorageService.saveAuthTokens(
        accessToken: accessToken,
        refreshToken: newRefreshToken,
      );

      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _handleExpiredSession() async {
    await _secureStorageService.clearSession();

    try {
      await _onSessionExpired?.call();
    } catch (_) {
      return;
    }
  }

  ApiResponse<dynamic> _handleResponse(http.Response response) {
    final apiResponse = _parseApiResponse(response);

    if (response.statusCode < 200 ||
        response.statusCode >= 300 ||
        !apiResponse.success) {
      throw ApiException(
        message: apiResponse.message,
        statusCode: response.statusCode,
        errors: apiResponse.errors,
      );
    }

    return apiResponse;
  }

  ApiResponse<dynamic> _parseApiResponse(http.Response response) {
    final responseBody = response.body.trim();
    final jsonMap = responseBody.isEmpty
        ? <String, dynamic>{
            'exito': response.statusCode >= 200 && response.statusCode < 300,
            'mensaje': 'Solicitud completada.',
            'datos': null,
          }
        : jsonDecode(responseBody) as Map<String, dynamic>;

    return ApiResponse<dynamic>.fromJson(jsonMap);
  }

  MediaType _parseMediaType(String mimeType) {
    final parts = mimeType.split('/');

    if (parts.length != 2) {
      return MediaType('image', 'jpeg');
    }

    return MediaType(parts[0], parts[1]);
  }
}

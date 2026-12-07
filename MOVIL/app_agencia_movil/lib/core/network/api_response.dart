class ApiResponse<T> {
  ApiResponse({
    required this.success,
    required this.message,
    required this.data,
    this.errors,
  });

  final bool success;
  final String message;
  final T data;
  final dynamic errors;

  factory ApiResponse.fromJson(Map<String, dynamic> json) {
    return ApiResponse<T>(
      success: json['exito'] == true,
      message: json['mensaje']?.toString() ?? 'Solicitud completada.',
      data: json['datos'] as T,
      errors: json['errores'],
    );
  }
}

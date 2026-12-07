import 'package:intl/intl.dart';

class AppDateUtils {
  const AppDateUtils._();

  static const Duration _laPazOffset = Duration(hours: -4);

  static DateTime nowLaPaz() {
    return DateTime.now().toUtc().add(_laPazOffset);
  }

  static String todayLaPazIsoDate() {
    return DateFormat('yyyy-MM-dd').format(nowLaPaz());
  }

  static DateTime? parseUtcToLaPaz(String? value) {
    if (value == null || value.trim().isEmpty) {
      return null;
    }

    return DateTime.parse(value).toUtc().add(_laPazOffset);
  }

  static String formatDateTime(String? value, {String pattern = 'dd/MM/yyyy HH:mm'}) {
    final date = parseUtcToLaPaz(value);

    if (date == null) {
      return '-';
    }

    return DateFormat(pattern).format(date);
  }

  static String formatDate(String? value, {String pattern = 'dd/MM/yyyy'}) {
    return formatDateTime(value, pattern: pattern);
  }

  static String formatNowLaPaz({String pattern = 'dd/MM/yyyy HH:mm'}) {
    return DateFormat(pattern).format(nowLaPaz());
  }

  static String formatDateValue(
    DateTime date, {
    String pattern = 'dd/MM/yyyy',
  }) {
    return DateFormat(pattern).format(date);
  }

  static String formatDateTimeValue(
    DateTime date, {
    String pattern = 'dd/MM/yyyy HH:mm',
  }) {
    return DateFormat(pattern).format(date);
  }
}

import 'package:flutter/services.dart';

class UpperCaseTextFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    return TextEditingValue(
      text: newValue.text.toUpperCase(),
      selection: newValue.selection,
      composing: TextRange.empty,
    );
  }
}

class AppFormatters {
  const AppFormatters._();

  static final List<TextInputFormatter> username = [
    FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9_]')),
    UpperCaseTextFormatter(),
  ];
}

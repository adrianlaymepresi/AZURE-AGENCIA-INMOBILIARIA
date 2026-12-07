class Validators {
  const Validators._();

  static String? requiredField(String? value, String label) {
    if (value == null || value.trim().isEmpty) {
      return 'El campo $label es obligatorio.';
    }

    return null;
  }

  static String? username(String? value) {
    final required = requiredField(value, 'usuario');

    if (required != null) {
      return required;
    }

    final normalized = value!.trim();

    if (normalized.length < 4 || normalized.length > 60) {
      return 'El usuario debe tener entre 4 y 60 caracteres.';
    }

    return null;
  }

  static String? password(String? value) {
    final required = requiredField(value, 'contrasenia');

    if (required != null) {
      return required;
    }

    final normalized = value!.trim();

    if (normalized.length < 8 || normalized.length > 72) {
      return 'La contrasenia debe tener entre 8 y 72 caracteres.';
    }

    return null;
  }

  static String? strongPassword(String? value) {
    final basicValidation = password(value);

    if (basicValidation != null) {
      return basicValidation;
    }

    final normalized = value!.trim();
    final hasUppercase = RegExp(r'[A-Z]').hasMatch(normalized);
    final hasLowercase = RegExp(r'[a-z]').hasMatch(normalized);
    final hasNumber = RegExp(r'[0-9]').hasMatch(normalized);
    final hasSpecial = RegExp(r'[^A-Za-z0-9]').hasMatch(normalized);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      return 'Usa mayuscula, minuscula, numero y caracter especial.';
    }

    return null;
  }

  static String? confirmPassword(String? value, String passwordToMatch) {
    final basicValidation = password(value);

    if (basicValidation != null) {
      return basicValidation;
    }

    if (value != passwordToMatch) {
      return 'La confirmacion no coincide.';
    }

    return null;
  }
}

import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:image_picker/image_picker.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:url_launcher/url_launcher.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/date_utils.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../../../core/widgets/app_input.dart';
import '../../auth/domain/usuario_sesion.dart';
import '../data/perfil_repository.dart';

class PerfilScreen extends StatefulWidget {
  const PerfilScreen({
    super.key,
    required this.sesion,
    required this.perfilRepository,
    required this.onSessionUpdated,
  });

  final UsuarioSesion sesion;
  final PerfilRepository perfilRepository;
  final ValueChanged<UsuarioSesion> onSessionUpdated;

  @override
  State<PerfilScreen> createState() => _PerfilScreenState();
}

class _PerfilScreenState extends State<PerfilScreen> {
  static const int _maxImageBytes = 1024 * 1024;

  final _picker = ImagePicker();
  final _formKey = GlobalKey<FormState>();
  final _contraseniaActualController = TextEditingController();
  final _contraseniaNuevaController = TextEditingController();
  final _confirmarContraseniaController = TextEditingController();

  late UsuarioSesion _sesion;
  File? _imagenPreview;
  bool _guardandoFoto = false;
  bool _cambiandoContrasenia = false;
  bool _verActual = false;
  bool _verNueva = false;
  bool _verConfirmacion = false;

  @override
  void initState() {
    super.initState();
    _sesion = widget.sesion;
  }

  @override
  void dispose() {
    _contraseniaActualController.dispose();
    _contraseniaNuevaController.dispose();
    _confirmarContraseniaController.dispose();
    super.dispose();
  }

  Future<void> _seleccionarImagen(ImageSource source) async {
    final imagen = await _picker.pickImage(
      source: source,
      maxWidth: 1800,
      maxHeight: 1800,
      imageQuality: 92,
    );

    if (imagen == null) {
      return;
    }

    final imagenComprimida = await _comprimirImagen(File(imagen.path));

    if (imagenComprimida == null) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'Imagen demasiado pesada',
        message:
            'No se pudo transformar tu imagen a menos de 1MB. Ingresa una imagen de menor tamano.',
      );
      return;
    }

    setState(() {
      _imagenPreview = imagenComprimida;
    });
  }

  Future<File?> _comprimirImagen(File archivoOriginal) async {
    final originalBytes = await archivoOriginal.length();

    if (originalBytes <= _maxImageBytes &&
        _esFormatoImagenPermitido(archivoOriginal.path)) {
      return archivoOriginal;
    }

    final tempDir = await getTemporaryDirectory();
    final qualities = [88, 78, 68, 58, 48, 38, 30];

    for (final quality in qualities) {
      final bytes = await FlutterImageCompress.compressWithFile(
        archivoOriginal.path,
        minWidth: 1280,
        minHeight: 1280,
        quality: quality,
        format: CompressFormat.jpeg,
      );

      if (bytes == null || bytes.lengthInBytes > _maxImageBytes) {
        continue;
      }

      final file = File(
        '${tempDir.path}/perfil_${DateTime.now().millisecondsSinceEpoch}_$quality.jpg',
      );
      await file.writeAsBytes(bytes, flush: true);
      return file;
    }

    return null;
  }

  bool _esFormatoImagenPermitido(String path) {
    final lowerPath = path.toLowerCase();
    return lowerPath.endsWith('.jpg') ||
        lowerPath.endsWith('.jpeg') ||
        lowerPath.endsWith('.png') ||
        lowerPath.endsWith('.webp') ||
        lowerPath.endsWith('.avif');
  }

  Future<void> _guardarFoto() async {
    final imagen = _imagenPreview;

    if (imagen == null) {
      return;
    }

    setState(() {
      _guardandoFoto = true;
    });

    try {
      final sesionActualizada =
          await widget.perfilRepository.actualizarFotoPerfil(imagen);

      if (!mounted) {
        return;
      }

      setState(() {
        _sesion = sesionActualizada;
        _imagenPreview = null;
      });
      widget.onSessionUpdated(sesionActualizada);
      _mostrarSnack('Foto de perfil actualizada.');
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'No se pudo guardar la foto',
        message: error.message,
      );
    } finally {
      if (mounted) {
        setState(() {
          _guardandoFoto = false;
        });
      }
    }
  }

  Future<void> _cambiarContrasenia() async {
    final form = _formKey.currentState;

    if (form == null || !form.validate()) {
      return;
    }

    FocusScope.of(context).unfocus();

    final enviarWhatsapp = await _preguntarEnvioWhatsapp();

    if (!mounted) {
      return;
    }

    setState(() {
      _cambiandoContrasenia = true;
    });

    final nuevaContrasenia = _contraseniaNuevaController.text;

    try {
      final sesionActualizada = await widget.perfilRepository.cambiarContrasenia(
        contraseniaActual: _contraseniaActualController.text,
        contraseniaNueva: nuevaContrasenia,
        confirmarContraseniaNueva: _confirmarContraseniaController.text,
      );
      final mensaje = _crearMensajeContrasenia(nuevaContrasenia);

      if (!mounted) {
        return;
      }

      setState(() {
        _sesion = sesionActualizada;
      });
      widget.onSessionUpdated(sesionActualizada);
      _limpiarFormularioContrasenia();

      final pdf = await _generarPdfContrasenia(mensaje);

      _mostrarSnack('Contrasena actualizada correctamente.');

      if (enviarWhatsapp && mounted) {
        await _enviarWhatsapp(mensaje);
      }

      if (mounted) {
        await _mostrarPdfGenerado(pdf);
      }
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'No se pudo cambiar la contrasena',
        message: error.message,
      );
    } finally {
      if (mounted) {
        setState(() {
          _cambiandoContrasenia = false;
        });
      }
    }
  }

  Future<bool> _preguntarEnvioWhatsapp() async {
    final respuesta = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Enviar a WhatsApp'),
          content: const Text(
            'Deseas enviarte este mensaje a tu numero privado de WhatsApp?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('No'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(true),
              child: const Text('Si'),
            ),
          ],
        );
      },
    );

    return respuesta ?? false;
  }

  Future<void> _enviarWhatsapp(String mensaje) async {
    final telefono = _normalizarTelefono(_sesion.telefonoEmpleado);

    if (telefono == null) {
      await AppErrorDialog.show(
        context,
        title: 'Telefono no disponible',
        message:
            'Tu perfil no tiene un numero de telefono valido para WhatsApp.',
      );
      return;
    }

    final uri = Uri.parse(
      'https://wa.me/$telefono?text=${Uri.encodeComponent(mensaje)}',
    );

    final abierto = await launchUrl(uri, mode: LaunchMode.externalApplication);

    if (!abierto) {
      await AppErrorDialog.show(
        context,
        title: 'No se pudo abrir WhatsApp',
        message: 'Verifica que WhatsApp este instalado en el dispositivo.',
      );
    }
  }

  Future<File> _generarPdfContrasenia(String mensaje) async {
    final documento = pw.Document();
    documento.addPage(
      pw.Page(
        build: (_) => pw.Padding(
          padding: const pw.EdgeInsets.all(24),
          child: pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(
                'LEGACY PRIME',
                style: pw.TextStyle(
                  fontSize: 22,
                  fontWeight: pw.FontWeight.bold,
                ),
              ),
              pw.SizedBox(height: 18),
              pw.Text(
                'Comprobante de cambio de contrasena',
                style: pw.TextStyle(
                  fontSize: 16,
                  fontWeight: pw.FontWeight.bold,
                ),
              ),
              pw.SizedBox(height: 18),
              pw.Text(mensaje),
            ],
          ),
        ),
      ),
    );

    final tempDir = await getApplicationDocumentsDirectory();
    final file = File(
      '${tempDir.path}/legacy_prime_credenciales_${DateTime.now().millisecondsSinceEpoch}.pdf',
    );
    await file.writeAsBytes(await documento.save(), flush: true);
    return file;
  }

  Future<void> _mostrarPdfGenerado(File pdf) async {
    final abrir = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('PDF generado'),
          content: const Text(
            'Se genero el comprobante de cambio de contrasena. Puedes abrirlo ahora para revisarlo o compartirlo.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('Ahora no'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(true),
              child: const Text('Abrir PDF'),
            ),
          ],
        );
      },
    );

    if (abrir == true) {
      await OpenFilex.open(pdf.path);
    }
  }

  String _crearMensajeContrasenia(String contraseniaNueva) {
    return [
      'LEGACY PRIME',
      'Cambio de contrasena realizado correctamente.',
      'Nombre: ${_sesion.nombreCompleto}',
      'Usuario: ${_sesion.nombreUsuario}',
      'Nueva contrasena: $contraseniaNueva',
      'Fecha: ${AppDateUtils.formatNowLaPaz()}',
      'La contrasena ya fue almacenada encriptada en el sistema.',
      'Guarda este mensaje en un lugar seguro y no lo compartas.',
    ].join('\n');
  }

  String? _normalizarTelefono(String? telefono) {
    final digits = telefono?.replaceAll(RegExp(r'[^0-9]'), '') ?? '';

    if (digits.isEmpty) {
      return null;
    }

    if (digits.startsWith('591')) {
      return digits;
    }

    if (digits.length == 8) {
      return '591$digits';
    }

    return digits;
  }

  void _limpiarFormularioContrasenia() {
    _contraseniaActualController.clear();
    _contraseniaNuevaController.clear();
    _confirmarContraseniaController.clear();
  }

  void _mostrarSnack(String message) {
    if (!mounted) {
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Perfil'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            _buildProfileHeader(context),
            const SizedBox(height: 18),
            _buildPhotoSection(context),
            const SizedBox(height: 18),
            _buildPasswordSection(context),
          ],
        ),
      ),
    );
  }

  Widget _buildProfileHeader(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.greenDark,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        children: [
          _ProfilePhoto(
            imageUrl: _sesion.urlFotoUsuario,
            previewFile: _imagenPreview,
            size: 82,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Nombre',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.skyStrong,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                Text(
                  _sesion.nombreCompleto,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: AppColors.cream,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 10),
                Text(
                  'Usuario',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.skyStrong,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                Text(
                  _sesion.nombreUsuario,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.cream,
                      ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPhotoSection(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Foto de perfil',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppColors.greenDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 14),
          Center(
            child: _ProfilePhoto(
              imageUrl: _sesion.urlFotoUsuario,
              previewFile: _imagenPreview,
              size: 128,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _guardandoFoto
                      ? null
                      : () => _seleccionarImagen(ImageSource.camera),
                  icon: const Icon(Icons.photo_camera_rounded),
                  label: const Text('Camara'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _guardandoFoto
                      ? null
                      : () => _seleccionarImagen(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library_rounded),
                  label: const Text('Galeria'),
                ),
              ),
            ],
          ),
          if (_imagenPreview != null) ...[
            const SizedBox(height: 14),
            AppButton(
              label: 'Guardar foto',
              loading: _guardandoFoto,
              onPressed: _guardarFoto,
              icon: const Icon(Icons.save_rounded),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPasswordSection(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.sky,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Cambiar contrasena',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppColors.greenDark,
                    fontWeight: FontWeight.w900,
                  ),
            ),
            const SizedBox(height: 14),
            AppInput(
              label: 'Contrasena actual',
              controller: _contraseniaActualController,
              obscureText: !_verActual,
              validator: Validators.password,
              prefixIcon: const Icon(Icons.lock_outline_rounded),
              suffixIcon: _PasswordVisibilityButton(
                visible: _verActual,
                onPressed: () => setState(() => _verActual = !_verActual),
              ),
            ),
            const SizedBox(height: 14),
            AppInput(
              label: 'Nueva contrasena',
              controller: _contraseniaNuevaController,
              obscureText: !_verNueva,
              validator: Validators.strongPassword,
              prefixIcon: const Icon(Icons.password_rounded),
              suffixIcon: _PasswordVisibilityButton(
                visible: _verNueva,
                onPressed: () => setState(() => _verNueva = !_verNueva),
              ),
            ),
            const SizedBox(height: 14),
            AppInput(
              label: 'Confirmar nueva contrasena',
              controller: _confirmarContraseniaController,
              obscureText: !_verConfirmacion,
              validator: (value) => Validators.confirmPassword(
                value,
                _contraseniaNuevaController.text,
              ),
              prefixIcon: const Icon(Icons.verified_user_outlined),
              suffixIcon: _PasswordVisibilityButton(
                visible: _verConfirmacion,
                onPressed: () => setState(
                  () => _verConfirmacion = !_verConfirmacion,
                ),
              ),
            ),
            const SizedBox(height: 18),
            AppButton(
              label: 'Cambiar contrasena',
              loading: _cambiandoContrasenia,
              onPressed: _cambiarContrasenia,
              icon: const Icon(Icons.key_rounded),
            ),
          ],
        ),
      ),
    );
  }
}

class _ProfilePhoto extends StatelessWidget {
  const _ProfilePhoto({
    required this.imageUrl,
    required this.previewFile,
    required this.size,
  });

  final String? imageUrl;
  final File? previewFile;
  final double size;

  @override
  Widget build(BuildContext context) {
    final borderRadius = BorderRadius.circular(18);

    Widget placeholder() {
      return Container(
      color: AppColors.creamStrong,
      child: Icon(
        Icons.real_estate_agent_rounded,
        color: AppColors.greenPrimary,
        size: size * 0.48,
      ),
      );
    }

    Widget child = placeholder();

    if (previewFile != null) {
      child = Image.file(previewFile!, fit: BoxFit.cover);
    } else if (imageUrl != null && imageUrl!.isNotEmpty) {
      child = Image.network(
        imageUrl!,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => placeholder(),
      );
    }

    return ClipRRect(
      borderRadius: borderRadius,
      child: SizedBox(
        width: size,
        height: size,
        child: child,
      ),
    );
  }
}

class _PasswordVisibilityButton extends StatelessWidget {
  const _PasswordVisibilityButton({
    required this.visible,
    required this.onPressed,
  });

  final bool visible;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      onPressed: onPressed,
      icon: Icon(
        visible ? Icons.visibility_off_rounded : Icons.visibility_rounded,
      ),
    );
  }
}

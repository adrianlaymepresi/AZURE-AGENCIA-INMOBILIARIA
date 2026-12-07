import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_sizes.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../../../core/widgets/app_input.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({
    super.key,
    required this.onSubmit,
    this.initialMessage,
  });

  final Future<void> Function(String usuario, String contrasenia) onSubmit;
  final String? initialMessage;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _usuarioController = TextEditingController();
  final _contraseniaController = TextEditingController();

  bool _cargando = false;
  bool _mostrarContrasenia = false;

  @override
  void dispose() {
    _usuarioController.dispose();
    _contraseniaController.dispose();
    super.dispose();
  }

  Future<void> _manejarIngreso() async {
    final form = _formKey.currentState;

    if (form == null || !form.validate()) {
      return;
    }

    FocusScope.of(context).unfocus();

    setState(() {
      _cargando = true;
    });

    try {
      await widget.onSubmit(
        _usuarioController.text,
        _contraseniaController.text,
      );
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'No se pudo iniciar sesion',
        message: error.message,
      );
    } catch (_) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'Ocurrio un error',
        message:
            'No fue posible completar el ingreso. Intenta nuevamente en unos segundos.',
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargando = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              AppColors.sky,
              AppColors.cream,
              AppColors.greenSoft,
            ],
          ),
        ),
        child: SafeArea(
          child: LayoutBuilder(
            builder: (context, viewportConstraints) {
              final minContentHeight = viewportConstraints.maxHeight > 32
                  ? viewportConstraints.maxHeight - 32
                  : 0.0;

              return SingleChildScrollView(
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: minContentHeight),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 430),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          _buildBrand(),
                          const SizedBox(height: 28),
                          _buildForm(theme),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildBrand() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 260,
          height: 260,
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppSizes.radiusLg),
              boxShadow: const [
                BoxShadow(
                  color: AppColors.shadow,
                  blurRadius: 26,
                  offset: Offset(0, 14),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(AppSizes.radiusLg),
              child: SvgPicture.asset(
                'assets/branding/legacy-prime-logo.svg',
                fit: BoxFit.contain,
                semanticsLabel: 'Legacy Prime',
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildForm(ThemeData theme) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.sky.withOpacity(0.86),
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        border: Border.all(color: AppColors.border),
        boxShadow: const [
          BoxShadow(
            color: AppColors.shadow,
            blurRadius: 24,
            offset: Offset(0, 14),
          ),
        ],
      ),
      padding: const EdgeInsets.all(24),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.initialMessage != null) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.creamStrong,
                  borderRadius: BorderRadius.circular(AppSizes.radiusSm),
                ),
                child: Text(
                  widget.initialMessage!,
                  style: theme.textTheme.bodyMedium,
                ),
              ),
              const SizedBox(height: 18),
            ],
            AppInput(
              label: 'Usuario',
              hintText: 'Usuario',
              controller: _usuarioController,
              keyboardType: TextInputType.text,
              textInputAction: TextInputAction.next,
              inputFormatters: AppFormatters.username,
              validator: Validators.username,
              prefixIcon: const Icon(Icons.person_outline_rounded),
            ),
            const SizedBox(height: 16),
            AppInput(
              label: 'Contrasena',
              hintText: 'Contrasena',
              controller: _contraseniaController,
              textInputAction: TextInputAction.done,
              validator: Validators.password,
              prefixIcon: const Icon(Icons.lock_outline_rounded),
              obscureText: !_mostrarContrasenia,
              autocorrect: false,
              enableSuggestions: false,
              onFieldSubmitted: (_) => _manejarIngreso(),
              suffixIcon: IconButton(
                onPressed: () {
                  setState(() {
                    _mostrarContrasenia = !_mostrarContrasenia;
                  });
                },
                icon: Icon(
                  _mostrarContrasenia
                      ? Icons.visibility_off_rounded
                      : Icons.visibility_rounded,
                ),
              ),
            ),
            const SizedBox(height: 22),
            AppButton(
              label: 'Ingresar ahora',
              loading: _cargando,
              onPressed: _manejarIngreso,
              icon: const Icon(Icons.arrow_forward_rounded),
            ),
          ],
        ),
      ),
    );
  }
}

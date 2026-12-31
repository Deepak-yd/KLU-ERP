import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../models/admission_models.dart';
import '../services/erp_api_client.dart';
import '../theme/erp_theme.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({
    super.key,
    required this.apiClient,
    required this.themeMode,
    required this.onToggleTheme,
    required this.onAuthenticated,
  });

  final ErpApiClient apiClient;
  final ThemeMode themeMode;
  final VoidCallback onToggleTheme;
  final void Function(ErpSession session) onAuthenticated;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();

  late final AnimationController _floatController;
  bool _obscurePassword = true;
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _floatController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3600),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _floatController.dispose();
    _usernameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      final session = await widget.apiClient.login(
        username: _usernameController.text,
        password: _passwordController.text,
      );
      if (!mounted) return;
      widget.onAuthenticated(session);
    } on ErpApiException catch (ex) {
      if (!mounted) return;
      setState(() => _error = ex.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Unable to connect to ${widget.apiClient.baseUrl}');
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final disableMotion = MediaQuery.disableAnimationsOf(context);
    final isDark = theme.brightness == Brightness.dark;

    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final isWide = constraints.maxWidth >= 900;
            return SingleChildScrollView(
              padding: const EdgeInsets.all(ErpTokens.spaceLg),
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: constraints.maxHeight - ErpTokens.spaceXl * 1.5),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Hero(
                              tag: 'klu-crest',
                              child: Container(
                                width: 44,
                                height: 44,
                                decoration: BoxDecoration(
                                  color: colors.primary,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(Icons.account_balance_rounded, color: colors.onPrimary),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'KLU ERP',
                                  style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
                                ),
                                Text(
                                  'Institutional Command Center',
                                  style: theme.textTheme.bodySmall?.copyWith(color: colors.onSurfaceVariant),
                                ),
                              ],
                            ),
                          ],
                        ),
                        IconButton(
                          tooltip: isDark ? 'Switch to light theme' : 'Switch to dark theme',
                          onPressed: widget.onToggleTheme,
                          constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                          icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
                        ),
                      ],
                    ),
                    const SizedBox(height: ErpTokens.spaceLg),
                    Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1040),
                        child: isWide
                            ? Row(
                                crossAxisAlignment: CrossAxisAlignment.center,
                                children: [
                                  Expanded(child: _buildBrandStage(context, disableMotion)),
                                  const SizedBox(width: ErpTokens.spaceXl),
                                  Expanded(child: _buildLoginCard(context)),
                                ],
                              )
                            : Column(
                                children: [
                                  _buildBrandStage(context, disableMotion),
                                  const SizedBox(height: ErpTokens.spaceLg),
                                  _buildLoginCard(context),
                                ],
                              ),
                      ),
                    ),
                    const SizedBox(height: ErpTokens.spaceLg),
                    Text(
                      'Connected API Gateway: ${widget.apiClient.baseUrl}',
                      style: theme.textTheme.bodySmall?.copyWith(color: colors.onSurfaceVariant),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildBrandStage(BuildContext context, bool disableMotion) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return AnimatedBuilder(
      animation: _floatController,
      builder: (context, child) {
        final dy = disableMotion ? 0.0 : math.sin(_floatController.value * math.pi * 2) * 8;
        return Transform.translate(offset: Offset(0, dy), child: child);
      },
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(ErpTokens.spaceLg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: colors.secondary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.verified_user_outlined, size: 16, color: colors.secondary),
                    const SizedBox(width: 6),
                    Text(
                      'NEW ADMISSION WORKFLOW',
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: colors.secondary,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: ErpTokens.spaceMd),
              Text(
                'Audit-Ready Campus Admissions & Lifecycle',
                style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: ErpTokens.spaceSm),
              Text(
                'Sign in with your Admission Desk, Admin, Faculty, or Student credentials to manage the 7-stage admission-to-academic pipeline.',
                style: theme.textTheme.bodyMedium?.copyWith(color: colors.onSurfaceVariant),
              ),
              const SizedBox(height: ErpTokens.spaceMd),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: const [
                  _StageChip(label: '1. Applied'),
                  _StageChip(label: '2. Docs Verified'),
                  _StageChip(label: '3. Merit Approved'),
                  _StageChip(label: '4. Fee ₹15,000'),
                  _StageChip(label: '5. Enrolled ID'),
                  _StageChip(label: '6. Activation'),
                  _StageChip(label: '7. Academics'),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLoginCard(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(ErpTokens.spaceLg),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Icon(Icons.lock_outline_rounded, color: colors.primary),
                  const SizedBox(width: 8),
                  Text(
                    'Institutional Sign In',
                    style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                'Credentials only — role & access packages are verified server-side.',
                style: theme.textTheme.bodySmall?.copyWith(color: colors.onSurfaceVariant),
              ),
              const SizedBox(height: ErpTokens.spaceLg),
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 200),
                child: _error == null
                    ? const SizedBox.shrink()
                    : Container(
                        key: ValueKey(_error),
                        margin: const EdgeInsets.only(bottom: ErpTokens.spaceMd),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: colors.error.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: colors.error.withValues(alpha: 0.4)),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.error_outline, color: colors.error, size: 18),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _error!,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: colors.error,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
              ),
              TextFormField(
                controller: _usernameController,
                textInputAction: TextInputAction.next,
                autofillHints: const [AutofillHints.username],
                decoration: const InputDecoration(
                  labelText: 'Username / Institutional ID',
                  hintText: 'e.g. admin or ADM001',
                  prefixIcon: Icon(Icons.person_outline_rounded),
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Enter your username or institutional ID';
                  }
                  return null;
                },
              ),
              const SizedBox(height: ErpTokens.spaceMd),
              TextFormField(
                controller: _passwordController,
                obscureText: _obscurePassword,
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.password],
                onFieldSubmitted: (_) => _submit(),
                decoration: InputDecoration(
                  labelText: 'Password',
                  hintText: 'Enter your password',
                  prefixIcon: const Icon(Icons.password_rounded),
                  suffixIcon: IconButton(
                    tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                    onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                    constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                    icon: Icon(_obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                  ),
                ),
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Enter your password';
                  }
                  return null;
                },
              ),
              const SizedBox(height: ErpTokens.spaceLg),
              ElevatedButton.icon(
                onPressed: _submitting ? null : _submit,
                icon: _submitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Icon(Icons.login_rounded),
                label: Text(_submitting ? 'Signing In...' : 'Sign In to KLU ERP'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StageChip extends StatelessWidget {
  const _StageChip({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: theme.colorScheme.outline.withValues(alpha: 0.6)),
      ),
      child: Text(
        label,
        style: theme.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700),
      ),
    );
  }
}

import 'package:flutter/material.dart';

import 'models/admission_models.dart';
import 'screens/admissions_portal_screen.dart';
import 'screens/login_screen.dart';
import 'services/erp_api_client.dart';
import 'theme/erp_theme.dart';

void main() {
  runApp(KluErpApp(apiClient: ErpApiClient()));
}

class KluErpApp extends StatefulWidget {
  const KluErpApp({super.key, required this.apiClient});

  final ErpApiClient apiClient;

  @override
  State<KluErpApp> createState() => _KluErpAppState();
}

class _KluErpAppState extends State<KluErpApp> {
  ThemeMode _themeMode = ThemeMode.system;
  ErpSession? _session;

  void _toggleTheme() {
    setState(() {
      _themeMode = _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'KLU ERP — New Admission Workflow',
      debugShowCheckedModeBanner: false,
      theme: ErpTheme.light(),
      darkTheme: ErpTheme.dark(),
      themeMode: _themeMode,
      home: _session == null
          ? LoginScreen(
              apiClient: widget.apiClient,
              themeMode: _themeMode,
              onToggleTheme: _toggleTheme,
              onAuthenticated: (session) => setState(() => _session = session),
            )
          : AdmissionsPortalScreen(
              apiClient: widget.apiClient,
              session: _session!,
              themeMode: _themeMode,
              onToggleTheme: _toggleTheme,
              onLogout: () => setState(() => _session = null),
            ),
    );
  }
}

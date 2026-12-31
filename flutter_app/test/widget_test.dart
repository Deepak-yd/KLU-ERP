import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:klu_erp_flutter/main.dart';
import 'package:klu_erp_flutter/models/admission_models.dart';
import 'package:klu_erp_flutter/screens/admissions_portal_screen.dart';
import 'package:klu_erp_flutter/services/erp_api_client.dart';
import 'package:klu_erp_flutter/theme/erp_theme.dart';

class _FakeApiClient extends ErpApiClient {
  _FakeApiClient() : super(baseUrl: 'http://localhost:8080');

  @override
  Future<AdmissionMetadata> fetchMetadata(String token) async {
    return const AdmissionMetadata(
      registrationFeeInr: 15000,
      departments: [DepartmentOption(department: 'Computer Science', code: '01')],
    );
  }

  @override
  Future<List<AdmissionApplication>> listApplications(String token) async {
    return const [];
  }
}

void main() {
  testWidgets('Login screen validates empty credentials and toggles password visibility',
      (WidgetTester tester) async {
    await tester.pumpWidget(KluErpApp(apiClient: _FakeApiClient()));
    await tester.pump();

    expect(find.text('Institutional Sign In'), findsOneWidget);

    await tester.tap(find.text('Sign In to KLU ERP'));
    await tester.pump();

    expect(find.text('Enter your username or institutional ID'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);

    await tester.tap(find.byTooltip('Show password'));
    await tester.pump();
    expect(find.byTooltip('Hide password'), findsOneWidget);
  });

  testWidgets('Admissions portal renders all 7 workflow stages and all 4 admission types',
      (WidgetTester tester) async {
    final fakeClient = _FakeApiClient();
    await tester.pumpWidget(
      MaterialApp(
        theme: ErpTheme.light(),
        darkTheme: ErpTheme.dark(),
        home: AdmissionsPortalScreen(
          apiClient: fakeClient,
          session: const ErpSession(
            token: 'test-jwt',
            username: 'ADM001',
            role: 'ADMISSION',
            name: 'Admission Desk',
          ),
          themeMode: ThemeMode.light,
          onToggleTheme: () {},
          onLogout: () {},
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('7. Academic Lifecycle'), findsOneWidget);

    await tester.tap(find.text('New App'));
    await tester.pumpAndSettle();

    expect(find.text('JEE'), findsOneWidget);
    expect(find.text('Board Merit'), findsOneWidget);
    expect(find.text('University Entrance Test'), findsOneWidget);
    expect(find.text('Management Quota'), findsOneWidget);
  });
}

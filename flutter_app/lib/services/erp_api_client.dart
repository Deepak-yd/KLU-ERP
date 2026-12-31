import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import '../models/admission_models.dart';

class ErpApiException implements Exception {
  ErpApiException(this.message, [this.statusCode]);

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ErpApiClient {
  ErpApiClient({String? baseUrl})
      : baseUrl = (baseUrl ??
                const String.fromEnvironment(
                  'ERP_API_URL',
                  defaultValue: 'http://localhost:8080',
                ))
            .replaceAll(RegExp(r'/+$'), '');

  final String baseUrl;

  Future<ErpSession> login({
    required String username,
    required String password,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: const {'Content-Type': 'application/json'},
      body: jsonEncode({
        'username': username.trim(),
        'password': password,
      }),
    );

    final body = _decodeJson(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw ErpApiException(
        body?['message']?.toString() ?? 'Invalid credentials (${res.statusCode})',
        res.statusCode,
      );
    }

    final user = (body?['user'] as Map<String, dynamic>?) ?? const {};
    return ErpSession(
      token: body?['token']?.toString() ?? '',
      username: user['username']?.toString() ?? username.trim(),
      role: user['role']?.toString() ?? 'USER',
      name: user['name']?.toString() ?? username.trim(),
    );
  }

  Future<AdmissionMetadata> fetchMetadata(String token) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/admissions/metadata'),
      headers: _authHeaders(token),
    );
    final body = _decodeJson(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300 || body == null) {
      throw ErpApiException(
        body?['message']?.toString() ?? 'Unable to load admission metadata.',
        res.statusCode,
      );
    }
    return AdmissionMetadata.fromJson(body);
  }

  Future<List<AdmissionApplication>> listApplications(String token) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/admissions'),
      headers: _authHeaders(token),
    );
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final err = _decodeJson(res.body);
      throw ErpApiException(
        err?['message']?.toString() ?? 'Unable to load applications.',
        res.statusCode,
      );
    }
    final decoded = jsonDecode(res.body);
    if (decoded is! List) return const [];
    return decoded
        .whereType<Map<String, dynamic>>()
        .map(AdmissionApplication.fromJson)
        .toList();
  }

  Future<AdmissionApplication> submitApplication({
    required String token,
    required String applicantName,
    required String phone,
    required String email,
    required String department,
    required int admissionYear,
    required String admissionType,
    required String tenthMarks,
    required String twelfthMarks,
    double? entranceScore,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/admissions/register/initiate'),
      headers: {
        ..._authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'applicantName': applicantName.trim(),
        'phone': phone.trim(),
        'email': email.trim(),
        'department': department,
        'admissionYear': admissionYear,
        'admissionType': admissionType,
        'tenthMarks': tenthMarks.trim(),
        'twelfthMarks': twelfthMarks.trim(),
        'entranceScore': entranceScore,
      }),
    );

    final body = _decodeJson(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300 || body == null) {
      throw ErpApiException(
        body?['message']?.toString() ?? 'Failed to submit application.',
        res.statusCode,
      );
    }
    return AdmissionApplication.fromJson(body);
  }

  Future<void> uploadDocuments({
    required String token,
    required int applicationId,
    Uint8List? marksheetBytes,
    String? marksheetName,
    Uint8List? aadhaarBytes,
    String? aadhaarName,
  }) async {
    final request = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/api/admissions/$applicationId/documents'),
    );
    request.headers.addAll(_authHeaders(token));

    if (marksheetBytes != null && marksheetName != null) {
      request.files.add(
        http.MultipartFile.fromBytes('marksheet', marksheetBytes, filename: marksheetName),
      );
    }
    if (aadhaarBytes != null && aadhaarName != null) {
      request.files.add(
        http.MultipartFile.fromBytes('aadhaar', aadhaarBytes, filename: aadhaarName),
      );
    }

    final streamed = await request.send();
    final resBody = await streamed.stream.bytesToString();
    if (streamed.statusCode < 200 || streamed.statusCode >= 300) {
      final err = _decodeJson(resBody);
      throw ErpApiException(
        err?['message']?.toString() ?? 'Document upload failed.',
        streamed.statusCode,
      );
    }
  }

  Future<void> verifyApplication({
    required String token,
    required int applicationId,
    required bool identityReviewed,
    required bool academicsReviewed,
    required bool eligibilityReviewed,
    required String note,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/admissions/$applicationId/verify'),
      headers: {
        ..._authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'identityReviewed': identityReviewed,
        'academicsReviewed': academicsReviewed,
        'eligibilityReviewed': eligibilityReviewed,
        'note': note.trim(),
      }),
    );
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final err = _decodeJson(res.body);
      throw ErpApiException(
        err?['message']?.toString() ?? 'Verification failed.',
        res.statusCode,
      );
    }
  }

  Future<void> approveMerit({
    required String token,
    required int applicationId,
    required int rank,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/admissions/$applicationId/approve-merit?rank=$rank'),
      headers: _authHeaders(token),
    );
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final err = _decodeJson(res.body);
      throw ErpApiException(
        err?['message']?.toString() ?? 'Merit approval failed.',
        res.statusCode,
      );
    }
  }

  Future<Map<String, dynamic>> beginDemoPayment({
    required String token,
    required int applicationId,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/admissions/$applicationId/payment'),
      headers: _authHeaders(token),
    );
    final body = _decodeJson(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300 || body == null) {
      throw ErpApiException(
        body?['message']?.toString() ?? 'Unable to generate registration fee order.',
        res.statusCode,
      );
    }
    return body;
  }

  Future<void> captureSimulatedDemoPayment({
    required String token,
    required Map<String, dynamic> order,
  }) async {
    final orderId = order['orderId']?.toString() ?? '';
    final paymentId = 'pay_flutter_${DateTime.now().millisecondsSinceEpoch}';

    final sigRes = await http.post(
      Uri.parse('$baseUrl/api/finance/razorpay/simulate-signature'),
      headers: {
        ..._authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'orderId': orderId,
        'paymentId': paymentId,
      }),
    );
    final sigBody = _decodeJson(sigRes.body);
    if (sigRes.statusCode < 200 || sigRes.statusCode >= 300 || sigBody == null) {
      throw ErpApiException(
        sigBody?['message']?.toString() ?? 'Simulated gateway signature failed.',
        sigRes.statusCode,
      );
    }

    final verifyRes = await http.post(
      Uri.parse('$baseUrl/api/finance/razorpay/verify'),
      headers: {
        ..._authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'razorpayOrderId': orderId,
        'razorpayPaymentId': paymentId,
        'razorpaySignature': sigBody['razorpaySignature'],
      }),
    );
    if (verifyRes.statusCode < 200 || verifyRes.statusCode >= 300) {
      final err = _decodeJson(verifyRes.body);
      throw ErpApiException(
        err?['message']?.toString() ?? 'Payment verification failed.',
        verifyRes.statusCode,
      );
    }
  }

  Future<Map<String, dynamic>> finalizeEnrollment({
    required String token,
    required int applicationId,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/admissions/$applicationId/finalize'),
      headers: _authHeaders(token),
    );
    final body = _decodeJson(res.body);
    if (res.statusCode < 200 || res.statusCode >= 300 || body == null) {
      throw ErpApiException(
        body?['message']?.toString() ?? 'Enrollment confirmation failed.',
        res.statusCode,
      );
    }
    return body;
  }

  Map<String, String> _authHeaders(String token) => {
        'Authorization': 'Bearer $token',
      };

  Map<String, dynamic>? _decodeJson(String raw) {
    if (raw.trim().isEmpty) return null;
    final decoded = jsonDecode(raw);
    return decoded is Map<String, dynamic> ? decoded : null;
  }
}

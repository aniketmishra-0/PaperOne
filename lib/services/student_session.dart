import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api_service.dart';

class StudentSession {
  final String id, email, name, server, token;
  final String? phone;
  final String authProvider;
  const StudentSession({
    required this.id,
    required this.email,
    required this.name,
    required this.server,
    required this.token,
    this.phone,
    this.authProvider = 'password',
  });
  static const _vault = FlutterSecureStorage();
  static const _key = 'paperone.student.session.v1';
  String get prefsKey => 'paperone.student.$id';
  static Future<StudentSession?> restore() async {
    try {
      final data = jsonDecode(await _vault.read(key: _key) ?? 'null');
      if (data == null) return null;
      return StudentSession(
        id: data['id'],
        email: data['email'],
        name: data['name'],
        server: data['server'],
        token: data['token'],
        authProvider: data['authProvider']?.toString() ?? 'password',
        phone: data['phone']?.toString(),
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> save() => _vault.write(
    key: _key,
    value: jsonEncode({
      'id': id,
      'email': email,
      'name': name,
      'server': server,
      'token': token,
      'authProvider': authProvider,
      if (phone != null && phone!.isNotEmpty) 'phone': phone,
    }),
  );
  Future<void> forget() => _vault.delete(key: _key);

  static void _validateServer(String server) {
    final url = Uri.tryParse(server);
    if (url == null ||
        url.host.isEmpty ||
        url.userInfo.isNotEmpty ||
        url.hasQuery ||
        url.hasFragment ||
        (url.scheme != 'https' &&
            !(url.scheme == 'http' &&
                ['localhost', '127.0.0.1', '10.0.2.2'].contains(url.host)))) {
      throw const FormatException('Use an HTTPS PaperOne server to sign in.');
    }
  }

  static StudentSession _fromAuthResponse(
    String server,
    ({int status, Map<String, dynamic>? data, String? error}) result,
  ) {
    final data = result.data;
    if (result.status != 200 ||
        data?['user'] is! Map ||
        data?['token'] is! String) {
      throw FormatException(
        result.status >= 400 && result.status < 500
            ? result.error ?? 'Check your details.'
            : result.error ?? 'Unable to reach PaperOne. Please retry.',
      );
    }
    final user = data!['user'];
    return StudentSession(
      id: user['id'],
      email: user['email'],
      name: user['name'],
      server: server,
      token: data['token'],
      authProvider: user['authProvider']?.toString() ?? 'password',
      phone: user['phone']?.toString(),
    );
  }

  static Future<Map<String, dynamic>> fetchAuthConfig(String server) async {
    try {
      _validateServer(server);
      final data = await ApiService(baseUrl: server).getJson(
        '/api/student/auth-config',
        headers: const {'x-paperone': 'mobile'},
      );
      if (data != null && data.isNotEmpty) return data;
    } catch (_) {}
    return const {
      'phonePassword': true,
      'phoneOtp': false,
      'google': false,
      'googleClientId': null,
      'emailReset': false,
      'smsReset': false,
    };
  }

  static Future<StudentSession> authenticate(
    String server, {
    required String email,
    required String password,
    required String exam,
    String? name,
    String? phone,
  }) async {
    _validateServer(server);
    final trimmed = email.trim();
    final isJoin = name != null;
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/${isJoin ? "register" : "login"}',
      {
        if (isJoin) ...{
          if (trimmed.isNotEmpty) 'email': trimmed,
          if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
          'name': name.trim(),
        } else ...{
          'identifier': trimmed,
          if (trimmed.contains('@')) 'email': trimmed else 'phone': trimmed,
        },
        'password': password,
        'exam': exam,
      },
      headers: const {'x-paperone': 'mobile'},
    );
    return _fromAuthResponse(server, result);
  }

  static Future<StudentSession> authenticateWithGoogle(
    String server, {
    required String idToken,
    required String exam,
  }) async {
    _validateServer(server);
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/google',
      {'idToken': idToken, 'exam': exam},
      headers: const {'x-paperone': 'mobile'},
    );
    return _fromAuthResponse(server, result);
  }

  static Future<void> sendOtp(String server, String phone) async {
    _validateServer(server);
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/otp/send',
      {'phone': phone.trim()},
      headers: const {'x-paperone': 'mobile'},
    );
    if (result.status != 200) {
      throw FormatException(result.error ?? 'Could not send OTP.');
    }
  }

  static Future<StudentSession> verifyOtp(
    String server, {
    required String phone,
    required String code,
    required String exam,
  }) async {
    _validateServer(server);
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/otp/verify',
      {'phone': phone.trim(), 'code': code.trim(), 'exam': exam},
      headers: const {'x-paperone': 'mobile'},
    );
    return _fromAuthResponse(server, result);
  }

  static Future<String> forgotPassword(String server, String identifier) async {
    _validateServer(server);
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/forgot-password',
      {'identifier': identifier.trim()},
      headers: const {'x-paperone': 'mobile'},
    );
    if (result.status != 200) {
      throw FormatException(
        result.error ?? 'Could not request a reset code right now.',
      );
    }
    return result.data?['message']?.toString() ??
        'If that account exists, a 6-digit reset code has been sent.';
  }

  static Future<String> resetPassword(
    String server, {
    required String identifier,
    required String code,
    required String newPassword,
  }) async {
    _validateServer(server);
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/reset-password',
      {
        'identifier': identifier.trim(),
        'code': code.trim(),
        'newPassword': newPassword,
      },
      headers: const {'x-paperone': 'mobile'},
    );
    if (result.status != 200) {
      throw FormatException(result.error ?? 'Could not reset password.');
    }
    return result.data?['message']?.toString() ??
        'Password updated. Please sign in with your new password.';
  }

  Future<({int status, Map<String, dynamic>? data, String? error})> request(
    String action,
    Map<String, dynamic> body,
  ) => ApiService(baseUrl: server).postJson(
    '/api/student/$action',
    {'userId': id, ...body},
    headers: {'x-paperone': 'mobile', 'authorization': 'Bearer $token'},
  );
}

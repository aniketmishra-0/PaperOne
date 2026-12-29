import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api_service.dart';

class StudentSession {
  final String id, email, name, server, token;
  const StudentSession({
    required this.id,
    required this.email,
    required this.name,
    required this.server,
    required this.token,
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
    }),
  );
  Future<void> forget() => _vault.delete(key: _key);
  static Future<StudentSession> authenticate(
    String server, {
    required String email,
    required String password,
    required String exam,
    String? name,
  }) async {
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
    final result = await ApiService(baseUrl: server).postJson(
      '/api/student/${name == null ? "login" : "register"}',
      {
        'email': email.trim(),
        'password': password,
        'exam': exam,
        if (name != null) 'name': name.trim(),
      },
      headers: {'x-paperone': 'mobile'},
    );
    final data = result.data;
    if (result.status != 200 ||
        data?['user'] is! Map ||
        data?['token'] is! String) {
      throw FormatException(
        result.status >= 400 && result.status < 500
            ? result.error ?? 'Check your details.'
            : 'Unable to reach PaperOne. Please retry.',
      );
    }
    final user = data!['user'];
    return StudentSession(
      id: user['id'],
      email: user['email'],
      name: user['name'],
      server: server,
      token: data['token'],
    );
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

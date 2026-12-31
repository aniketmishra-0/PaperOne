import 'dart:typed_data' show BytesBuilder;
import 'dart:async';
import 'package:cryptography/cryptography.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';
import 'dart:io';
import 'package:crypto/crypto.dart';
import 'package:file_selector/file_selector.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import '../data/mock_data.dart';
import 'api_service.dart';

const maxPdfBytes = 25 * 1024 * 1024;

class BatchPdf {
  BatchPdf(this.json) {
    final validId = RegExp(r'^[a-z0-9][a-z0-9_-]{1,63}$').hasMatch(batchId);
    if (!RegExp(r'^[a-f0-9-]{36}$').hasMatch(id) ||
        !RegExp(r'^[0-9a-f]{64}$').hasMatch(hash) ||
        bytes <= 0 ||
        bytes > maxPdfBytes ||
        pages < 1 ||
        title.isEmpty ||
        !validId ||
        subject.trim().isEmpty) {
      throw const FormatException('Invalid PDF metadata');
    }
  }
  final Map<String, dynamic> json;
  String get id => json['id'] as String;
  bool get paid => batchId != 'revision-free';
  String get batchId => json['batchId'] as String;
  String get batch {
    final fromTitle = (json['batchTitle'] as String?)?.trim() ?? '';
    if (fromTitle.isNotEmpty) return fromTitle;
    for (final b in MockData.batches) {
      if (b.id == batchId) return b.title;
    }
    return batchId;
  }
  String get title => json['title'] as String;
  String get subject => json['subject'] as String;
  String get hash => json['sha256'] as String;
  int get pages => json['pages'] as int;
  int get bytes => json['bytes'] as int;
  String get details =>
      '$pages pages · ${bytes < 1048576 ? "${(bytes / 1024).ceil()} KB" : "${(bytes / 1048576).toStringAsFixed(1)} MB"}';
}

class BatchPdfs extends ChangeNotifier {
  BatchPdfs(this.api, this.profile, this.email, this.signedIn);
  final ApiService api;
  final String Function() profile, email;
  final bool Function() signedIn;
  static const _vault = FlutterSecureStorage();
  static const _day = 86400000;
  final _cipher = AesGcm.with256bits();
  final _codes = <String, String>{};
  final _allowedIds = <String>{};
  int _verified = 0, _until = 0;
  final _saved = <String, BatchPdf>{};
  final busy = <String>{};
  List<BatchPdf> published = [];
  String? _owner;
  bool loading = false, offline = false;
  int _generation = 0;
  bool _disposed = false;
  Timer? _expiry;
  String get _scope => sha256
      .convert(utf8.encode('${api.baseUrl}|${profile()}|${signedIn()}'))
      .toString();
  String get _key => 'paperone.study.$_scope';
  @override
  void dispose() {
    _disposed = true;
    _expiry?.cancel();
    super.dispose();
  }

  void _emit() {
    if (!_disposed) notifyListeners();
  }

  bool get _valid {
    final now = DateTime.now().millisecondsSinceEpoch;
    return _owner == _scope &&
        signedIn() &&
        now >= _verified - 60000 &&
        now < _until &&
        _until - _verified <= _day;
  }

  bool allowed(String batch) =>
      batch == 'revision-free' || (_valid && _codes.containsKey(batch));
  bool readable(BatchPdf m) =>
      !m.paid || (allowed(m.batchId) && _allowedIds.contains(m.id));
  List<BatchPdf> get saved =>
      _owner == _scope ? _saved.values.where(readable).toList() : [];
  bool has(BatchPdf m) =>
      _owner == _scope && readable(m) && _saved.containsKey(m.id);
  List<BatchPdf> get all => [
    ...published.where(readable),
    ...saved.where((s) => !published.any((p) => p.id == s.id)),
  ];

  void _watchExpiry() {
    _expiry?.cancel();
    if (!_valid || _codes.isEmpty) return;
    _expiry = Timer(
      Duration(
        milliseconds: (_until - DateTime.now().millisecondsSinceEpoch).clamp(
          1,
          _day,
        ),
      ),
      _emit,
    );
  }

  void clearSession() {
    final key = _key;
    if (purchaseLogin) {
      unawaited(
        api.postJson(
          '/api/payments/logout',
          {},
          headers: {'authorization': 'Bearer $_session'},
        ),
      );
    }
    _session = null;
    unawaited(_vault.delete(key: '$key.session').catchError((_) {}));
    _generation++;
    _expiry?.cancel();
    _owner = null;
    _codes.clear();
    _allowedIds.clear();
    _until = 0;
    published = [];
    _saved.clear();
    unawaited(_vault.delete(key: key).catchError((_) {}));
    _emit();
  }

  Future<Directory> _folder(String user) async {
    final root = await getApplicationSupportDirectory();
    return Directory('${root.path}/batch-pdfs/$user').create(recursive: true);
  }

  Future<void> _restore(int gen) async {
    final scope = _scope;
    final found = <String, BatchPdf>{};
    String? session;
    Map<String, dynamic>? grant;
    if (signedIn()) {
      try {
        session = await _vault.read(key: '$_key.session');
        final raw = await _vault.read(key: _key);
        if (raw != null) grant = jsonDecode(raw);
      } catch (_) {
        grant = null;
      }
    }
    try {
      final dir = await _folder(profile());
      await for (final entry in dir.list(followLinks: false)) {
        if (entry is! File || !entry.path.endsWith('.json')) continue;
        try {
          final m = BatchPdf(jsonDecode(await entry.readAsString()));
          if (m.paid) {
            // Retire plaintext downloads made before paid access existed.
            for (final old in [
              File('${dir.path}/${m.id}.pdf'),
              File(
                '${(await getTemporaryDirectory()).path}/paperone-${m.id}.pdf',
              ),
            ]) {
              if (await old.exists()) await old.delete();
            }
          }
          final f = File('${dir.path}/${m.id}.${m.paid ? "sealed" : "pdf"}');
          if (await f.length() == m.bytes + (m.paid ? 28 : 0)) found[m.id] = m;
        } catch (_) {
          continue;
        }
      }
    } catch (_) {
      /* A missing local store must not unlock paid files. */
    }
    if (scope != _scope || gen != _generation || _disposed) return;
    _owner = scope;
    _session = session;
    _saved
      ..clear()
      ..addAll(found);
    _codes.clear();
    _allowedIds.clear();
    _until = 0;
    if (grant != null) {
      try {
        _codes.addAll(Map<String, String>.from(grant['codes']));
        _allowedIds.addAll(List<String>.from(grant['ids']));
        _verified = grant['verified'];
        _until = grant['until'];
      } catch (_) {
        _codes.clear();
        _until = 0;
      }
    }
    _watchExpiry();
    _emit();
  }

  String? _session;
  bool get purchaseLogin => _session != null && _owner == _scope;
  Map<String, String> _headers(Map<String, String> codes) => {
    if (codes.isNotEmpty || purchaseLogin)
      'x-study-email': Uri.encodeComponent(email().trim().toLowerCase()),
    if (codes.isNotEmpty) 'x-study-access': codes.values.join(','),
    if (purchaseLogin) 'authorization': 'Bearer $_session',
  };

  Future<Map<String, dynamic>> payment(
    String action,
    Map<String, dynamic> body,
  ) async {
    if (!signedIn()) throw const FormatException('Sign in before purchasing.');
    final scope = _scope;
    final result = await api.postJson(
      '/api/payments/$action',
      body,
      headers: purchaseLogin ? {'authorization': 'Bearer $_session'} : null,
    );
    if (scope != _scope || _disposed) {
      throw const FormatException('Account changed. Reopen this batch.');
    }
    if (result.status == 401 && action != 'session') {
      _session = null;
      await _vault.delete(key: '$_key.session');
    }
    if (result.status != 200 || result.data == null) {
      throw FormatException(
        result.error ?? 'Could not confirm payment. Check again before paying.',
      );
    }
    return result.data!;
  }

  Future<void> purchaseSignIn(String password, {required bool create}) async {
    if (_owner != _scope) await refresh();
    final result = await payment('session', {
      'email': email(),
      'password': password,
      'create': create,
    });
    final token = result['token'] as String;
    final scope = _scope;
    await _vault.write(key: '$_key.session', value: token);
    if (scope != _scope || _disposed) return;
    _session = token;
    await refresh();
  }

  Future<void> refresh() => _sync();
  Future<void> activate(String batchId, String code) async {
    if (!signedIn() || !RegExp(r'^[A-Za-z0-9_-]{32}$').hasMatch(code)) {
      throw const FormatException(
        'Enter the private code sent to the purchase email.',
      );
    }
    await _sync(batchId: batchId, code: code);
    if (!allowed(batchId) || offline || _codes[batchId] != code) {
      throw FormatException(
        offline
            ? 'Connect to PaperOne to verify your purchase.'
            : 'Check your purchase email, batch and code.',
      );
    }
  }

  Future<void> _sync({String? batchId, String? code}) async {
    final gen = ++_generation;
    final scope = _scope;
    loading = true;
    if (_owner != scope) {
      published = [];
      _codes.clear();
      _until = 0;
      await _restore(gen);
    }
    if (gen != _generation || _disposed || scope != _scope) return;
    _emit();
    final codes = {..._codes};
    if (batchId != null) codes[batchId] = code!;
    final response = await api.getJson(
      '/api/materials',
      headers: _headers(codes),
    );
    if (gen != _generation || scope != _scope || _disposed) return;
    loading = false;
    offline = response == null;
    if (response != null) {
      final grants = response['access'];
      final unlocks = response['unlocks'];
      if (purchaseLogin && unlocks is Map) {
        for (final entry in unlocks.entries) {
          if (entry.value is String &&
              RegExp(r'^[A-Za-z0-9_-]{32}$').hasMatch(entry.value)) {
            codes[entry.key] = entry.value;
          }
        }
      }
      final now = response['now'], until = response['offlineUntil'];
      _codes.clear();
      _until = 0;
      if (signedIn() &&
          grants is List &&
          now is int &&
          until is int &&
          until > now &&
          until - now <= _day) {
        _verified = now;
        _until = until;
        _codes.addAll(
          Map.fromEntries(codes.entries.where((e) => grants.contains(e.key))),
        );
      }
      final rows = response['materials'];
      published = [];
      _allowedIds.clear();
      if (rows is List) {
        for (final row in rows) {
          try {
            final m = BatchPdf(row);
            if (!m.paid || allowed(m.batchId)) {
              published.add(m);
              if (m.paid) _allowedIds.add(m.id);
            }
          } catch (_) {
            continue;
          }
        }
      }
      _watchExpiry();
      if (codes.isNotEmpty) {
        try {
          await _vault.write(
            key: _key,
            value: jsonEncode({
              'codes': _codes,
              'verified': _verified,
              'until': _until,
              'ids': _allowedIds.toList(),
            }),
          );
        } catch (_) {
          _codes.clear();
          _until = 0;
        }
      }
    }
    _emit();
  }

  SecretKey _secret(BatchPdf m) => SecretKey(
    sha256
        .convert(utf8.encode('paperone-pdf-v1|${_codes[m.batchId]}|${m.id}'))
        .bytes,
  );
  Future<Uint8List> obtain(
    BatchPdf m, {
    bool save = false,
    Uint8List? opened,
  }) async {
    if (!busy.add(m.id)) throw StateError('Already downloading');
    final scope = _scope;
    _emit();
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 6);
    void check() {
      if (_disposed || scope != _scope || !readable(m)) {
        throw const FormatException('Reconnect and verify batch access.');
      }
    }

    try {
      if (m.paid) await refresh();
      check();
      final dir = await _folder(profile());
      final base = '${dir.path}/${m.id}';
      final file = File('$base.${m.paid ? "sealed" : "pdf"}');
      Uint8List? data = opened;
      if (has(m)) {
        try {
          final raw = await file.readAsBytes();
          final local = m.paid
              ? Uint8List.fromList(
                  await _cipher.decrypt(
                    SecretBox.fromConcatenation(
                      raw,
                      nonceLength: 12,
                      macLength: 16,
                    ),
                    secretKey: _secret(m),
                    aad: utf8.encode(scope),
                  ),
                )
              : raw;
          check();
          if (local.length == m.bytes &&
              sha256.convert(local).toString() == m.hash) {
            return local;
          }
        } catch (_) {
          check();
        }
        _saved.remove(m.id);
      }
      if (data == null) {
        final req = await client.getUrl(api.uri('/api/materials/${m.id}/file'));
        req.followRedirects = false;
        if (m.paid) {
          _headers({m.batchId: _codes[m.batchId]!}).forEach(req.headers.set);
        }
        final res = await req.close().timeout(const Duration(seconds: 20));
        if (res.statusCode != 200) throw const HttpException('PDF unavailable');
        final result = BytesBuilder(copy: false);
        await for (final chunk in res.timeout(const Duration(seconds: 25))) {
          if (result.length + chunk.length > m.bytes) {
            throw const FormatException('Oversized file');
          }
          result.add(chunk);
        }
        data = result.takeBytes();
      }
      check();
      if (data.length != m.bytes || sha256.convert(data).toString() != m.hash) {
        throw const FormatException('Incomplete PDF');
      }
      if (save) {
        final bytes = m.paid
            ? (await _cipher.encrypt(
                data,
                secretKey: _secret(m),
                aad: utf8.encode(scope),
              )).concatenation()
            : data;
        check();
        final temp = await File(
          '${file.path}.part',
        ).writeAsBytes(bytes, flush: true);
        await temp.rename(file.path);
        final meta = await File(
          '$base.json.part',
        ).writeAsString(jsonEncode(m.json), flush: true);
        await meta.rename('$base.json');
        check();
        _saved[m.id] = m;
      }
      return data;
    } finally {
      client.close(force: true);
      busy.remove(m.id);
      _emit();
    }
  }

  Future<void> remove(BatchPdf m) async {
    final dir = await _folder(profile());
    for (final ext in ['sealed', 'pdf', 'json']) {
      final file = File('${dir.path}/${m.id}.$ext');
      if (await file.exists()) await file.delete();
    }
    _saved.remove(m.id);
    _emit();
  }

  List<BatchPdf> adminMaterials = [];
  Future<void> refreshAdmin(String pin) async {
    final res = await api.getJson(
      '/api/materials',
      headers: {'x-admin-pin': pin},
    );
    offline = res?['materials'] is! List;
    if (!offline) {
      adminMaterials = [for (final row in res!['materials']) BatchPdf(row)];
    }
    _emit();
  }

  Future<void> publish(
    XFile file,
    String batchId,
    String subject,
    String title,
    String pin,
  ) async {
    final size = await file.length();
    if (size > maxPdfBytes || size == 0) {
      throw const FormatException('Choose a PDF up to 25 MB.');
    }
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 8);
    try {
      final req = await client.postUrl(
        api
            .uri('/api/materials')
            .replace(
              queryParameters: {
                'batchId': batchId,
                'subject': subject,
                'title': title.trim(),
              },
            ),
      );
      req.headers.set('x-admin-pin', pin);
      req.headers.set('Content-Type', 'application/pdf');
      req.contentLength = size;
      await req.addStream(file.openRead()).timeout(const Duration(minutes: 2));
      final res = await req.close().timeout(const Duration(seconds: 40));
      final data = jsonDecode(await res.transform(utf8.decoder).join());
      if (res.statusCode != 201) {
        throw FormatException(data['error'] ?? 'Could not publish PDF.');
      }
      await refreshAdmin(pin);
    } finally {
      client.close(force: true);
    }
  }

  Future<bool> unpublish(BatchPdf m, String pin) async {
    final ok = await api.deleteJson(
      '/api/materials/${m.id}',
      headers: {'x-admin-pin': pin},
    );
    if (ok) await refreshAdmin(pin);
    return ok;
  }
}

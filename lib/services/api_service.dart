import 'dart:convert';
import 'dart:io';

/// Lightweight zero-dependency REST client talking to the PaperOne Bun + Hono server.
class ApiService {
  ApiService({required this.baseUrl});

  String baseUrl;

  Uri uri(String path) {
    final clean = baseUrl.endsWith('/')
        ? baseUrl.substring(0, baseUrl.length - 1)
        : baseUrl;
    return Uri.parse('$clean$path');
  }

  Future<Map<String, dynamic>?> getJson(String path,{Map<String,String>? headers}) async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 4);
    try {
      final req = await client.getUrl(uri(path)).timeout(const Duration(seconds: 5));
      req.followRedirects = false;
      headers?.forEach(req.headers.set);
      req.headers.set(HttpHeaders.acceptHeader, 'application/json');
      final res = await req.close().timeout(const Duration(seconds: 5));
      if (headers!=null && (res.statusCode==401 || res.statusCode==403)) return {};
      if (res.statusCode < 200 || res.statusCode >= 300) return null;
      final body = await res.transform(utf8.decoder).join();
      final decoded = jsonDecode(body);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    } finally {
      client.close(force: true);
    }
  }

  Future<({int status, Map<String, dynamic>? data, String? error})> postJson(
    String path,
    Map<String, dynamic> payload, {
    Duration timeout = const Duration(seconds: 25),
    Map<String, String>? headers,
  }) async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 5);
    try {
      final req = await client.postUrl(uri(path)).timeout(timeout);
      req.followRedirects = false;
      req.headers.contentType = ContentType.json;
      headers?.forEach((k, v) => req.headers.set(k, v));
      req.write(jsonEncode(payload));
      final res = await req.close().timeout(timeout);
      final body = await res.transform(utf8.decoder).join();
      final decoded = jsonDecode(body);
      final map = decoded is Map<String, dynamic> ? decoded : null;
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return (status: res.statusCode, data: map, error: null);
      }
      return (
        status: res.statusCode,
        data: map,
        error: map?['error']?.toString() ?? 'Request failed (${res.statusCode})',
      );
    } on SocketException {
      return (
        status: 0,
        data: null,
        error: 'Cannot reach PaperOne server at $baseUrl. Check your internet connection and try again.',
      );
    } catch (e) {
      return (status: 0, data: null, error: 'Connection error: $e');
    } finally {
      client.close(force: true);
    }
  }

  Future<bool> deleteJson(String path, {Map<String, String>? headers}) async {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 4);
    try {
      final req = await client.deleteUrl(uri(path)).timeout(const Duration(seconds: 6));
      headers?.forEach((k, v) => req.headers.set(k, v));
      final res = await req.close().timeout(const Duration(seconds: 6));
      return res.statusCode >= 200 && res.statusCode < 300;
    } catch (_) {
      return false;
    } finally {
      client.close(force: true);
    }
  }

  /// Subscribes to live server-sent events (`GET /api/events`) for instant
  /// announcements, new batches, tests, taxonomy, layout and policy updates.
  Stream<Map<String, dynamic>> streamEvents() async* {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 6);
    try {
      final req = await client
          .getUrl(uri('/api/events'))
          .timeout(const Duration(seconds: 8));
      req.followRedirects = false;
      req.headers.set(HttpHeaders.acceptHeader, 'text/event-stream');
      final res = await req.close().timeout(const Duration(seconds: 10));
      if (res.statusCode < 200 || res.statusCode >= 300) return;
      var buffer = '';
      await for (final chunk in res.transform(utf8.decoder)) {
        buffer += chunk;
        while (true) {
          final nl = buffer.indexOf('\n');
          if (nl == -1) break;
          final line = buffer.substring(0, nl).trim();
          buffer = buffer.substring(nl + 1);
          if (!line.startsWith('data:')) continue;
          final raw = line.substring(5).trim();
          if (raw.isEmpty) continue;
          try {
            final parsed = jsonDecode(raw);
            if (parsed is Map<String, dynamic>) yield parsed;
          } catch (_) {
            // Skip malformed frames / keep-alive pings
          }
        }
      }
    } finally {
      client.close(force: true);
    }
  }

  /// Streams SSE token chunks from `POST /api/ai/stream`.
  Stream<String> streamPostChat(Map<String, dynamic> payload) async* {
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 5);
    try {
      final req = await client
          .postUrl(uri('/api/ai/stream'))
          .timeout(const Duration(seconds: 12));
      req.headers.contentType = ContentType.json;
      req.headers.set(HttpHeaders.acceptHeader, 'text/event-stream');
      req.write(jsonEncode(payload));
      final res = await req.close().timeout(const Duration(seconds: 15));
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return;
      }
      var buffer = '';
      await for (final chunk in res.transform(utf8.decoder)) {
        buffer += chunk;
        while (true) {
          final nl = buffer.indexOf('\n');
          if (nl == -1) break;
          final line = buffer.substring(0, nl).trim();
          buffer = buffer.substring(nl + 1);
          if (!line.startsWith('data:')) continue;
          final data = line.substring(5).trim();
          if (data.isEmpty || data == '[DONE]') continue;
          try {
            final parsed = jsonDecode(data) as Map<String, dynamic>;
            final choices = parsed['choices'];
            if (choices is List && choices.isNotEmpty) {
              final delta = choices.first['delta'];
              final content = delta is Map ? delta['content'] : null;
              if (content is String && content.isNotEmpty) {
                yield content;
              }
            }
          } catch (_) {
            // Skip partial/keep-alive frames
          }
        }
      }
    } finally {
      client.close(force: true);
    }
  }
}

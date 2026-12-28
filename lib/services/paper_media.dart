import 'dart:typed_data' show BytesBuilder;
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;
import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import '../models/edtech_models.dart';

class PaperMedia {
  static Directory? _directory;
  static final _pending = <String, Future<File>>{};
  static const _maxBytes = 12 * 1024 * 1024;

  static Future<void> init() async {
    final root = await getApplicationSupportDirectory();
    _directory = await Directory(
      '${root.path}/exam-images',
    ).create(recursive: true);
  }

  static File? local(String url) {
    if (_directory == null) return null;
    final file = File(
      '${_directory!.path}/${sha256.convert(utf8.encode(url))}',
    );
    return file.existsSync() ? file : null;
  }

  static Set<String> urls(MockTest test) => <String>{
    for (final q in test.questions) ...[
      ?q.imageUrl,
      ?q.explanationImageUrl,
      ...?q.optionImageUrls?.whereType<String>(),
    ],
  }..removeWhere((e) => e.isEmpty || e.startsWith('asset://'));

  static Future<File> fetch(String url) {
    final hit = local(url);
    if (hit != null) return Future.value(hit);
    return _pending.putIfAbsent(
      url,
      () => _download(url).whenComplete(() {
        // Returning remove's value here would wait on this very future.
        _pending.remove(url);
      }),
    );
  }

  static Future<File> _download(String url) async {
    if (_directory == null) await init();
    final path = '${_directory!.path}/${sha256.convert(utf8.encode(url))}';
    final tmp = File('$path.part');
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 7);
    try {
      final response = await (await client.getUrl(
        Uri.parse(url),
      )).close().timeout(const Duration(seconds: 12));
      if (response.statusCode != 200 || response.contentLength > _maxBytes) {
        throw const FormatException('Image not available');
      }
      final bytes = BytesBuilder(copy: false);
      await for (final chunk in response.timeout(const Duration(seconds: 10))) {
        if (bytes.length + chunk.length > _maxBytes) {
          throw const FormatException('Image too large');
        }
        bytes.add(chunk);
      }
      final data = bytes.takeBytes();
      final codec = await ui.instantiateImageCodec(data, targetWidth: 32);
      try {
        final frame = await codec.getNextFrame();
        frame.image.dispose();
      } finally {
        codec.dispose();
      }
      await tmp.writeAsBytes(data, flush: true);
      return await tmp.rename(path);
    } finally {
      client.close(force: true);
      if (await tmp.exists()) await tmp.delete();
    }
  }

  static Future<String> dataUri(Uint8List? bytes, String? url) async {
    if (bytes == null && url != null && url.startsWith('asset://')) {
      final data = await rootBundle.load(url.substring(8));
      bytes = data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes);
    } else if (bytes == null && url != null && url.isNotEmpty) {
      bytes = await (await fetch(url)).readAsBytes();
    }
    if (bytes == null || bytes.isEmpty || bytes.length > 4 * 1024 * 1024) {
      throw const FormatException('Image unavailable or over 4 MB');
    }
    final type = switch (bytes.first) {
      137 => 'png',
      255 => 'jpeg',
      71 => 'gif',
      82 => 'webp',
      _ => throw const FormatException('Unsupported image'),
    };
    return 'data:image/$type;base64,${base64Encode(bytes)}';
  }

  static Future<int> store(
    MockTest paper,
    void Function(int, int) progress,
  ) async {
    final items = urls(paper).toList();
    int done = 0, failed = 0;
    Future<void> worker() async {
      while (items.isNotEmpty) {
        final url = items.removeLast();
        try {
          await fetch(url);
        } catch (_) {
          failed++;
        }
        progress(++done, failed);
      }
    }

    await Future.wait(List.generate(3, (_) => worker()));
    return failed;
  }
}

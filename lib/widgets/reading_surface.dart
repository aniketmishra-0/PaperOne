import 'dart:ui' as ui;
import 'package:material_ui/material_ui.dart';

/// Convert paper white to the exam background and ink to soft white.
/// Subtract the same luminance from each channel to retain colour differences.
class ReadingSurface extends StatelessWidget {
  const ReadingSurface({super.key, required this.night, required this.child});
  final bool night;
  final Widget child;
  static const _night = ColorFilter.matrix([
    .44,
    -1.12,
    -.20,
    0,
    240,
    -.56,
    -.12,
    -.20,
    0,
    241,
    -.56,
    -1.12,
    .80,
    0,
    243,
    0,
    0,
    0,
    1,
    0,
  ]);
  static const _normal = ColorFilter.matrix([
    1,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
  ]);
  @override
  Widget build(BuildContext context) => ColorFiltered(
    colorFilter: night ? _night : _normal,
    child: ColoredBox(color: Colors.white, child: child),
  );
}

/// Sample the decoded image at thumbnail size. Preserve photographs, coloured
/// charts and already dark pages. No modification of the underlying file.
class PaperImage extends StatefulWidget {
  const PaperImage({
    super.key,
    required this.source,
    required this.dark,
    this.expanded = false,
  });
  final ImageProvider source;
  final bool dark, expanded;
  @override
  State<PaperImage> createState() => _PaperImageState();
}

class _PaperImageState extends State<PaperImage> {
  static final _scans = Expando<bool>('paper-image-style');
  ImageStream? _stream;
  ImageStreamListener? _listener;
  Object? _key;
  bool? _scan;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _resolve();
  }

  @override
  void didUpdateWidget(PaperImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.source != widget.source || oldWidget.dark != widget.dark) {
      _resolve();
    }
  }

  void _detach() {
    if (_listener != null) _stream?.removeListener(_listener!);
    _stream = null;
    _listener = null;
  }

  void _resolve() {
    if (!widget.dark) {
      _detach();
      _key = null;
      _scan = null;
      return;
    }
    final stream = widget.source.resolve(
      createLocalImageConfiguration(context),
    );
    if (_key == stream.key) return;
    _detach();
    final key = _key = stream.key;
    _scan = _scans[key];
    if (_scan != null) return;
    _stream = stream;
    _listener = ImageStreamListener(
      (info, _) async {
        _detach();
        bool scan = false;
        try {
          scan = await _isScan(info.image);
        } catch (_) {
          // Some platforms restrict image sampling. Keep the original colours.
        } finally {
          info.dispose();
        }
        _scans[key] = scan;
        if (mounted && _key == key) setState(() => _scan = scan);
      },
      onError: (Object error, StackTrace? stack) {
        _detach();
        if (mounted && _key == key) _scan = false;
      },
    );
    stream.addListener(_listener!);
  }

  static Future<bool> _isScan(ui.Image image) async {
    const size = 40;
    const area = Rect.fromLTWH(0, 0, 40, 40);
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    canvas.drawColor(Colors.white, BlendMode.src);
    canvas.drawImageRect(
      image,
      Rect.fromLTWH(0, 0, image.width.toDouble(), image.height.toDouble()),
      area,
      Paint()..filterQuality = FilterQuality.medium,
    );
    final picture = recorder.endRecording();
    final thumb = picture.toImageSync(size, size);
    picture.dispose();
    try {
      final pixels = await thumb.toByteData(format: ui.ImageByteFormat.rawRgba);
      if (pixels == null) return false;
      var paper = 0, coloured = 0;
      for (int i = 0; i < pixels.lengthInBytes; i += 4) {
        final r = pixels.getUint8(i),
            g = pixels.getUint8(i + 1),
            b = pixels.getUint8(i + 2);
        if (r > 200 && g > 200 && b > 200) paper++;
        if ((r - g).abs() > 28 || (g - b).abs() > 28 || (r - b).abs() > 28) {
          coloured++;
        }
      }
      return paper > size * size * .45 && coloured < size * size * .035;
    } finally {
      thumb.dispose();
    }
  }

  @override
  void dispose() {
    _detach();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ReadingSurface(
      night: widget.dark && _scan != false,
      child: Padding(
        padding: EdgeInsets.all(widget.expanded ? 0 : 4),
        child: Image(
          image: widget.source,
          width: double.infinity,
          fit: BoxFit.contain,
          filterQuality: FilterQuality.medium,
          errorBuilder: (_, _, _) => const Center(
            child: Text(
              'Image unavailable',
              style: TextStyle(color: Colors.black),
            ),
          ),
        ),
      ),
    );
  }
}

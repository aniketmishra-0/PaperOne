import 'dart:collection';
import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';
import 'package:crypto/crypto.dart';
import 'package:file_selector/file_selector.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import 'package:pdfx/pdfx.dart' as pdf;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/edtech_models.dart';
import '../services/batch_pdfs.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/reading_surface.dart';

void openStudyPdf(BuildContext context, StudyNote note) {
  Navigator.of(
    context,
  ).push(MaterialPageRoute<void>(builder: (_) => PdfReaderScreen(note: note)));
}

Future<void> pickStudyPdf(BuildContext context) async {
  const pdfType = XTypeGroup(
    label: 'PDF',
    extensions: ['pdf'],
    mimeTypes: ['application/pdf'],
    uniformTypeIdentifiers: ['com.adobe.pdf'],
  );
  try {
    final file = await openFile(acceptedTypeGroups: const [pdfType]);
    if (file == null || !context.mounted) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PdfReaderScreen.local(file: file),
      ),
    );
  } catch (_) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Unable to open this file. Choose an accessible PDF.'),
        ),
      );
    }
  }
}

class PdfReaderScreen extends StatefulWidget {
  const PdfReaderScreen({super.key, required StudyNote this.note})
      : file = null,
        batchPdf = null,
        bytes = null;
  const PdfReaderScreen.local({super.key, required XFile this.file})
      : note = null,
        batchPdf = null,
        bytes = null;
  const PdfReaderScreen.batch({
    super.key,
    required BatchPdf this.batchPdf,
    required Uint8List this.bytes,
  })  : file = null,
        note = null;

  final Uint8List? bytes;
  final BatchPdf? batchPdf;
  final StudyNote? note;
  final XFile? file;

  @override
  State<PdfReaderScreen> createState() => _PdfReaderScreenState();
}

class _PdfReaderScreenState extends State<PdfReaderScreen>
    with SingleTickerProviderStateMixin {
  pdf.PdfDocument? _document;
  SharedPreferences? _prefs;
  final ScrollController _vCtrl = ScrollController();
  final ScrollController _hCtrl = ScrollController();

  // Direct pointer tracking bypasses the gesture arena so pinch zoom NEVER
  // fights with ListView vertical scrolling or gets cancelled mid-gesture.
  final Map<int, Offset> _pointers = {};
  bool _isPinching = false;
  double _zoomScale = 1.0;
  double _pinchStartScale = 1.0;
  double _pinchStartSpan = 1.0;
  double _pinchAnchorX = 0.0;
  double _pinchAnchorY = 0.0;

  // Smooth animated zoom (used for double-tap & +/- / Reset buttons).
  late final AnimationController _zoomAnimCtrl;
  double _animStartScale = 1.0;
  double _animEndScale = 1.0;
  double _animAnchorX = 0.0;
  double _animAnchorY = 0.0;
  double _animTapX = 0.0;
  double _animTapY = 0.0;
  Offset _doubleTapPos = Offset.zero;

  // Serialized page render pipeline prevents native PDFKit/PdfRenderer races.
  Future<void> _renderQueue = Future.value();
  final LinkedHashMap<int, ({Uint8List bytes, int width})> _pageCache =
      LinkedHashMap();
  final Set<int> _inFlight = {};
  final Map<int, double> _pageAspects = {};
  static const int _maxCachedPages = 16;

  bool _failed = false;
  bool _loading = true;
  bool? _night;
  bool _chromeVisible = true;
  int _page = 1;
  int _count = 0;
  double _viewportWidth = 390;
  double _viewportHeight = 800;
  double _topPad = 0;
  double _bottomPad = 0;
  double? _scrubValue;
  late String _key;
  late final String _profile;
  bool _started = false;
  BatchPdfs? _access;
  bool _locked = false;

  bool get _isZoomed => _zoomScale > 1.03;

  void _checkAccess() {
    final batch = widget.batchPdf;
    if (mounted && batch != null && !_locked && !_access!.readable(batch)) {
      setState(() => _locked = true);
    }
  }

  @override
  void initState() {
    super.initState();
    _zoomAnimCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
    )..addListener(_tickZoomAnimation);
    _zoomAnimCtrl.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        _refreshSharpVisiblePages();
      }
    });
    _vCtrl.addListener(_onScroll);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    final app = AppStateScope.of(context);
    _profile = app.localProfile;
    if (widget.batchPdf?.paid == true) {
      _access = app.pdfs;
      _access!.addListener(_checkAccess);
    }
    _open();
  }

  double get _scaledContentWidth => _viewportWidth * _zoomScale;

  double _pageDisplayWidth(double scale) =>
      math.max(200.0, (_viewportWidth * scale) - 20.0);

  double _estimatedItemExtent(int index, {double? scale}) {
    final s = scale ?? _zoomScale;
    final pageNum = index + 1;
    final aspect = _pageAspects[pageNum] ?? (1 / 1.414);
    final pageW = _pageDisplayWidth(s);
    return (pageW / aspect) + 14.0;
  }

  double _offsetForPage(int pageNumber, {double? scale}) {
    var offset = 0.0;
    for (var i = 0; i < pageNumber - 1; i++) {
      offset += _estimatedItemExtent(i, scale: scale);
    }
    return offset;
  }

  void _applyZoomAndScroll(double nextScale, double targetX, double targetY) {
    final clampedScale = nextScale.clamp(1.0, 4.0);
    setState(() => _zoomScale = clampedScale);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (_hCtrl.hasClients) {
        final maxH = _hCtrl.position.maxScrollExtent;
        final x = clampedScale <= 1.03 ? 0.0 : targetX.clamp(0.0, maxH);
        if ((_hCtrl.offset - x).abs() > 0.5) _hCtrl.jumpTo(x);
      }
      if (_vCtrl.hasClients) {
        final maxV = _vCtrl.position.maxScrollExtent;
        final y = targetY.clamp(0.0, maxV);
        if ((_vCtrl.offset - y).abs() > 0.5) _vCtrl.jumpTo(y);
      }
    });
  }

  void _tickZoomAnimation() {
    final t = Curves.easeOutCubic.transform(_zoomAnimCtrl.value);
    final nextScale = _animStartScale + (_animEndScale - _animStartScale) * t;
    final ratio = nextScale / _animStartScale;
    final targetX = nextScale <= 1.03
        ? 0.0
        : (_animAnchorX * ratio) - _animTapX;
    final targetY = (_animAnchorY * ratio) - _animTapY;
    _applyZoomAndScroll(nextScale, targetX, targetY);
  }

  void _animateZoomTo(double targetScale, {Offset? focalPoint}) {
    final clamped = targetScale.clamp(1.0, 4.0);
    final focal = focalPoint ?? Offset(_viewportWidth / 2, _viewportHeight / 2);
    final curV = _vCtrl.hasClients ? _vCtrl.offset : 0.0;
    final curH = _hCtrl.hasClients ? _hCtrl.offset : 0.0;
    final topPad = _topPad + 74;
    _animStartScale = _zoomScale;
    _animEndScale = clamped;
    _animTapX = focal.dx;
    _animTapY = focal.dy - topPad;
    _animAnchorX = curH + _animTapX;
    _animAnchorY = curV + _animTapY;
    _zoomAnimCtrl.forward(from: 0);
  }

  void _handleDoubleTap() {
    if (_isZoomed) {
      _animateZoomTo(1.0, focalPoint: _doubleTapPos);
    } else {
      _animateZoomTo(2.25, focalPoint: _doubleTapPos);
    }
  }

  void _onPointerDown(PointerDownEvent e) {
    _zoomAnimCtrl.stop();
    _pointers[e.pointer] = e.localPosition;
    if (_pointers.length == 2) {
      final pts = _pointers.values.toList();
      final mid = (pts[0] + pts[1]) / 2;
      final curV = _vCtrl.hasClients ? _vCtrl.offset : 0.0;
      final curH = _hCtrl.hasClients ? _hCtrl.offset : 0.0;
      final topPad = _topPad + 74;
      _pinchStartScale = _zoomScale;
      _pinchStartSpan = math.max(12.0, (pts[1] - pts[0]).distance);
      _pinchAnchorX = curH + mid.dx;
      _pinchAnchorY = curV + (mid.dy - topPad);
      setState(() => _isPinching = true);
    }
  }

  void _onPointerMove(PointerMoveEvent e) {
    if (!_pointers.containsKey(e.pointer)) return;
    _pointers[e.pointer] = e.localPosition;
    if (_pointers.length >= 2 && _isPinching) {
      final pts = _pointers.values.toList();
      final span = math.max(12.0, (pts[1] - pts[0]).distance);
      final mid = (pts[0] + pts[1]) / 2;
      final topPad = _topPad + 74;
      final nextScale =
          (_pinchStartScale * (span / _pinchStartSpan)).clamp(1.0, 4.0);
      final ratio = nextScale / _pinchStartScale;
      final targetX = (_pinchAnchorX * ratio) - mid.dx;
      final targetY = (_pinchAnchorY * ratio) - (mid.dy - topPad);
      _applyZoomAndScroll(nextScale, targetX, targetY);
    }
  }

  void _onPointerEnd(PointerEvent e) {
    _pointers.remove(e.pointer);
    if (_pointers.length < 2 && _isPinching) {
      setState(() => _isPinching = false);
      if (_zoomScale < 1.07) {
        _animateZoomTo(1.0);
      } else {
        _refreshSharpVisiblePages();
      }
    }
  }

  void _refreshSharpVisiblePages() {
    if (_count <= 0) return;
    _requestPage(_page, forceSharp: true);
    if (_page < _count) _requestPage(_page + 1, forceSharp: true);
    if (_page > 1) _requestPage(_page - 1, forceSharp: true);
  }

  void _onScroll() {
    if (!_vCtrl.hasClients || _count <= 0) return;
    final pos = _vCtrl.position;
    final probe = pos.pixels + (pos.viewportDimension * 0.35);
    var acc = 0.0;
    var active = 1;
    for (var i = 0; i < _count; i++) {
      final ext = _estimatedItemExtent(i);
      if (probe < acc + ext) {
        active = i + 1;
        break;
      }
      acc += ext;
      active = _count;
    }
    if (active != _page) {
      _page = active;
      _prefs?.setInt(_key, active);
      if (mounted) setState(() {});
    }
  }

  Future<void> _open() async {
    setState(() {
      _loading = true;
      _failed = false;
    });
    try {
      try {
        _prefs = await SharedPreferences.getInstance();
      } catch (_) {
        // Reading still works without saved page persistence.
      }
      if (!mounted) return;
      final file = widget.file;
      final source =
          widget.batchPdf?.id ??
          (file == null
              ? widget.note!.pdfAsset
              : sha256
                  .convert(utf8.encode('${file.name}/${await file.length()}'))
                  .toString());
      _key = 'paperone.pdf.$_profile.$source';
      if (!mounted) return;
      final doc = widget.bytes != null
          ? await pdf.PdfDocument.openData(widget.bytes!)
          : file == null
              ? await pdf.PdfDocument.openAsset(source)
              : kIsWeb
                  ? await pdf.PdfDocument.openData(await file.readAsBytes())
                  : await pdf.PdfDocument.openFile(file.path);
      if (!mounted || doc.pagesCount == 0) {
        await doc.close();
        if (mounted) {
          setState(() {
            _failed = true;
            _loading = false;
          });
        }
        return;
      }
      _document?.close();
      _document = doc;
      _count = doc.pagesCount;
      _pageCache.clear();
      _inFlight.clear();
      _pageAspects.clear();
      _zoomScale = 1.0;
      _page = (_prefs?.getInt(_key) ?? 1).clamp(1, _count);
      if (mounted) {
        setState(() => _loading = false);
        _requestPage(_page);
        if (_page < _count) _requestPage(_page + 1);
        if (_page > 1) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted || !_vCtrl.hasClients) return;
            final target = _offsetForPage(_page)
                .clamp(0.0, _vCtrl.position.maxScrollExtent);
            _vCtrl.jumpTo(target);
          });
        }
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _failed = true;
          _loading = false;
        });
      }
    }
  }

  int _desiredRenderWidth() {
    final raw = _viewportWidth * math.min(_zoomScale, 2.2) * 1.9;
    return raw.clamp(960.0, 2200.0).round();
  }

  void _requestPage(int pageNumber, {bool forceSharp = false}) {
    final doc = _document;
    if (doc == null || pageNumber < 1 || pageNumber > _count) return;
    final desiredW = _desiredRenderWidth();
    final existing = _pageCache[pageNumber];
    if (existing != null) {
      if (!forceSharp || existing.width >= desiredW - 180) {
        _pageCache.remove(pageNumber);
        _pageCache[pageNumber] = existing;
        return;
      }
    }
    if (!_inFlight.add(pageNumber)) return;

    _renderQueue = _renderQueue.then((_) async {
      if (!mounted || _document != doc) {
        _inFlight.remove(pageNumber);
        return;
      }
      pdf.PdfPage? page;
      try {
        page = await doc.getPage(pageNumber);
        final w = page.width <= 0 ? 595.0 : page.width;
        final h = page.height <= 0 ? 842.0 : page.height;
        final aspect = w / h;
        final img = await page.render(
          width: desiredW.toDouble(),
          height: (desiredW / aspect).roundToDouble(),
          format: pdf.PdfPageImageFormat.jpeg,
          backgroundColor: '#FFFFFF',
          quality: 90,
        );
        if (!mounted || _document != doc) return;
        _pageAspects[pageNumber] = aspect;
        if (img != null && img.bytes.isNotEmpty) {
          _pageCache.remove(pageNumber);
          _pageCache[pageNumber] = (bytes: img.bytes, width: desiredW);
          while (_pageCache.length > _maxCachedPages) {
            _pageCache.remove(_pageCache.keys.first);
          }
          setState(() {});
        }
      } catch (_) {
        // Leave clean placeholder if a single page fails to render.
      } finally {
        _inFlight.remove(pageNumber);
        try {
          await page?.close();
        } catch (_) {}
      }
    });
  }

  @override
  void dispose() {
    _access?.removeListener(_checkAccess);
    _zoomAnimCtrl.dispose();
    _vCtrl.dispose();
    _hCtrl.dispose();
    final doc = _document;
    _document = null;
    _renderQueue = _renderQueue.then((_) async {
      try {
        await doc?.close();
      } catch (_) {}
    });
    super.dispose();
  }

  void _go(int pageNumber, {bool animate = true}) {
    if (_count <= 0) return;
    final targetPage = pageNumber.clamp(1, _count);
    setState(() => _page = targetPage);
    _prefs?.setInt(_key, targetPage);
    _requestPage(targetPage);
    if (targetPage < _count) _requestPage(targetPage + 1);
    if (!_vCtrl.hasClients) return;
    final offset = _offsetForPage(targetPage)
        .clamp(0.0, _vCtrl.position.maxScrollExtent);
    if (animate) {
      _vCtrl.animateTo(
        offset,
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
      );
    } else {
      _vCtrl.jumpTo(offset);
    }
  }

  Future<void> _jump(bool hi) async {
    final number = await showModalBottomSheet<int>(
      context: context,
      useSafeArea: true,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: GridView.builder(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 18),
          shrinkWrap: true,
          itemCount: _count,
          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
            maxCrossAxisExtent: 80,
            mainAxisExtent: 52,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
          ),
          itemBuilder: (_, i) => SoftTap(
            selected: _page == i + 1,
            borderRadius: 14,
            elevation: .4,
            onTap: () => Navigator.pop(ctx, i + 1),
            child: Center(
              child: Text(
                '${i + 1}',
                semanticsLabel: '${hi ? "पेज" : "Page"} ${i + 1}',
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ),
      ),
    );
    if (mounted && number != null) _go(number);
  }

  Future<void> _handleBatchDownload(
    BuildContext context,
    AppState app,
    BatchPdf batch,
    bool available,
    bool hi,
  ) async {
    if (available) {
      final remove = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(hi ? 'डाउनलोड हटाएँ?' : 'Remove offline copy?'),
          content: Text(batch.title),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(hi ? 'रखें' : 'Keep'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(hi ? 'हटाएँ' : 'Remove'),
            ),
          ],
        ),
      );
      if (remove == true) {
        await app.pdfs.remove(batch);
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                hi ? 'ऑफ़लाइन कॉपी हटाई गई' : 'Removed from Offline Downloads',
              ),
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
      }
      return;
    }
    try {
      await app.pdfs.obtain(batch, save: true, opened: widget.bytes);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              hi ? 'ऑफ़लाइन सेव हो गया' : 'Saved for offline reading',
            ),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              hi
                  ? 'कनेक्शन और स्टोरेज जाँचें।'
                  : 'Check batch access, connection and free space.',
            ),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final note = widget.note;
    final batch = widget.batchPdf;
    final savedNote = note != null && app.isNoteSaved(note.id);
    if (_locked || (batch != null && !app.pdfs.readable(batch))) {
      return Scaffold(
        backgroundColor: p.background,
        appBar: AppBar(backgroundColor: p.background),
        body: const Center(child: Text('Reconnect and verify batch access.')),
      );
    }
    final night = _night ?? p.isDark;
    final canvasColor =
        night ? const Color(0xFF101216) : const Color(0xFFEAECEF);
    final insets = MediaQuery.paddingOf(context);
    _topPad = insets.top;
    _bottomPad = insets.bottom;

    return Scaffold(
      backgroundColor: canvasColor,
      body: LayoutBuilder(
        builder: (context, constraints) {
          _viewportWidth = constraints.maxWidth.clamp(280.0, 1100.0);
          _viewportHeight = constraints.maxHeight;
          final contentW = _scaledContentWidth;
          final pageW = _pageDisplayWidth(_zoomScale);
          return Stack(
            children: [
              // True full-document 2D scrollable + pinch/double-tap zoom PDF canvas.
              // Zooming widens every page smoothly so you can scroll ALL pages
              // vertically AND pan horizontally without ever getting stuck.
              Positioned.fill(
                child: _failed
                    ? Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.picture_as_pdf_outlined,
                              size: 42,
                              color: p.textMuted,
                            ),
                            const SizedBox(height: 10),
                            Text(
                              hi
                                  ? 'PDF नहीं खुल पाई।'
                                  : 'Could not open this PDF.',
                              style: TextStyle(color: p.textPrimary),
                            ),
                            const SizedBox(height: 8),
                            TextButton.icon(
                              icon: const Icon(Icons.refresh_rounded),
                              label: Text(hi ? 'फिर कोशिश करें' : 'Retry'),
                              onPressed: _open,
                            ),
                          ],
                        ),
                      )
                    : _loading
                        ? Center(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                CircularProgressIndicator(color: p.accent),
                                const SizedBox(height: 12),
                                Text(
                                  hi ? 'PDF लोड हो रही है…' : 'Opening PDF…',
                                  style: TextStyle(
                                    fontSize: 13,
                                    color: p.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          )
                        : Listener(
                            behavior: HitTestBehavior.translucent,
                            onPointerDown: _onPointerDown,
                            onPointerMove: _onPointerMove,
                            onPointerUp: _onPointerEnd,
                            onPointerCancel: _onPointerEnd,
                            child: GestureDetector(
                              behavior: HitTestBehavior.translucent,
                              onTap: () => setState(
                                () => _chromeVisible = !_chromeVisible,
                              ),
                              onDoubleTapDown: (d) =>
                                  _doubleTapPos = d.localPosition,
                              onDoubleTap: _handleDoubleTap,
                              child: SingleChildScrollView(
                                controller: _hCtrl,
                                scrollDirection: Axis.horizontal,
                                physics: _isZoomed && !_isPinching
                                    ? null
                                    : const NeverScrollableScrollPhysics(),
                                child: SizedBox(
                                  width: contentW,
                                  height: _viewportHeight,
                                  child: ListView.builder(
                                    controller: _vCtrl,
                                    physics: _isPinching
                                        ? const NeverScrollableScrollPhysics()
                                        : null,
                                    scrollCacheExtent:
                                        const ScrollCacheExtent.pixels(1200),
                                    padding: EdgeInsets.fromLTRB(
                                      10,
                                      _topPad + 74,
                                      10,
                                      _bottomPad + 104,
                                    ),
                                    itemCount: _count,
                                    itemBuilder: (context, index) {
                                      final pageNum = index + 1;
                                      final entry = _pageCache[pageNum];
                                      if (entry == null) _requestPage(pageNum);
                                      final aspect =
                                          _pageAspects[pageNum] ?? (1 / 1.414);
                                      return Padding(
                                        padding:
                                            const EdgeInsets.only(bottom: 14),
                                        child: Center(
                                          child: SizedBox(
                                            width: pageW,
                                            child: DecoratedBox(
                                              decoration: BoxDecoration(
                                                color: night
                                                    ? const Color(0xFF181B20)
                                                    : Colors.white,
                                                borderRadius:
                                                    BorderRadius.circular(10),
                                                boxShadow: [
                                                  BoxShadow(
                                                    color: Colors.black
                                                        .withValues(
                                                      alpha:
                                                          night ? 0.35 : 0.08,
                                                    ),
                                                    blurRadius: 12,
                                                    offset: const Offset(0, 4),
                                                  ),
                                                ],
                                              ),
                                              child: ClipRRect(
                                                borderRadius:
                                                    BorderRadius.circular(10),
                                                child: AspectRatio(
                                                  aspectRatio: aspect,
                                                  child: entry == null
                                                      ? Container(
                                                          color: night
                                                              ? const Color(
                                                                  0xFF1A1D23,
                                                                )
                                                              : Colors.white,
                                                          child: Center(
                                                            child: Text(
                                                              '$pageNum',
                                                              style: TextStyle(
                                                                fontSize: 18,
                                                                fontWeight:
                                                                    FontWeight
                                                                        .w700,
                                                                color: p
                                                                    .textMuted
                                                                    .withValues(
                                                                  alpha: 0.45,
                                                                ),
                                                              ),
                                                            ),
                                                          ),
                                                        )
                                                      : ReadingSurface(
                                                          night: night,
                                                          child: Image.memory(
                                                            entry.bytes,
                                                            fit: BoxFit.contain,
                                                            gaplessPlayback:
                                                                true,
                                                            filterQuality:
                                                                FilterQuality
                                                                    .medium,
                                                          ),
                                                        ),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                                ),
                              ),
                            ),
                          ),
              ),

              // Top floating frosted toolbar with Download / Save Offline action
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: IgnorePointer(
                  ignoring: !_chromeVisible,
                  child: AnimatedSlide(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    offset:
                        _chromeVisible ? Offset.zero : const Offset(0, -1.2),
                    child: AnimatedOpacity(
                      duration: const Duration(milliseconds: 180),
                      opacity: _chromeVisible ? 1 : 0,
                      child: Container(
                        padding: EdgeInsets.fromLTRB(
                          12,
                          insets.top + 8,
                          12,
                          10,
                        ),
                        decoration: BoxDecoration(
                          color: p.background.withValues(alpha: 0.94),
                          border: Border(
                            bottom: BorderSide(
                              color: p.divider.withValues(alpha: 0.65),
                            ),
                          ),
                        ),
                        child: Row(
                          children: [
                            IconButton(
                              tooltip: hi ? 'वापस' : 'Back',
                              onPressed: () => Navigator.pop(context),
                              icon: Icon(
                                Icons.arrow_back_rounded,
                                color: p.textPrimary,
                              ),
                            ),
                            const SizedBox(width: 2),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    batch?.title ??
                                        note?.title ??
                                        widget.file!.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                  if (_count > 0)
                                    Text(
                                      '${hi ? "पेज" : "Page"} $_page / $_count${batch != null && app.pdfs.has(batch) ? (hi ? " · ऑफ़लाइन सेव" : " · Saved offline") : ""}',
                                      maxLines: 1,
                                      style: TextStyle(
                                        fontSize: 11.5,
                                        color: p.textSecondary,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            IconButton(
                              tooltip: night
                                  ? (hi ? 'मूल पेज' : 'Original pages')
                                  : (hi ? 'डार्क पेज' : 'Dark pages'),
                              onPressed: () => setState(() => _night = !night),
                              icon: Icon(
                                night
                                    ? Icons.light_mode_outlined
                                    : Icons.dark_mode_outlined,
                                color: p.textPrimary,
                              ),
                            ),
                            if (batch != null)
                              ListenableBuilder(
                                listenable: app.pdfs,
                                builder: (context, _) {
                                  final available = app.pdfs.has(batch);
                                  final busy =
                                      app.pdfs.busy.contains(batch.id);
                                  return Padding(
                                    padding: const EdgeInsets.only(left: 2),
                                    child: busy
                                        ? const Padding(
                                            padding: EdgeInsets.all(12),
                                            child: SizedBox.square(
                                              dimension: 20,
                                              child: CircularProgressIndicator(
                                                strokeWidth: 2,
                                              ),
                                            ),
                                          )
                                        : FilledButton.tonalIcon(
                                            style: FilledButton.styleFrom(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                horizontal: 12,
                                                vertical: 8,
                                              ),
                                              minimumSize: const Size(0, 36),
                                              backgroundColor: available
                                                  ? p.success.withValues(
                                                      alpha: 0.16,
                                                    )
                                                  : p.accent,
                                              foregroundColor: available
                                                  ? p.success
                                                  : p.onAccent,
                                            ),
                                            onPressed: () =>
                                                _handleBatchDownload(
                                              context,
                                              app,
                                              batch,
                                              available,
                                              hi,
                                            ),
                                            icon: Icon(
                                              available
                                                  ? Icons.offline_pin_rounded
                                                  : Icons.download_rounded,
                                              size: 17,
                                            ),
                                            label: Text(
                                              available
                                                  ? (hi ? 'सेव्ड' : 'Saved')
                                                  : (hi ? 'डाउनलोड' : 'Save'),
                                              style: const TextStyle(
                                                fontSize: 12.5,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ),
                                  );
                                },
                              ),
                            if (note != null)
                              IconButton(
                                tooltip: savedNote
                                    ? (hi
                                        ? 'बुकमार्क हटाएँ'
                                        : 'Remove bookmark')
                                    : (hi
                                        ? 'ऑफ़लाइन सेव करें'
                                        : 'Save offline'),
                                icon: Icon(
                                  savedNote
                                      ? Icons.bookmark_rounded
                                      : Icons.download_rounded,
                                  color: savedNote ? p.accent : p.textPrimary,
                                ),
                                onPressed: () {
                                  app.toggleNoteSaved(note.id);
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        savedNote
                                            ? (hi
                                                ? 'बुकमार्क हटाया गया'
                                                : 'Removed from saved PDFs')
                                            : (hi
                                                ? 'ऑफ़लाइन सेव हो गया'
                                                : 'Saved offline'),
                                      ),
                                      behavior: SnackBarBehavior.floating,
                                    ),
                                  );
                                },
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),

              // Floating zoom controls chip when zoomed in (-  225%  +  Reset)
              if (_isZoomed)
                Positioned(
                  top: insets.top + (_chromeVisible ? 76 : 16),
                  right: 14,
                  child: SoftGlass(
                    borderRadius: 99,
                    crystal: true,
                    forceBlur: true,
                    blurSigma: 14,
                    elevation: 0.72,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 3,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints(
                            minWidth: 32,
                            minHeight: 32,
                          ),
                          tooltip: 'Zoom out',
                          onPressed: () => _animateZoomTo(_zoomScale - 0.5),
                          icon: Icon(
                            Icons.remove_rounded,
                            size: 17,
                            color: p.textPrimary,
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: Text(
                            '${(_zoomScale * 100).round()}%',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: p.textPrimary,
                            ),
                          ),
                        ),
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints(
                            minWidth: 32,
                            minHeight: 32,
                          ),
                          tooltip: 'Zoom in',
                          onPressed: _zoomScale < 4.0
                              ? () => _animateZoomTo(_zoomScale + 0.5)
                              : null,
                          icon: Icon(
                            Icons.add_rounded,
                            size: 17,
                            color: p.textPrimary,
                          ),
                        ),
                        Container(
                          width: 1,
                          height: 18,
                          color: p.divider,
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                        ),
                        TextButton(
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            minimumSize: const Size(0, 30),
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () => _animateZoomTo(1.0),
                          child: Text(
                            'Reset',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: p.accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

              // Bottom floating page scrubber & jump pill
              if (_count > 0)
                Positioned(
                  bottom: 0,
                  left: 0,
                  right: 0,
                  child: IgnorePointer(
                    ignoring: !_chromeVisible,
                    child: AnimatedSlide(
                      duration: const Duration(milliseconds: 220),
                      curve: Curves.easeOutCubic,
                      offset: _chromeVisible
                          ? Offset.zero
                          : const Offset(0, 1.35),
                      child: AnimatedOpacity(
                        duration: const Duration(milliseconds: 180),
                        opacity: _chromeVisible ? 1 : 0,
                        child: SafeArea(
                          top: false,
                          minimum: const EdgeInsets.fromLTRB(14, 0, 14, 12),
                          child: Center(
                            heightFactor: 1.0,
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 520),
                              child: SoftGlass(
                                borderRadius: 28,
                                crystal: true,
                                forceBlur: true,
                                blurSigma: 16,
                                elevation: 0.8,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 5,
                                ),
                                child: Row(
                                  children: [
                                    IconButton(
                                      visualDensity: VisualDensity.compact,
                                      tooltip:
                                          hi ? 'पिछला पेज' : 'Previous page',
                                      onPressed: _page > 1
                                          ? () => _go(_page - 1)
                                          : null,
                                      icon: const Icon(
                                        Icons.chevron_left_rounded,
                                      ),
                                    ),
                                    if (_count > 1)
                                      Expanded(
                                        child: SliderTheme(
                                          data: SliderTheme.of(context)
                                              .copyWith(
                                            trackHeight: 3,
                                            thumbShape:
                                                const RoundSliderThumbShape(
                                              enabledThumbRadius: 7,
                                            ),
                                            overlayShape:
                                                const RoundSliderOverlayShape(
                                              overlayRadius: 14,
                                            ),
                                          ),
                                          child: Slider(
                                            min: 1,
                                            max: _count.toDouble(),
                                            divisions: _count - 1,
                                            value: (_scrubValue ??
                                                    _page.toDouble())
                                                .clamp(1, _count.toDouble()),
                                            activeColor: p.accent,
                                            onChanged: (v) =>
                                                setState(() => _scrubValue = v),
                                            onChangeEnd: (v) {
                                              setState(
                                                () => _scrubValue = null,
                                              );
                                              _go(v.round(), animate: false);
                                            },
                                          ),
                                        ),
                                      )
                                    else
                                      const Spacer(),
                                    SoftTap(
                                      elevation: .35,
                                      borderRadius: 16,
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 6,
                                      ),
                                      onTap: () => _jump(hi),
                                      child: Text(
                                        '${(_scrubValue ?? _page.toDouble()).round()} / $_count',
                                        maxLines: 1,
                                        style: TextStyle(
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w800,
                                          color: p.textPrimary,
                                        ),
                                      ),
                                    ),
                                    IconButton(
                                      visualDensity: VisualDensity.compact,
                                      tooltip: hi ? 'अगला पेज' : 'Next page',
                                      onPressed: _page < _count
                                          ? () => _go(_page + 1)
                                          : null,
                                      icon: const Icon(
                                        Icons.chevron_right_rounded,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

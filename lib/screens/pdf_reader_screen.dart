import 'dart:typed_data';
import 'package:flutter/foundation.dart' show kIsWeb;
import '../services/batch_pdfs.dart';
import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:file_selector/file_selector.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdfx/pdfx.dart' as pdf;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/reading_surface.dart';
import '../widgets/neumorphic.dart';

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
  }) : file = null,
       note = null;
  final Uint8List? bytes;
  final BatchPdf? batchPdf;
  final StudyNote? note;
  final XFile? file;
  @override
  State<PdfReaderScreen> createState() => _PdfReaderScreenState();
}

class _PdfReaderScreenState extends State<PdfReaderScreen> {
  pdf.PdfControllerPinch? _controller;
  pdf.PdfDocument? _document;
  SharedPreferences? _prefs;
  bool _failed = false;
  bool? _night;
  int _page = 1;
  late String _key;
  late final String _profile;
  bool _started = false;
  BatchPdfs? _access;
  bool _locked = false;
  void _checkAccess() {
    final batch = widget.batchPdf;
    if (mounted && batch != null && !_locked && !_access!.readable(batch)) {
      setState(() => _locked = true);
    }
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

  Future<void> _open() async {
    try {
      try {
        _prefs = await SharedPreferences.getInstance();
      } catch (_) {
        // Reading is still available without saved progress.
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
        if (mounted) setState(() => _failed = true);
        return;
      }
      _document = doc;
      _page = (_prefs?.getInt(_key) ?? 1).clamp(1, doc.pagesCount);
      setState(
        () => _controller = pdf.PdfControllerPinch(
          document: Future.value(doc),
          initialPage: _page,
        ),
      );
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  @override
  void dispose() {
    _access?.removeListener(_checkAccess);
    _controller?.dispose();
    _document?.close();
    super.dispose();
  }

  void _go(int index) {
    if (_controller?.pagesCount == null) return;
    _controller!.animateToPage(
      pageNumber: index,
      duration: const Duration(milliseconds: 220),
    );
  }

  Future<void> _jump(bool hi) async {
    final count = _document!.pagesCount;
    final number = await showModalBottomSheet<int>(
      context: context,
      useSafeArea: true,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: GridView.builder(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 18),
          shrinkWrap: true,
          itemCount: count,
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
              ),
            ),
          ),
        ),
      ),
    );
    if (mounted && number != null) _go(number);
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final note = widget.note;
    final batch = widget.batchPdf;
    final saved = note != null && app.isNoteSaved(note.id);
    if (_locked || (batch != null && !app.pdfs.readable(batch))) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('Reconnect and verify batch access.')),
      );
    }
    final night = _night ?? p.isDark;
    final count = _document?.pagesCount ?? 0;
    final controller = _controller;
    return Scaffold(
      backgroundColor: p.background,
      appBar: AppBar(
        titleSpacing: 0,
        backgroundColor: p.background,
        foregroundColor: p.textPrimary,
        title: Text(
          batch?.title ?? note?.title ?? widget.file!.name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
        actions: [
          IconButton(
            tooltip: night
                ? (hi ? 'मूल पेज' : 'Original pages')
                : (hi ? 'डार्क पेज' : 'Dark pages'),
            onPressed: () => setState(() => _night = !night),
            icon: Icon(
              night ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
            ),
          ),
          if (batch != null)
            ListenableBuilder(
              listenable: app.pdfs,
              builder: (context, _) {
                final available = app.pdfs.has(batch);
                final busy = app.pdfs.busy.contains(batch.id);
                return IconButton(
                  tooltip: available ? 'Available offline' : 'Save offline',
                  icon: Icon(
                    available
                        ? Icons.offline_pin_rounded
                        : busy
                        ? Icons.downloading_rounded
                        : Icons.download_rounded,
                  ),
                  onPressed: available || busy
                      ? null
                      : () async {
                          try {
                            await app.pdfs.obtain(
                              batch,
                              save: true,
                              opened: widget.bytes,
                            );
                          } catch (_) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Check batch access, connection and free space.',
                                  ),
                                ),
                              );
                            }
                          }
                        },
                );
              },
            ),
          if (note != null)
            IconButton(
              tooltip: saved
                  ? (hi ? 'बुकमार्क हटाएँ' : 'Remove bookmark')
                  : (hi ? 'बुकमार्क करें' : 'Bookmark'),
              icon: Icon(
                saved ? Icons.bookmark_rounded : Icons.bookmark_outline_rounded,
              ),
              onPressed: () => app.toggleNoteSaved(note.id),
            ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Column(
          children: [
            Expanded(
              child: _failed
                  ? Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            hi
                                ? 'PDF नहीं खुल पाई।'
                                : 'Could not open this PDF.',
                          ),
                          TextButton.icon(
                            icon: const Icon(Icons.refresh),
                            label: Text(hi ? 'फिर कोशिश करें' : 'Retry'),
                            onPressed: () {
                              setState(() => _failed = false);
                              _open();
                            },
                          ),
                        ],
                      ),
                    )
                  : controller == null
                  ? const Center(child: CircularProgressIndicator())
                  : ReadingSurface(
                      night: night,
                      child: pdf.PdfViewPinch(
                        controller: controller,
                        padding: 8,
                        maxScale: 6,
                        backgroundDecoration: const BoxDecoration(
                          color: Colors.white,
                        ),
                        builders:
                            pdf.PdfViewPinchBuilders<pdf.DefaultBuilderOptions>(
                              options: const pdf.DefaultBuilderOptions(
                                loaderSwitchDuration: Duration(
                                  milliseconds: 120,
                                ),
                              ),
                              documentLoaderBuilder: (_) => const Center(
                                child: CircularProgressIndicator(
                                  color: Colors.black,
                                ),
                              ),
                              errorBuilder: (_, _) => const Center(
                                child: Text(
                                  'Could not display this PDF.',
                                  style: TextStyle(color: Colors.black),
                                ),
                              ),
                            ),
                        onPageChanged: (page) {
                          if (!mounted || page < 1 || page > count) return;
                          setState(() => _page = page);
                          _prefs?.setInt(_key, page);
                        },
                      ),
                    ),
            ),
            if (count > 0)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    IconButton(
                      tooltip: hi ? 'पिछला पेज' : 'Previous page',
                      onPressed: _page > 1 ? () => _go(_page - 1) : null,
                      icon: const Icon(Icons.chevron_left_rounded),
                    ),
                    Flexible(
                      child: SoftTap(
                        elevation: .45,
                        borderRadius: 18,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 20,
                          vertical: 10,
                        ),
                        onTap: () => _jump(hi),
                        child: Text(
                          '${hi ? "पेज" : "Page"} $_page / $count',
                          maxLines: 1,
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            color: p.textPrimary,
                          ),
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: hi ? 'अगला पेज' : 'Next page',
                      onPressed: _page < count ? () => _go(_page + 1) : null,
                      icon: const Icon(Icons.chevron_right_rounded),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

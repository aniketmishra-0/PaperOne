import 'package:material_ui/material_ui.dart';
import '../screens/pdf_reader_screen.dart';
import '../screens/batch_checkout.dart';
import '../services/batch_pdfs.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

class BatchPdfTile extends StatelessWidget {
  const BatchPdfTile(this.pdf, {super.key});
  final BatchPdf pdf;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final store = app.pdfs;
    final hi = app.isHindi;
    final saved = store.has(pdf);
    final busy = store.busy.contains(pdf.id);

    Future<void> act(bool open) async {
      if (store.busy.contains(pdf.id)) return;
      try {
        if (!open && saved) {
          final remove = await showDialog<bool>(
            context: context,
            builder: (ctx) => AlertDialog(
              title: Text(hi ? 'डाउनलोड हटाएँ?' : 'Remove download?'),
              content: Text(pdf.title),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx, false),
                  child: Text(hi ? 'रद्द करें' : 'Cancel'),
                ),
                TextButton(
                  onPressed: () => Navigator.pop(ctx, true),
                  child: Text(hi ? 'हटाएँ' : 'Remove'),
                ),
              ],
            ),
          );
          if (remove == true) await store.remove(pdf);
          return;
        }
        final bytes = await store.obtain(pdf, save: !open);
        if (!context.mounted) return;
        if (open) {
          await Navigator.push(
            context,
            MaterialPageRoute<void>(
              builder: (_) =>
                  PdfReaderScreen.batch(bytes: bytes, batchPdf: pdf),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                hi ? 'ऑफ़लाइन सेव हो गया' : 'Saved to Offline Downloads',
              ),
            ),
          );
        }
      } catch (_) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                hi
                    ? 'PDF उपलब्ध नहीं है। कनेक्शन और स्टोरेज जाँचें।'
                    : 'PDF unavailable. Check your connection and free space.',
              ),
            ),
          );
        }
      }
    }

    return SoftTap(
      key: ValueKey('batch-pdf-${pdf.id}'),
      onTap: () => act(true),
      padding: const EdgeInsets.fromLTRB(13, 13, 6, 13),
      borderRadius: 21,
      elevation: .6,
      child: Row(
        children: [
          SoftRecessed(
            width: 40,
            height: 44,
            borderRadius: 13,
            depth: .55,
            child: Icon(
              Icons.picture_as_pdf_outlined,
              color: p.accent,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  pdf.title,
                  style: Theme.of(
                    context,
                  ).textTheme.titleMedium?.copyWith(fontSize: 14),
                ),
                const SizedBox(height: 3),
                Text(
                  '${pdf.subject} · ${pdf.batch}',
                  style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                ),
                Text(
                  '${pdf.details}${saved ? "  ·  Offline" : ""}',
                  style: TextStyle(fontSize: 11.5, color: p.textMuted),
                ),
              ],
            ),
          ),
          if (busy)
            const Padding(
              padding: EdgeInsets.all(14),
              child: SizedBox.square(
                dimension: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            )
          else
            IconButton(
              tooltip: saved
                  ? (hi ? 'डाउनलोड हटाएँ' : 'Remove download')
                  : (hi ? 'ऑफ़लाइन सेव करें' : 'Save offline'),
              onPressed: () => act(false),
              icon: Icon(
                saved ? Icons.offline_pin_rounded : Icons.download_rounded,
                color: p.accent,
              ),
            ),
        ],
      ),
    );
  }
}

class BatchPdfShelf extends StatefulWidget {
  const BatchPdfShelf({super.key, this.batchId});
  final String? batchId;
  @override
  State<BatchPdfShelf> createState() => _BatchPdfShelfState();
}

class _BatchPdfShelfState extends State<BatchPdfShelf> {
  String? selected;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final store = AppStateScope.of(context).pdfs;
      if (!store.loading) store.refresh();
    });
  }

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final store = app.pdfs;
    final hi = app.isHindi;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        if (widget.batchId != null && !store.allowed(widget.batchId!)) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  hi ? 'इस बैच के PDF लॉक हैं' : 'Paid batch PDFs',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  hi
                      ? 'भुगतान के बाद PDF अपने आप खुल जाएँगी।'
                      : 'Purchase this batch to read and save PDFs. Reconnect every 24 hours for offline access.',
                ),
                Wrap(
                  children: [
                    TextButton.icon(
                      onPressed: () => openCheckout(context, widget.batchId!),
                      icon: const Icon(Icons.lock_outline_rounded),
                      label: Text(hi ? 'बैच खरीदें' : 'Buy or restore'),
                    ),
                    TextButton(
                      onPressed: store.refresh,
                      child: Text(hi ? 'फिर जाँचें' : 'Refresh access'),
                    ),
                  ],
                ),
              ],
            ),
          );
        }
        final items = store.all
            .where((m) => widget.batchId == null || m.batchId == widget.batchId)
            .toList();
        final subjects = items.map((m) => m.subject).toSet();
        final filter = subjects.contains(selected) ? selected : null;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    hi ? 'बैच PDF' : 'Batch PDFs',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                IconButton(
                  tooltip: 'Refresh PDFs',
                  onPressed: store.loading ? null : store.refresh,
                  icon: const Icon(Icons.refresh_rounded, size: 20),
                ),
              ],
            ),
            if (store.loading) Text(hi ? 'लोड हो रहा है…' : 'Refreshing PDFs…'),
            if (store.offline || (items.isEmpty && !store.loading))
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Text(
                  store.offline
                      ? (hi
                            ? 'अपडेट नहीं हुआ। सेव की गई PDF ऑफ़लाइन पढ़ें।'
                            : 'Could not refresh. Saved PDFs work offline.')
                      : (hi
                            ? 'अभी कोई PDF प्रकाशित नहीं हुई है।'
                            : 'No batch PDFs published yet.'),
                  style: TextStyle(
                    fontSize: 12,
                    color: SoftPalette.of(context).textMuted,
                  ),
                ),
              ),
            if (subjects.length > 1)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (final subject in <String?>[null, ...subjects])
                      Padding(
                        padding: const EdgeInsets.only(right: 8, bottom: 12),
                        child: SoftChip(
                          label: subject ?? (hi ? 'सभी' : 'All'),
                          isActive: filter == subject,
                          onTap: () => setState(() => selected = subject),
                        ),
                      ),
                  ],
                ),
              ),
            for (final m in items.where(
              (m) => filter == null || filter == m.subject,
            ))
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: BatchPdfTile(m),
              ),
          ],
        );
      },
    );
  }
}

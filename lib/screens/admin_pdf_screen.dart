import 'admin_purchase_screen.dart';
import 'package:file_selector/file_selector.dart';
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../services/batch_pdfs.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import 'pdf_reader_screen.dart';

class AdminPdfScreen extends StatefulWidget {
  const AdminPdfScreen({super.key, required this.pin});
  final String pin;
  @override
  State<AdminPdfScreen> createState() => _AdminPdfScreenState();
}

class _AdminPdfScreenState extends State<AdminPdfScreen> {
  final title = TextEditingController();
  var batch = MockData.batches.first;
  late String subject = batch.subjects.first;
  XFile? file;
  bool posting = false;
  String? status;
  @override
  void dispose() {
    title.dispose();
    super.dispose();
  }

  Future<void> pick() async {
    try {
      final f = await openFile(
        acceptedTypeGroups: const [
          XTypeGroup(
            label: 'PDF',
            extensions: ['pdf'],
            mimeTypes: ['application/pdf'],
            uniformTypeIdentifiers: ['com.adobe.pdf'],
          ),
        ],
      );
      if (f == null) return;
      final bytes = await f.length();
      if (!mounted) return;
      setState(() {
        if (bytes == 0 || bytes > maxPdfBytes) {
          file = null;
          status = 'Choose a PDF up to 25 MB.';
          return;
        }
        file = f;
        title.text = f.name.replaceAll(
          RegExp(r'\.pdf$', caseSensitive: false),
          '',
        );
        status = null;
      });
    } catch (_) {
      if (mounted) setState(() => status = 'Could not read this file.');
    }
  }

  Future<void> publish(BatchPdfs store) async {
    if (posting || file == null) return;
    if (title.text.trim().isEmpty) {
      setState(() => status = 'Enter a title.');
      return;
    }
    setState(() {
      posting = true;
      status = 'Uploading and checking PDF…';
    });
    try {
      await store.publish(file!, batch.id, subject, title.text, widget.pin);
      if (!mounted) return;
      status = 'Published to ${batch.title} · $subject';
      file = null;
      title.clear();
    } on FormatException catch (e) {
      status = e.message;
    } catch (_) {
      status = 'Upload failed. Check your connection and retry.';
    } finally {
      if (mounted) setState(() => posting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final store = AppStateScope.of(context).pdfs;
    return Scaffold(
      backgroundColor: p.background,
      appBar: AppBar(
        backgroundColor: p.background,
        title: const Text('Batch PDFs'),
        actions: [
          IconButton(
            tooltip: 'Refresh PDFs',
            onPressed: () => store.refreshAdmin(widget.pin),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: ListenableBuilder(
              listenable: store,
              builder: (context, _) {
                final rows = store.adminMaterials.where(
                  (m) => m.batchId == batch.id && m.subject == subject,
                );
                return ListView(
                  padding: const EdgeInsets.all(18),
                  children: [
                    SoftSurface(
                      borderRadius: 24,
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Publish study material',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const SizedBox(height: 10),
                          const Text(
                            'Students can read PDFs in Notes and save them offline.',
                          ),
                          const SizedBox(height: 16),
                          DropdownButtonFormField<String>(
                            initialValue: batch.id,
                            isExpanded: true,
                            decoration: const InputDecoration(
                              labelText: 'Batch',
                            ),
                            items: [
                              for (final b in MockData.batches)
                                DropdownMenuItem(
                                  value: b.id,
                                  child: Text(
                                    b.title,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                            ],
                            onChanged: posting
                                ? null
                                : (value) => setState(() {
                                    batch = MockData.batches.firstWhere(
                                      (b) => b.id == value,
                                    );
                                    subject = batch.subjects.first;
                                    status = null;
                                  }),
                          ),
                          DropdownButtonFormField<String>(
                            key: ValueKey(batch.id),
                            initialValue: subject,
                            isExpanded: true,
                            decoration: const InputDecoration(
                              labelText: 'Subject',
                            ),
                            items: [
                              for (final s in batch.subjects)
                                DropdownMenuItem(value: s, child: Text(s)),
                            ],
                            onChanged: posting
                                ? null
                                : (value) => setState(() {
                                    subject = value!;
                                    status = null;
                                  }),
                          ),
                          const SizedBox(height: 16),
                          OutlinedButton.icon(
                            onPressed: posting ? null : pick,
                            icon: const Icon(Icons.upload_file_rounded),
                            label: Text(
                              file?.name ?? 'Choose PDF · up to 25 MB',
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          if (file != null)
                            TextButton(
                              onPressed: () => Navigator.push(
                                context,
                                MaterialPageRoute<void>(
                                  builder: (_) =>
                                      PdfReaderScreen.local(file: file!),
                                ),
                              ),
                              child: const Text('Preview PDF'),
                            ),
                          TextField(
                            controller: title,
                            enabled: !posting,
                            maxLength: 120,
                            decoration: const InputDecoration(
                              labelText: 'Display title',
                            ),
                          ),
                          FilledButton(
                            onPressed: file == null || posting
                                ? null
                                : () => publish(store),
                            child: const Text('Publish PDF'),
                          ),
                          if (posting) const LinearProgressIndicator(),
                          if (status != null) Text(status!),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (!batch.isFree)
                      OutlinedButton.icon(
                        icon: const Icon(Icons.verified_user_outlined),
                        onPressed: posting
                            ? null
                            : () => Navigator.push(
                                context,
                                MaterialPageRoute<void>(
                                  builder: (_) => AdminPurchaseScreen(
                                    batch: batch,
                                    api: store.api,
                                    pin: widget.pin,
                                  ),
                                ),
                              ),
                        label: const Text('Manage paid access'),
                      ),
                    Text(
                      'Published · $subject',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    if (store.offline)
                      const Text('Could not refresh. Check your connection.'),
                    if (rows.isEmpty && !store.loading && !store.offline)
                      const Text('No PDFs for this selection yet.'),
                    for (final m in rows)
                      ListTile(
                        title: Text(m.title),
                        subtitle: Text(m.details),
                        trailing: IconButton(
                          tooltip: 'Unpublish PDF',
                          icon: const Icon(Icons.delete_outline_rounded),
                          onPressed: () async {
                            final yes = await showDialog<bool>(
                              context: context,
                              builder: (ctx) => AlertDialog(
                                title: Text('Unpublish ${m.title}?'),
                                content: const Text(
                                  'Paid offline copies may still open for up to 24 hours.',
                                ),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx, false),
                                    child: const Text('Cancel'),
                                  ),
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx, true),
                                    child: const Text('Unpublish'),
                                  ),
                                ],
                              ),
                            );
                            if (yes == true) {
                              final ok = await store.unpublish(m, widget.pin);
                              if (mounted) {
                                setState(
                                  () => status = ok
                                      ? 'PDF unpublished.'
                                      : 'Could not unpublish. Check your connection and PIN.',
                                );
                              }
                            }
                          },
                        ),
                      ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

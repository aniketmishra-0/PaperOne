import '../widgets/batch_pdf_shelf.dart';
import 'pdf_reader_screen.dart';
import 'dart:async';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import 'batch_detail_screen.dart';

/// Tactile 3D Soft Neumorphic notification bell button with live unread coral badge.
class NotificationBellButton extends StatelessWidget {
  const NotificationBellButton({super.key, required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final unread = AppStateScope.of(context).unreadNotificationCount;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        SoftTap(
          width: 44,
          height: 44,
          isCircle: true,
          elevation: 0.65,
          onTap: onTap,
          child: Center(
            child: Icon(
              unread > 0
                  ? Icons.notifications_active_outlined
                  : Icons.notifications_none_rounded,
              size: 19.5,
              color: unread > 0 ? p.accent : p.textPrimary,
            ),
          ),
        ),
        if (unread > 0)
          Positioned(
            right: -2,
            top: -2,
            child: IgnorePointer(
              child: Container(
                constraints: const BoxConstraints(minWidth: 17, minHeight: 17),
                padding: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  color: p.accent,
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(color: p.background, width: 1.6),
                  boxShadow: [
                    BoxShadow(
                      color: p.accent.withValues(alpha: 0.48),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                alignment: Alignment.center,
                child: Text(
                  unread > 9 ? '9+' : '$unread',
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    color: p.onAccent,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

void showNotificationsSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _NotificationsSheet(app: app),
  );
}

void showStudyVaultSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _StudyVaultSheet(app: app),
  );
}

void showDownloadsSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _DownloadsSheet(app: app),
  );
}

void showStudyLibrarySheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.pdfs.refresh();
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _StudyLibrarySheet(app: app),
  );
}

void showFocusTimerSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _FocusTimerSheet(app: app),
  );
}

void showDailyGoalSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.transparent,
    builder: (_) => _DailyGoalSheet(app: app),
  );
}

Widget _sheetHandle(SoftPalette p) => Center(
      child: Container(
        width: 40,
        height: 4,
        decoration: BoxDecoration(
          color: p.divider,
          borderRadius: BorderRadius.circular(2),
        ),
      ),
    );

class _NotificationsSheet extends StatefulWidget {
  const _NotificationsSheet({required this.app});
  final AppState app;

  @override
  State<_NotificationsSheet> createState() => _NotificationsSheetState();
}

class _NotificationsSheetState extends State<_NotificationsSheet> {
  String _filter = 'All';
  static const _filters = ['All', 'Announcement', 'Batch', 'Tests', 'Upcoming', 'DPP'];

  IconData _iconFor(String cat) => switch (cat) {
        'Announcement' => Icons.campaign_rounded,
        'Upcoming' => Icons.schedule_rounded,
        'Tests' => Icons.assignment_outlined,
        'DPP' => Icons.bolt_rounded,
        _ => Icons.local_fire_department_rounded,
      };

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return ListenableBuilder(
      listenable: widget.app,
      builder: (context, _) {
        final items = widget.app.notifications
            .where((n) => _filter == 'All' || n.category == _filter)
            .toList();
        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.82,
          ),
          child: SoftGlass(
            customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
            blurSigma: 28,
            border: Border(
              top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _sheetHandle(p),
                    const SizedBox(height: 16),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Notifications',
                                  style: Theme.of(context).textTheme.titleLarge,
                                ),
                                Text(
                                  '${widget.app.unreadNotificationCount} unread alerts',
                                  style: TextStyle(fontSize: 12, color: p.textMuted),
                                ),
                              ],
                            ),
                          ),
                          if (widget.app.unreadNotificationCount > 0)
                            SoftChip(
                              label: 'Mark all read',
                              accent: true,
                              onTap: widget.app.markAllNotificationsRead,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 11,
                                vertical: 6,
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      height: 48,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        scrollCacheExtent: const ScrollCacheExtent.pixels(400),
                        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 7),
                        clipBehavior: Clip.hardEdge,
                        itemCount: _filters.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 9),
                        itemBuilder: (_, i) {
                          final f = _filters[i];
                          final active = _filter == f;
                          return SoftChip(
                            label: f,
                            isActive: active,
                            accent: active,
                            onTap: () {
                              widget.app.triggerHaptic('select');
                              setState(() => _filter = f);
                            },
                            padding: const EdgeInsets.symmetric(
                              horizontal: 13,
                              vertical: 6,
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 6),
                    if (items.isEmpty)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 34),
                        child: Column(
                          children: [
                            Icon(
                              Icons.notifications_off_outlined,
                              size: 36,
                              color: p.textMuted,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'All caught up!',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                          ],
                        ),
                      )
                    else
                      Flexible(
                        child: ListView.separated(
                          shrinkWrap: true,
                          padding: const EdgeInsets.fromLTRB(4, 6, 4, 12),
                          itemCount: items.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 11),
                          itemBuilder: (_, i) {
                          final n = items[i];
                          return SoftTap(
                            selected: !n.isRead,
                            borderRadius: 20,
                            elevation: n.isRead ? 0.45 : 0.25,
                            padding: const EdgeInsets.all(14),
                            onTap: () {
                              widget.app.markNotificationRead(n.id);
                              widget.app.setTab(n.targetTab);
                              Navigator.pop(context);
                            },
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                SoftRecessed(
                                  width: 38,
                                  height: 38,
                                  isCircle: true,
                                  depth: 0.55,
                                  child: Icon(
                                    _iconFor(n.category),
                                    size: 18,
                                    color: !n.isRead ? p.accent : p.textMuted,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              n.title,
                                              style: TextStyle(
                                                fontSize: 13.5,
                                                fontWeight: FontWeight.w800,
                                                color: p.textPrimary,
                                              ),
                                            ),
                                          ),
                                          Text(
                                            n.timeAgo,
                                            style: TextStyle(
                                              fontSize: 10.5,
                                              color: p.textMuted,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 3),
                                      Text(
                                        n.body,
                                        style: TextStyle(
                                          fontSize: 12,
                                          height: 1.38,
                                          color: p.textSecondary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 4),
                                GestureDetector(
                                  onTap: () => widget.app.clearNotification(n.id),
                                  child: Padding(
                                    padding: const EdgeInsets.all(2),
                                    child: Icon(
                                      Icons.close_rounded,
                                      size: 15,
                                      color: p.textMuted,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _StudyVaultSheet extends StatelessWidget {
  const _StudyVaultSheet({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final entries = [
      for (final batch in app.catalogBatches)
        for (final lec in batch.lectures) (batch: batch, lecture: lec),
    ];

    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.80,
      ),
      child: SoftGlass(
        customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
        blurSigma: 28,
        border: Border(
          top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _sheetHandle(p),
                const SizedBox(height: 16),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: Row(
                    children: [
                      SoftRecessed(
                        width: 40,
                        height: 40,
                        isCircle: true,
                        depth: 0.6,
                        child: Icon(Icons.auto_awesome_rounded, color: p.warning, size: 20),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Study Vault', style: Theme.of(context).textTheme.titleLarge),
                            Text(
                              'Recorded lecture library · ${entries.length} lectures',
                              style: TextStyle(fontSize: 12, color: p.textMuted),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                Flexible(
                  child: ListView.separated(
                    shrinkWrap: true,
                    padding: const EdgeInsets.fromLTRB(4, 6, 4, 12),
                    itemCount: entries.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 11),
                    itemBuilder: (_, i) {
                    final e = entries[i];
                    final done = app.isLectureCompleted(e.lecture.id);
                    return SoftTap(
                      borderRadius: 20,
                      elevation: 0.55,
                      padding: const EdgeInsets.all(14),
                      onTap: () {
                        Navigator.pop(context);
                        Navigator.push(
                          context,
                          MaterialPageRoute<void>(
                            builder: (_) => LecturePlayerScreen(
                              batch: e.batch,
                              lecture: e.lecture,
                            ),
                          ),
                        );
                      },
                      child: Row(
                        children: [
                          SoftRecessed(
                            width: 42,
                            height: 42,
                            isCircle: true,
                            depth: 0.55,
                            child: Icon(
                              done ? Icons.check_rounded : Icons.play_arrow_rounded,
                              color: done ? p.success : p.accent,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  e.lecture.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context).textTheme.titleMedium?.copyWith(fontSize: 13.8),
                                ),
                                Text(
                                  '${e.lecture.faculty} · ${e.batch.title} · ${e.lecture.duration}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                                ),
                              ],
                            ),
                          ),
                          Icon(Icons.chevron_right_rounded, size: 19, color: p.textMuted),
                        ],
                      ),
                    );
                  },
                ),
              ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DownloadsSheet extends StatelessWidget {
  const _DownloadsSheet({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([app,app.pdfs]),
      builder: (context, _) {
        final downloads=app.pdfs.saved;
        final savedNotes = MockData.notes
            .where((n) => app.isNoteSaved(n.id))
            .toList();
        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.76,
          ),
          child: SoftGlass(
            customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
            blurSigma: 28,
            border: Border(
              top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _sheetHandle(p),
                    const SizedBox(height: 16),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Offline Downloads', style: Theme.of(context).textTheme.titleLarge),
                                Text(
                                  '${savedNotes.length+downloads.length} saved PDFs ready offline',
                                  style: TextStyle(fontSize: 12, color: p.textMuted),
                                ),
                              ],
                            ),
                          ),
                          SoftChip(
                            label: 'Offline',
                            accent: true,
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    if (savedNotes.isEmpty && downloads.isEmpty)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 32),
                        child: Column(
                          children: [
                            Icon(Icons.cloud_download_outlined, size: 36, color: p.textMuted),
                            const SizedBox(height: 8),
                            Text(
                              'No offline notes saved yet',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Bookmark any PDF from Study or Batches.',
                              style: TextStyle(fontSize: 12, color: p.textMuted),
                            ),
                          ],
                        ),
                      )
                    else
                      Flexible(
                        child: ListView.separated(
                          shrinkWrap: true,
                          padding: const EdgeInsets.fromLTRB(4, 6, 4, 12),
                          itemCount: savedNotes.length+downloads.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 11),
                          itemBuilder: (_, i) {
                          if(i<downloads.length) return BatchPdfTile(downloads[i]);
                          final note = savedNotes[i-downloads.length];
                          return SoftTap(
                            key: ValueKey('open-pdf-${note.id}'),
                            onTap: () => openStudyPdf(context, note),
                            borderRadius: 20,
                            elevation: 0.55,
                            padding: const EdgeInsets.all(14),
                            child: Row(
                              children: [
                                SoftRecessed(
                                  width: 40,
                                  height: 40,
                                  borderRadius: 12,
                                  depth: 0.55,
                                  child: Icon(Icons.picture_as_pdf_rounded, color: p.accent, size: 20),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        note.title,
                                        style: Theme.of(context).textTheme.titleMedium?.copyWith(fontSize: 13.5),
                                      ),
                                      Text(
                                        '${note.subject} · ${note.pages} pgs · ${note.sizeLabel}',
                                        style: TextStyle(fontSize: 11.5, color: p.textMuted),
                                      ),
                                    ],
                                  ),
                                ),
                                SoftTap(
                                  width: 34,
                                  height: 34,
                                  isCircle: true,
                                  elevation: 0.35,
                                  onTap: () => app.toggleNoteSaved(note.id),
                                  child: Icon(Icons.delete_outline_rounded, size: 17, color: p.textMuted),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _StudyLibrarySheet extends StatefulWidget {
  const _StudyLibrarySheet({required this.app});
  final AppState app;

  @override
  State<_StudyLibrarySheet> createState() => _StudyLibrarySheetState();
}

class _StudyLibrarySheetState extends State<_StudyLibrarySheet> {
  String _subject = 'All';
  String _batchId = 'all';

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);


    return ListenableBuilder(
      listenable: Listenable.merge([widget.app,widget.app.pdfs]),
      builder: (context, _) {
        final uploads = widget.app.pdfs.all;
        final batches = {
          for (final pdf in uploads) pdf.batchId: pdf.batch,
        };
        final batchId = batches.containsKey(_batchId) ? _batchId : 'all';
        final scoped = uploads.where((pdf) => batchId == 'all' || pdf.batchId == batchId);
        final subjects = ['All', ...{
          ...scoped.map((n) => n.subject),
          if (batchId == 'all') ...MockData.notes.map((n) => n.subject),
        }];
        final activeSubject = subjects.contains(_subject) ? _subject : 'All';
        final filtered = scoped.where((pdf) =>
            activeSubject == 'All' || pdf.subject == activeSubject).toList();
        final notes = MockData.notes.where((n) => batchId == 'all' &&
            (activeSubject == 'All' || n.subject == activeSubject)).toList();
        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.80,
          ),
          child: SoftGlass(
            customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
            blurSigma: 28,
            border: Border(
              top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _sheetHandle(p),
                    const SizedBox(height: 16),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(children: [
                              Expanded(
                                child: batches.isEmpty
                                    ? Text('Study Material & PDFs', style: Theme.of(context).textTheme.titleLarge)
                                    : DropdownButtonHideUnderline(
                                        child: DropdownButton<String>(
                                          value: batchId,
                                          isExpanded: true,
                                          dropdownColor: p.background,
                                          style: Theme.of(context).textTheme.titleMedium,
                                          items: [
                                            const DropdownMenuItem(value: 'all', child: Text('All batches & notes')),
                                            for (final b in batches.entries)
                                              DropdownMenuItem(value: b.key, child: Text(b.value, overflow: TextOverflow.ellipsis)),
                                          ],
                                          onChanged: (value) => setState(() {
                                            _batchId = value ?? 'all';
                                            _subject = 'All';
                                          }),
                                        ),
                                      ),
                              ),
                              IconButton(
                                tooltip: 'Refresh PDFs',
                                onPressed: widget.app.pdfs.loading ? null : widget.app.pdfs.refresh,
                                icon: const Icon(Icons.refresh_rounded),
                              ),
                            ]),
                            Text(
                              widget.app.pdfs.offline?'Could not refresh. Saved PDFs work offline.':'Tap to read · Download to study offline.',
                              style: TextStyle(fontSize: 12, color: p.textMuted),
                            ),
                            TextButton.icon(
                              onPressed:()=>pickStudyPdf(context),
                              icon:const Icon(Icons.folder_open_rounded,size:18),
                              label:Text(widget.app.isHindi?'फ़ोन से PDF खोलें':'Open PDF from device'),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      height: 48,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        scrollCacheExtent: const ScrollCacheExtent.pixels(400),
                        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 7),
                        clipBehavior: Clip.hardEdge,
                        itemCount: subjects.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 9),
                        itemBuilder: (_, i) {
                          final s = subjects[i];
                          final active = activeSubject == s;
                          return SoftChip(
                            label: s,
                            isActive: active,
                            accent: active,
                            onTap: () => setState(() => _subject = s),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 6),
                    Flexible(
                      child: ListView.separated(
                        shrinkWrap: true,
                        padding: const EdgeInsets.fromLTRB(4, 6, 4, 12),
                        itemCount: notes.length+filtered.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 11),
                        itemBuilder: (_, i) {
                        if(i<filtered.length)return BatchPdfTile(filtered[i]);
                        final note = notes[i-filtered.length];
                        final saved = widget.app.isNoteSaved(note.id);
                        return SoftTap(
                          key: ValueKey('open-pdf-${note.id}'),
                          onTap: () => openStudyPdf(context, note),
                          borderRadius: 20,
                          elevation: 0.55,
                          padding: const EdgeInsets.all(14),
                          child: Row(
                            children: [
                              SoftRecessed(
                                width: 42,
                                height: 42,
                                borderRadius: 12,
                                depth: 0.55,
                                child: Icon(Icons.menu_book_rounded, color: p.accent, size: 19),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      note.title,
                                      style: Theme.of(context).textTheme.titleMedium?.copyWith(fontSize: 13.5),
                                    ),
                                    Text(
                                      '${note.tag} · ${note.pages} pgs · ${note.sizeLabel}',
                                      style: TextStyle(fontSize: 11.5, color: p.textMuted),
                                    ),
                                  ],
                                ),
                              ),
                              SoftTap(
                                width: 38,
                                height: 38,
                                isCircle: true,
                                selected: saved,
                                elevation: 0.4,
                                onTap: () => widget.app.toggleNoteSaved(note.id),
                                child: Icon(
                                  saved ? Icons.bookmark_rounded : Icons.bookmark_outline_rounded,
                                  size: 18,
                                  color: saved ? p.accent : p.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _FocusTimerSheet extends StatefulWidget {
  const _FocusTimerSheet({required this.app});
  final AppState app;

  @override
  State<_FocusTimerSheet> createState() => _FocusTimerSheetState();
}

class _FocusTimerSheetState extends State<_FocusTimerSheet> {
  int _selectedMinutes = 25;
  late int _remainingSeconds = 25 * 60;
  bool _running = false;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _selectPreset(int mins) {
    _timer?.cancel();
    widget.app.triggerHaptic('select');
    setState(() {
      _running = false;
      _selectedMinutes = mins;
      _remainingSeconds = mins * 60;
    });
  }

  void _toggle() {
    widget.app.triggerHaptic('medium');
    if (_running) {
      _timer?.cancel();
      setState(() => _running = false);
      return;
    }
    if (_remainingSeconds <= 0) {
      _remainingSeconds = _selectedMinutes * 60;
    }
    setState(() => _running = true);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      widget.app.logStudyTime(1);
      if (_remainingSeconds <= 1) {
        _timer?.cancel();
        widget.app.triggerHaptic('heavy');
        setState(() {
          _remainingSeconds = 0;
          _running = false;
        });
      } else {
        setState(() => _remainingSeconds--);
      }
    });
  }

  String _fmt(int secs) {
    final m = (secs ~/ 60).toString().padLeft(2, '0');
    final s = (secs % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final total = _selectedMinutes * 60;
    final progress = total == 0 ? 0.0 : _remainingSeconds / total;

    return SoftGlass(
      customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
      blurSigma: 28,
      border: Border(
        top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(22, 12, 22, 18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _sheetHandle(p),
              const SizedBox(height: 16),
              Text('Focus Pomodoro', style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 3),
              Text(
                'Deep study session · Stay distraction-free',
                style: TextStyle(fontSize: 12, color: p.textMuted),
              ),
              const SizedBox(height: 18),
              SoftStatRing(
                progress: progress,
                label: _fmt(_remainingSeconds),
                sublabel: _running ? 'FOCUSING' : 'READY',
                size: 152,
                strokeWidth: 6.5,
              ),
              const SizedBox(height: 20),
              Wrap(
                spacing: 10,
                children: [5, 15, 25, 45].map((m) {
                  final active = _selectedMinutes == m;
                  return SoftChip(
                    label: '${m}m',
                    isActive: active,
                    accent: active,
                    onTap: () => _selectPreset(m),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                  );
                }).toList(),
              ),
              const SizedBox(height: 22),
              Row(
                children: [
                  SoftTap(
                    width: 52,
                    height: 52,
                    isCircle: true,
                    elevation: 0.6,
                    onTap: () => _selectPreset(_selectedMinutes),
                    child: Icon(Icons.refresh_rounded, color: p.textPrimary, size: 22),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: GestureDetector(
                      onTap: _toggle,
                      child: Container(
                        height: 52,
                        decoration: BoxDecoration(
                          color: _running ? p.warning : p.accent,
                          borderRadius: BorderRadius.circular(99),
                          boxShadow: [
                            BoxShadow(
                              color: (_running ? p.warning : p.accent).withValues(alpha: 0.34),
                              blurRadius: 16,
                              offset: const Offset(0, 6),
                            ),
                          ],
                        ),
                        child: Center(
                          child: Text(
                            _running ? 'Pause Focus' : 'Start Session',
                            style: TextStyle(
                              color: p.onAccent,
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DailyGoalSheet extends StatelessWidget {
  const _DailyGoalSheet({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    const options = [
      (60, 'Light', '1 hr / day'),
      (90, 'Steady', '1.5 hrs / day'),
      (120, 'Serious', '2 hrs / day'),
      (180, 'Ranker', '3 hrs / day'),
    ];
    return SoftGlass(
      customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
      blurSigma: 28,
      border: Border(
        top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(22, 12, 22, 18),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _sheetHandle(p),
              const SizedBox(height: 16),
              Text('Daily Study Goal', style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 4),
              Text(
                'Updates your Home progress ring instantly',
                style: TextStyle(fontSize: 12, color: p.textMuted),
              ),
              const SizedBox(height: 16),
              ...options.map((opt) {
                final active = app.dailyGoalMinutes == opt.$1;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: SoftTap(
                    selected: active,
                    borderRadius: 20,
                    elevation: active ? 0.25 : 0.6,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
                    onTap: () {
                      app.setDailyGoal(opt.$1);
                      Navigator.pop(context);
                    },
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                opt.$2,
                                style: TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w800,
                                  color: active ? p.accent : p.textPrimary,
                                ),
                              ),
                              Text(
                                opt.$3,
                                style: TextStyle(fontSize: 12, color: p.textMuted),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          '${opt.$1} min',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: active ? p.accent : p.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }
}

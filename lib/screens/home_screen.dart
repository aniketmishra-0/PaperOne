import '../models/student_layout.dart';
import '../widgets/layout_cards.dart';
import '../widgets/paperone_mark.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../l10n/strings.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import 'batch_detail_screen.dart';
import 'mock_test_screen.dart';
import 'pass_screen.dart';
import 'pw_sheets.dart';
import 'test_briefing_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);
    final firstName = app.userName.split(' ').first;
    final layout = app.layout;
    final batches = app.catalogBatches
        .where((b) => b.examId == app.selectedExamId)
        .toList();
    final lastBatch = batches
        .where((b) => b.lectures.any((l) => l.id == app.lastLectureId))
        .firstOrNull;
    final batch =
        lastBatch ??
        batches.where((b) => app.isEnrolled(b.id)).firstOrNull ??
        batches.firstOrNull;
    final tests = app.catalogTests.where(
      (t) =>
          t.examId == app.selectedExamId &&
          !t.isLocked &&
          (!t.isPro || app.hasPassPro) &&
          t.questions.isNotEmpty,
    );
    final saved = app.savedTestSession;
    final resume = tests.where((t) => t.id == saved?['testId']).firstOrNull;
    final spotlight =
        resume ??
        tests.where((t) => app.latestAttemptFor(t.id) == null).firstOrNull ??
        tests.firstOrNull;
    final upcoming = MockData.liveClasses.where(
      (item) => batches.any((b) => b.id == item.batchId),
    );
    final hi = app.isHindi;
    final text = Theme.of(context).textTheme;

    void openBatch(BatchCourse target, {bool dpp = false}) {
      Navigator.push(
        context,
        MaterialPageRoute<void>(
          builder: (_) => BatchDetailScreen(batch: target, showDpp: dpp),
        ),
      );
    }

    final blocks = <String, List<Widget>>{
      'lesson': [
        if (batch != null && batch.lectures.isNotEmpty)
          _LessonCard(batch: batch)
        else
          SoftTap(
            onTap: () => app.setTab(2),
            padding: const EdgeInsets.all(22),
            child: Text(
              '${app.selectedExam.name} · ${s.testsTitle} →',
              style: text.titleLarge,
            ),
          ),
      ],
      'shortcuts': [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final shortcut in layout.order(
              'shortcuts',
              StudentLayout.quick,
            )) ...[
              if (shortcut == 'mocks')
                _Shortcut(
                  icon: Icons.assignment_outlined,
                  label: layout.text(
                    'shortcuts',
                    'mocks',
                    hi ? 'मॉक' : 'Mocks',
                    key: 'label',
                  ),
                  onTap: () => app.setTab(2),
                ),
              if (shortcut == 'dpp' && batch != null)
                _Shortcut(
                  icon: Icons.bolt_rounded,
                  label: layout.text('shortcuts', 'dpp', 'DPP', key: 'label'),
                  onTap: () => openBatch(batch, dpp: true),
                ),
              if (shortcut == 'doubts')
                _Shortcut(
                  icon: Icons.forum_outlined,
                  label: layout.text(
                    'shortcuts',
                    'doubts',
                    hi ? 'डाउट्स' : 'Doubts',
                    key: 'label',
                  ),
                  onTap: () => app.openPractice(2),
                ),
              if (shortcut == 'library')
                _Shortcut(
                  icon: Icons.local_library_outlined,
                  label: layout.text(
                    'shortcuts',
                    'library',
                    hi ? 'लाइब्रेरी' : 'Library',
                    key: 'label',
                  ),
                  onTap: () => showStudyLibrarySheet(context),
                ),
            ],
          ],
        ),
      ],
      'plan': [const _StudyPlan()],
      if (spotlight != null)
        'spotlight': [
          SoftSectionHeader(
            title: layout.text(
              'sections',
              'spotlight',
              resume != null
                  ? (hi ? 'टेस्ट जारी रखें' : 'Resume test')
                  : (hi ? 'अगला टेस्ट' : 'Next mock test'),
            ),
            actionLabel: s.allTests,
            onAction: () => app.setTab(2),
          ),
          const SizedBox(height: 12),
          SoftTap(
            borderRadius: 24,
            elevation: 0.62,
            padding: const EdgeInsets.all(18),
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute<void>(
                builder: (_) => resume != null
                    ? MockTestScreen(test: resume, resumeSession: saved)
                    : TestBriefingScreen(test: spotlight),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(spotlight.title, style: text.titleMedium),
                      const SizedBox(height: 6),
                      Text(
                        '${spotlight.questions.length} ${hi ? "प्रश्न" : "questions"} · ${spotlight.durationMinutes} min · ${spotlight.totalMarks} ${hi ? "अंक" : "marks"}',
                        style: text.bodySmall,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(Icons.arrow_forward_rounded, color: p.accent),
              ],
            ),
          ),
        ],
      if (app.announcement.isNotEmpty)
        'notice': [
          if (layout.text('sections', 'notice', '').isNotEmpty)
            Text(
              layout.text('sections', 'notice', ''),
              style: text.titleMedium,
            ),
          Row(
            children: [
              Icon(Icons.campaign_outlined, size: 20, color: p.textSecondary),
              const SizedBox(width: 10),
              Expanded(child: Text(app.announcement, style: text.bodySmall)),
            ],
          ),
        ],
      if (upcoming.isNotEmpty)
        'upcoming': [
          SoftSectionHeader(
            title: layout.text('sections', 'upcoming', s.liveAndUpcoming),
          ),
          for (final item in upcoming)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.schedule_rounded),
              title: Text(item.title, style: text.titleMedium),
              subtitle: Text(item.faculty, style: text.bodySmall),
              onTap: () =>
                  openBatch(batches.firstWhere((b) => b.id == item.batchId)),
            ),
        ],
      if (batches.isNotEmpty)
        'batches': [
          SoftSectionHeader(
            title: layout.text('sections', 'batches', s.recommendedBatches),
            actionLabel: s.explore,
            onAction: () => app.setTab(1),
          ),
          for (final b in batches)
            Padding(
              padding: const EdgeInsets.only(top: 14),
              child: _CompactBatchCard(
                batch: b,
                enrolled: app.isEnrolled(b.id),
                progress: app.batchProgress(b),
                onTap: () => openBatch(b),
              ),
            ),
        ],
    };
    final insets = MediaQuery.paddingOf(context);
    return RefreshIndicator(
      edgeOffset: insets.top,
      onRefresh: () async {
        await app.syncFromServer();
      },
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        key: ValueKey('home-${app.selectedExamId}'),
        scrollCacheExtent: const ScrollCacheExtent.pixels(500),
        padding: EdgeInsets.fromLTRB(18, insets.top + 14, 18, insets.bottom + 114),
        children: [
          Row(
            children: [
              if (MediaQuery.sizeOf(context).width >= 360 &&
                  MediaQuery.sizeOf(context).width < 900 &&
                  MediaQuery.textScalerOf(context).scale(16) <= 19) ...[
                Semantics(
                  label: 'PaperOne',
                  image: true,
                  child: const PaperOneMark(size: 38),
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      layout.text('tabs', 'home', s.greeting(firstName)),
                      style: text.headlineMedium,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Semantics(
                      button: true,
                      label: hi ? 'परीक्षा बदलें' : 'Change exam',
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => Scaffold.of(context).openEndDrawer(),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Row(
                            children: [
                              Flexible(
                                child: Text(
                                  '${app.selectedExam.shortName}  ·  ${app.examDaysLeft} ${hi ? "दिन बाकी" : "days left"}',
                                  style: text.bodySmall?.copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Icon(
                                Icons.expand_more_rounded,
                                size: 17,
                                color: p.textSecondary,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Semantics(
                label: app.isHindi ? 'ताज़ा करें' : 'Refresh live updates',
                button: true,
                child: SoftTap(
                  width: 44,
                  height: 44,
                  isCircle: true,
                  elevation: 0.6,
                  onTap: () async {
                    final ok = await app.syncFromServer();
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            ok
                                ? (app.isHindi ? 'ताज़ा अपडेट लोड हो गए' : 'Synced live updates')
                                : (app.isHindi ? 'ऑफ़लाइन — सेव डेटा दिख रहा है' : 'Offline — showing saved data'),
                          ),
                          duration: const Duration(seconds: 2),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    }
                  },
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      app.isSyncing
                          ? SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: p.accent,
                              ),
                            )
                          : Icon(
                              Icons.refresh_rounded,
                              size: 20,
                              color: p.textPrimary,
                            ),
                      Positioned(
                        top: 9,
                        right: 9,
                        child: Container(
                          width: 7,
                          height: 7,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: app.liveConnected
                                ? const Color(0xFF10B981)
                                : (app.serverOnline
                                    ? const Color(0xFFF59E0B)
                                    : p.textMuted),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Semantics(
                label: 'Notifications',
                button: true,
                child: NotificationBellButton(
                  onTap: () => showNotificationsSheet(context),
                ),
              ),
              const SizedBox(width: 10),
              Semantics(
                label: s.menuTitle,
                button: true,
                child: SoftTap(
                  width: 44,
                  height: 44,
                  isCircle: true,
                  elevation: 0.6,
                  onTap: () => Scaffold.of(context).openEndDrawer(),
                  child: Icon(
                    Icons.tune_rounded,
                    size: 20,
                    color: p.textPrimary,
                  ),
                ),
              ),
            ],
          ),
          if (app.liveAnnouncementBanner != null) ...[
            const SizedBox(height: 14),
            SoftSurface(
              borderRadius: 20,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  Icon(Icons.campaign_rounded, size: 20, color: p.accent),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          hi ? 'लाइव घोषणा' : 'LIVE ANNOUNCEMENT',
                          style: text.labelSmall?.copyWith(
                            color: p.accent,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(app.liveAnnouncementBanner!, style: text.bodySmall),
                      ],
                    ),
                  ),
                  IconButton(
                    visualDensity: VisualDensity.compact,
                    onPressed: app.dismissLiveAnnouncementBanner,
                    icon: Icon(Icons.close_rounded, size: 18, color: p.textSecondary),
                  ),
                ],
              ),
            ),
          ],
          for (final id in layout.order('sections', StudentLayout.home)) ...[
            ...layoutCards(context, app, 'home', id),
            if (layout.visible(id) && blocks.containsKey(id)) ...[
              SizedBox(height: layout.gap),
              ...blocks[id]!,
            ],
          ],
          ...layoutCards(context, app, 'home', 'end'),
          const SizedBox(height: 18),
          SoftTap(
            borderRadius: 24,
            elevation: 0.65,
            padding: const EdgeInsets.all(16),
            onTap: () => showPaperOnePassSheet(context),
            child: Row(
              children: [
                SoftRecessed(
                  width: 44,
                  height: 44,
                  isCircle: true,
                  depth: 0.55,
                  child: Icon(
                    Icons.workspace_premium_rounded,
                    size: 21,
                    color: app.hasPassPro ? p.warning : p.accent,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        app.hasPassPro
                            ? 'PaperOne ${app.passTierLabel}'
                            : (hi ? 'PaperOne Pass देखें' : 'Explore PaperOne Pass'),
                        style: text.titleMedium,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        app.hasPassMax
                            ? (hi ? 'OneAI अनलिमिटेड सक्रिय' : 'OneAI Unlimited active')
                            : app.hasPassPro
                            ? (hi ? 'Pro मॉक टेस्ट और 50 OneAI/दिन' : 'Pro mocks & 50 OneAI/day')
                            : (hi
                                ? 'Free ₹0 · Pass Pro ₹199/माह · Pro Max ₹399/माह'
                                : 'Free ₹0 · Pass Pro ₹199/mo · Pro Max ₹399/mo'),
                        style: text.bodySmall,
                      ),
                    ],
                  ),
                ),
                Icon(Icons.arrow_forward_rounded, size: 18, color: p.accent),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LessonCard extends StatelessWidget {
  const _LessonCard({required this.batch});
  final BatchCourse batch;

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);
    final p = SoftPalette.of(context);
    final text = Theme.of(context).textTheme;
    final pending = batch.lectures.where((l) => !app.isLectureCompleted(l.id));
    final lesson =
        pending.where((l) => l.id == app.lastLectureId).firstOrNull ??
        pending.firstOrNull ??
        batch.lectures.first;
    final position = app.lecturePosition(lesson.id);
    final progress = app.batchProgress(batch);
    final hi = app.isHindi;
    final label = position > 0 && position < 1
        ? s.resume
        : pending.isEmpty
        ? (hi ? 'फिर से देखें' : 'Replay')
        : (hi ? 'शुरू करें' : 'Start lecture');

    return SoftSurface(
      elevation: 1.05,
      borderRadius: 30,
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            app.layout.text('sections', 'lesson', s.continueLearning),
            style: text.labelSmall?.copyWith(
              letterSpacing: hi ? 0 : 1.4,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lesson.title,
                      style: text.titleLarge?.copyWith(fontSize: 21),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${batch.title} · ${lesson.duration}',
                      style: text.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              SoftStatRing(
                progress: progress,
                label: '${(progress * 100).round()}%',
                sublabel: hi ? 'बैच' : 'BATCH',
                size: MediaQuery.sizeOf(context).width < 355 ? 76 : 90,
                strokeWidth: 5,
              ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                flex: 3,
                child: SoftTap(
                  borderRadius: 26,
                  elevation: 0.8,
                  color: p.accent,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 13,
                  ),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute<void>(
                      builder: (_) =>
                          LecturePlayerScreen(batch: batch, lecture: lesson),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.play_arrow_rounded,
                        color: p.onAccent,
                        size: 20,
                      ),
                      const SizedBox(width: 5),
                      Flexible(
                        child: Text(
                          label,
                          textAlign: TextAlign.center,
                          style: text.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: p.onAccent,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                flex: 2,
                child: SoftTap(
                  borderRadius: 26,
                  elevation: 0.5,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 5,
                    vertical: 13,
                  ),
                  onTap: () => showFocusTimerSheet(context),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.timer_outlined,
                        size: 18,
                        color: p.textPrimary,
                      ),
                      const SizedBox(width: 5),
                      Flexible(
                        child: Text(
                          s.focus,
                          style: text.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Shortcut extends StatelessWidget {
  const _Shortcut({
    required this.icon,
    required this.label,
    required this.onTap,
  });
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Semantics(
        button: true,
        child: GestureDetector(
          onTap: onTap,
          behavior: HitTestBehavior.opaque,
          child: Column(
            children: [
              SoftTap(
                width: 54,
                height: 54,
                isCircle: true,
                elevation: 0.65,
                onTap: onTap,
                child: Icon(
                  icon,
                  size: 22,
                  color: SoftPalette.of(context).accent,
                ),
              ),
              const SizedBox(height: 9),
              Text(
                label,
                textAlign: TextAlign.center,
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StudyPlan extends StatelessWidget {
  const _StudyPlan();

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final p = SoftPalette.of(context);
    final text = Theme.of(context).textTheme;
    final tasks = app.dailyMissions;
    final done = tasks.where((m) => m.done).length;
    final hi = app.isHindi;
    const hindi = ['एक लेक्चर देखें', 'आज की DPP हल करें', 'एक टॉपिक दोहराएँ'];

    return SoftSurface(
      elevation: 0.68,
      borderRadius: 26,
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 10),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  app.layout.text(
                    'sections',
                    'plan',
                    hi ? 'आज की योजना' : 'Today’s plan',
                  ),
                  style: text.titleLarge,
                ),
              ),
              Text(
                '$done / ${tasks.length}',
                style: text.bodySmall?.copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
          InkWell(
            onTap: () => showDailyGoalSheet(context),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Row(
                children: [
                  Expanded(
                    child: SoftProgressBar(
                      value: (app.studiedMinutesToday / app.dailyGoalMinutes)
                          .clamp(0, 1),
                      height: 7,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Text(
                    '${app.studiedMinutesToday} / ${app.dailyGoalMinutes} min',
                    style: text.bodySmall,
                  ),
                  const Icon(Icons.chevron_right_rounded, size: 18),
                ],
              ),
            ),
          ),
          for (final (i, task) in tasks.indexed)
            Semantics(
              checked: task.done,
              child: InkWell(
                onTap: () => app.toggleDailyMission(i),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 46),
                  child: Row(
                    children: [
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 160),
                        width: 23,
                        height: 23,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: task.done ? p.accent : p.recessed,
                          border: Border.all(
                            color: task.done ? p.accent : p.textMuted,
                            width: 1.4,
                          ),
                        ),
                        child: task.done
                            ? Icon(
                                Icons.check_rounded,
                                size: 16,
                                color: p.onAccent,
                              )
                            : null,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          hi && i < hindi.length ? hindi[i] : task.title,
                          style: text.bodyMedium?.copyWith(
                            color: task.done ? p.textSecondary : p.textPrimary,
                            decoration: task.done
                                ? TextDecoration.lineThrough
                                : null,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _CompactBatchCard extends StatelessWidget {
  const _CompactBatchCard({
    required this.batch,
    required this.enrolled,
    required this.progress,
    required this.onTap,
  });

  final BatchCourse batch;
  final bool enrolled;
  final double progress;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return SoftTap(
      borderRadius: 26,
      elevation: 0.8,
      padding: const EdgeInsets.all(16),
      onTap: onTap,
      child: Row(
        children: [
          SoftRecessed(
            width: 54,
            height: 54,
            borderRadius: 18,
            depth: 0.65,
            child: Center(
              child: Text(
                batch.facultyInitials,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: batch.isFree ? p.success : p.accent,
                ),
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        batch.title,
                        style: Theme.of(context).textTheme.titleMedium,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    Text(
                      enrolled
                          ? 'Enrolled'
                          : (batch.isFree ? 'FREE' : '₹${batch.price}'),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: enrolled || batch.isFree ? p.success : p.accent,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  '${batch.facultyName} · ${AppStateScope.of(context).batchPapers(batch.examId).length} tests · ${batch.lectures.where((l) => l.hasDpp).length} DPPs',
                  style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                if (enrolled) ...[
                  const SizedBox(height: 8),
                  SoftProgressBar(value: progress, height: 5.5),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../screens/batch_detail_screen.dart';
import '../screens/mock_test_screen.dart';
import '../screens/pw_sheets.dart';
import '../screens/test_briefing_screen.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

/// Opens the exam date countdown & quick goal picker (replacing the drawer
/// hijack when tapping the top `JEE · 34 days left` pill).
void showExamCountdownSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 520),
    backgroundColor: Colors.transparent,
    builder: (_) => _ExamCountdownSheet(app: app),
  );
}

/// Opens the Home Card Deck customizer so each student can hide/show or reorder
/// the swipeable follow-up cards (keeping Personal Overview pinned first).
void showHomeDeckEditorSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 560),
    backgroundColor: Colors.transparent,
    builder: (_) => _HomeDeckEditorSheet(app: app),
  );
}

String _cardLabel(String id, bool hi) => switch (id) {
  'welcome' => hi ? 'मेरा डैशबोर्ड' : 'Personal Overview',
  'program' => hi ? 'आगे का प्रोग्राम' : 'Upcoming Program',
  'test' => hi ? 'अगला मॉक टेस्ट' : 'Next Mock Test',
  'progress' => hi ? 'स्ट्रीक और प्रगति' : 'Streak & Progress',
  'tasks' => hi ? 'आज की योजना' : 'Today’s Tasks',
  _ => id,
};

String _cardHint(String id, bool hi) => switch (id) {
  'welcome' => hi ? 'आपका नाम, लक्ष्य और स्ट्रीक' : 'Your name, exam goal & streak',
  'program' => hi ? 'अगली क्लास या लाइव सेशन' : 'Next lecture or live session',
  'test' => hi ? 'तैयार या अधूरा टेस्ट' : 'Ready or in-progress mock test',
  'progress' => hi ? '7-दिन की निरंतरता और XP' : '7-day consistency & XP',
  'tasks' => hi ? 'बाकी बचे आज के काम' : 'Remaining daily checklist',
  _ => '',
};

IconData _cardIcon(String id) => switch (id) {
  'welcome' => Icons.person_outline_rounded,
  'program' => Icons.play_circle_outline_rounded,
  'test' => Icons.assignment_outlined,
  'progress' => Icons.bar_chart_rounded,
  'tasks' => Icons.check_circle_outline_rounded,
  _ => Icons.layers_outlined,
};

String _timeGreeting(bool hi, DateTime now) {
  final h = now.hour;
  if (h < 5) return hi ? 'देर रात पढ़ाई' : 'Late night study';
  if (h < 12) return hi ? 'सुप्रभात' : 'Good morning';
  if (h < 17) return hi ? 'शुभ दोपहर' : 'Good afternoon';
  if (h < 21) return hi ? 'शुभ संध्या' : 'Good evening';
  return hi ? 'नाइट रिवीज़न' : 'Evening revision';
}

String _displayName(String raw) {
  final clean = raw.trim().replaceAll(RegExp(r'\s+'), ' ');
  if (clean.isEmpty) return 'Student';
  if (clean.length > 22) {
    final first = clean.split(' ').first;
    return first.length <= 22 ? first : first.substring(0, 22);
  }
  return clean;
}

/// Swipeable native Soft-UI card deck sitting cleanly at the top of Home.
/// Uses strictly PaperOne's monochrome ceramic design language — zero gimmicks.
class PersonalHomeDeck extends StatefulWidget {
  const PersonalHomeDeck({
    super.key,
    required this.customGreeting,
  });

  final String? customGreeting;

  @override
  State<PersonalHomeDeck> createState() => _PersonalHomeDeckState();
}

class _PersonalHomeDeckState extends State<PersonalHomeDeck> {
  final PageController _pageCtrl = PageController();
  int _activeIndex = 0;

  @override
  void dispose() {
    _pageCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final cards = app.visibleHomeCards;
    final safeIdx = _activeIndex.clamp(0, cards.length - 1);

    if (safeIdx != _activeIndex && _pageCtrl.hasClients) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _pageCtrl.hasClients) {
          _pageCtrl.jumpToPage(safeIdx);
          setState(() => _activeIndex = safeIdx);
        }
      });
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          height: 170,
          child: PageView.builder(
            controller: _pageCtrl,
            clipBehavior: Clip.none,
            itemCount: cards.length,
            onPageChanged: (i) {
              HapticFeedback.selectionClick();
              setState(() => _activeIndex = i);
            },
            itemBuilder: (context, index) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 8),
              child: _buildCard(context, app, p, cards[index], hi),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Row(
            children: [
              // Minimal page indicator dots
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List.generate(cards.length, (i) {
                  final active = i == safeIdx;
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    margin: const EdgeInsets.only(right: 6),
                    width: active ? 18 : 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: active
                          ? p.textPrimary
                          : p.textMuted.withValues(alpha: 0.42),
                      borderRadius: BorderRadius.circular(99),
                    ),
                  );
                }),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  _cardLabel(cards[safeIdx], hi),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: p.textMuted,
                  ),
                ),
              ),
              Semantics(
                button: true,
                label: hi ? 'कार्ड एडिट या हाइड करें' : 'Edit or hide cards',
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => showHomeDeckEditorSheet(context),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 4,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.edit_outlined,
                          size: 13.5,
                          color: p.textSecondary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          hi ? 'एडिट' : 'Edit',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: p.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    String id,
    bool hi,
  ) {
    final text = Theme.of(context).textTheme;
    return switch (id) {
      'welcome' => _welcomeCard(context, app, p, text, hi),
      'program' => _programCard(context, app, p, text, hi),
      'test' => _testCard(context, app, p, text, hi),
      'progress' => _progressCard(context, app, p, text, hi),
      'tasks' => _tasksCard(context, app, p, text, hi),
      _ => _welcomeCard(context, app, p, text, hi),
    };
  }

  Widget _welcomeCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    TextTheme text,
    bool hi,
  ) {
    final name = _displayName(app.userName);
    final nameSize = name.length <= 10
        ? 28.0
        : name.length <= 15
            ? 23.0
            : 20.0;
    final greeting = _timeGreeting(hi, DateTime.now());
    final goalPct =
        (app.studiedMinutesToday / app.dailyGoalMinutes).clamp(0.0, 1.0);
    final custom = widget.customGreeting?.trim();

    return SoftSurface(
      borderRadius: 28,
      elevation: p.isDark ? 0.45 : 0.72,
      padding: const EdgeInsets.fromLTRB(20, 18, 18, 18),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  '$greeting · ${app.selectedExam.shortName}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: p.textSecondary,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  custom != null && custom.isNotEmpty ? custom : name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: nameSize,
                    height: 1.08,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.7,
                    color: p.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  hi
                      ? '${app.streakDays} दिन स्ट्रीक · स्वाइप करके आगे देखें →'
                      : '${app.streakDays}d streak · Swipe for schedule →',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: text.bodySmall?.copyWith(color: p.textMuted),
                ),
              ],
            ),
          ),
          const SizedBox(width: 14),
          SoftStatRing(
            progress: goalPct,
            label: '${(goalPct * 100).round()}%',
            sublabel: hi ? 'लक्ष्य' : 'GOAL',
            size: 76,
            strokeWidth: 4.5,
          ),
        ],
      ),
    );
  }

  Widget _programCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    TextTheme text,
    bool hi,
  ) {
    final batches = app.catalogBatches
        .where((b) => b.examId == app.selectedExamId)
        .toList();
    final upcoming = MockData.liveClasses
        .where((item) => batches.any((b) => b.id == item.batchId))
        .firstOrNull;
    final batch = upcoming != null
        ? batches.where((b) => b.id == upcoming.batchId).firstOrNull
        : batches.where((b) => app.isEnrolled(b.id)).firstOrNull ??
            batches.firstOrNull;
    final title = upcoming?.title ??
        (batch?.lectures.firstOrNull?.title ??
            (hi ? 'अपनी अगली क्लास शुरू करें' : 'Explore upcoming classes'));
    final subtitle = upcoming != null
        ? upcoming.faculty
        : (batch?.title ?? app.selectedExam.name);

    return SoftTap(
      borderRadius: 28,
      elevation: p.isDark ? 0.45 : 0.72,
      padding: const EdgeInsets.fromLTRB(20, 18, 18, 18),
      onTap: () {
        if (batch != null) {
          Navigator.push(
            context,
            MaterialPageRoute<void>(
              builder: (_) => BatchDetailScreen(batch: batch),
            ),
          );
        } else {
          app.setTab(1);
        }
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Text(
                hi ? 'आगे का प्रोग्राम' : 'UPCOMING PROGRAM',
                style: text.labelSmall?.copyWith(
                  letterSpacing: hi ? 0 : 1.1,
                  fontWeight: FontWeight.w800,
                  color: p.textSecondary,
                ),
              ),
              const Spacer(),
              Icon(Icons.arrow_forward_rounded, size: 18, color: p.textPrimary),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: text.titleLarge?.copyWith(fontSize: 19, height: 1.18),
              ),
              const SizedBox(height: 5),
              Text(
                subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: text.bodySmall,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _testCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    TextTheme text,
    bool hi,
  ) {
    final tests = app.catalogTests.where(
      (t) =>
          t.examId == app.selectedExamId &&
          !t.isLocked &&
          (!t.isPro || app.hasPassPro) &&
          t.questions.isNotEmpty,
    );
    final saved = app.savedTestSession;
    final resume = tests.where((t) => t.id == saved?['testId']).firstOrNull;
    final test = resume ??
        tests.where((t) => app.latestAttemptFor(t.id) == null).firstOrNull ??
        tests.firstOrNull;

    return SoftTap(
      borderRadius: 28,
      elevation: p.isDark ? 0.45 : 0.72,
      padding: const EdgeInsets.fromLTRB(20, 18, 18, 18),
      onTap: () {
        if (test == null) {
          app.setTab(2);
          return;
        }
        Navigator.push(
          context,
          MaterialPageRoute<void>(
            builder: (_) => resume != null
                ? MockTestScreen(test: resume, resumeSession: saved)
                : TestBriefingScreen(test: test),
          ),
        );
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Text(
                resume != null
                    ? (hi ? 'अधूरा टेस्ट' : 'RESUME TEST')
                    : (hi ? 'अगला मॉक टेस्ट' : 'NEXT MOCK TEST'),
                style: text.labelSmall?.copyWith(
                  letterSpacing: hi ? 0 : 1.1,
                  fontWeight: FontWeight.w800,
                  color: p.textSecondary,
                ),
              ),
              const Spacer(),
              Icon(Icons.arrow_forward_rounded, size: 18, color: p.textPrimary),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                test?.title ?? (hi ? 'सभी मॉक टेस्ट देखें' : 'Browse mock tests'),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: text.titleLarge?.copyWith(fontSize: 19, height: 1.18),
              ),
              const SizedBox(height: 5),
              Text(
                test != null
                    ? '${test.questions.length} ${hi ? "प्रश्न" : "questions"} · ${test.durationMinutes} min · ${test.totalMarks} ${hi ? "अंक" : "marks"}'
                    : app.selectedExam.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: text.bodySmall,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _progressCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    TextTheme text,
    bool hi,
  ) {
    final days = List.generate(7, (i) {
      final d = DateTime.now().subtract(Duration(days: 6 - i));
      return app.hasStudyActivity(d);
    });
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    final startIdx = (DateTime.now().weekday - 7) % 7;

    return SoftSurface(
      borderRadius: 28,
      elevation: p.isDark ? 0.45 : 0.72,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Text(
                hi ? 'स्ट्रीक और निरंतरता' : 'WEEKLY RHYTHM',
                style: text.labelSmall?.copyWith(
                  letterSpacing: hi ? 0 : 1.1,
                  fontWeight: FontWeight.w800,
                  color: p.textSecondary,
                ),
              ),
              const Spacer(),
              Text(
                '${app.totalXp} XP',
                style: text.titleSmall?.copyWith(fontWeight: FontWeight.w800),
              ),
            ],
          ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${app.streakDays} ${hi ? "दिन" : "days"}',
                      style: text.headlineMedium?.copyWith(
                        fontSize: 28,
                        height: 1.0,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${app.attendancePercent}% ${hi ? "निरंतरता" : "this week"}',
                      style: text.bodySmall,
                    ),
                  ],
                ),
              ),
              Row(
                children: List.generate(7, (i) {
                  final on = days[i];
                  final lbl = labels[(startIdx + i + 7) % 7];
                  return Padding(
                    padding: const EdgeInsets.only(left: 7),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 10,
                          height: on ? 30 : 12,
                          decoration: BoxDecoration(
                            color: on
                                ? p.textPrimary
                                : p.textMuted.withValues(alpha: 0.25),
                            borderRadius: BorderRadius.circular(99),
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          lbl,
                          style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w700,
                            color: p.textMuted,
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _tasksCard(
    BuildContext context,
    AppState app,
    SoftPalette p,
    TextTheme text,
    bool hi,
  ) {
    final tasks = app.dailyMissions;
    final done = tasks.where((m) => m.done).length;
    final pct = tasks.isEmpty ? 0.0 : done / tasks.length;
    return SoftTap(
      borderRadius: 28,
      elevation: p.isDark ? 0.45 : 0.72,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
      onTap: () => showDailyGoalSheet(context),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Text(
                hi ? 'आज की योजना' : 'TODAY’S FOCUS',
                style: text.labelSmall?.copyWith(
                  letterSpacing: hi ? 0 : 1.1,
                  fontWeight: FontWeight.w800,
                  color: p.textSecondary,
                ),
              ),
              const Spacer(),
              Text(
                '$done / ${tasks.length}',
                style: text.titleSmall?.copyWith(fontWeight: FontWeight.w800),
              ),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                done == tasks.length && tasks.isNotEmpty
                    ? (hi ? 'आज के सभी काम पूरे!' : 'All daily tasks complete')
                    : (hi
                        ? '${tasks.length - done} काम बाकी · ${app.studiedMinutesToday}/${app.dailyGoalMinutes}m'
                        : '${tasks.length - done} left · ${app.studiedMinutesToday}/${app.dailyGoalMinutes} min studied'),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: text.titleLarge?.copyWith(fontSize: 18.5),
              ),
              const SizedBox(height: 12),
              SoftProgressBar(value: pct, height: 8),
            ],
          ),
        ],
      ),
    );
  }
}

class _ExamCountdownSheet extends StatelessWidget {
  const _ExamCountdownSheet({required this.app});
  final AppState app;

  String _fmtDate(DateTime d) =>
      '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final hi = app.isHindi;

    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final custom = app.customExamDate;
        final days = app.examDaysLeft;
        return Material(
          color: p.background,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
          clipBehavior: Clip.antiAlias,
          child: SafeArea(
            top: false,
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 22),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: p.divider,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              hi ? 'परीक्षा काउंटडाउन' : 'Exam countdown',
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                            const SizedBox(height: 2),
                            Text(
                              custom != null
                                  ? '${app.selectedExam.name} · ${_fmtDate(custom)}'
                                  : '${app.selectedExam.name} · ${hi ? "डिफ़ॉल्ट तारीख" : "Default date"}',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                      SoftRecessed(
                        borderRadius: 16,
                        depth: 0.55,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        child: Column(
                          children: [
                            Text(
                              '$days',
                              style: TextStyle(
                                fontSize: 20,
                                height: 1.0,
                                fontWeight: FontWeight.w800,
                                color: p.textPrimary,
                              ),
                            ),
                            Text(
                              hi ? 'दिन बाकी' : 'LEFT',
                              style: TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.6,
                                color: p.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Text(
                    hi ? 'तेज़ी से तारीख चुनें' : 'QUICK SET',
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.9,
                      color: p.textMuted,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 9,
                    runSpacing: 9,
                    children: [
                      for (final d in const [15, 30, 60, 90, 180])
                        SoftChip(
                          label: hi ? '+$d दिन' : '+$d days',
                          onTap: () => app.setCustomExamDate(
                            DateTime.now().add(Duration(days: d)),
                          ),
                        ),
                      if (custom != null)
                        SoftChip(
                          label: hi ? 'डिफ़ॉल्ट' : 'Reset',
                          onTap: () => app.setCustomExamDate(null),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(99),
                        ),
                        side: BorderSide(color: p.divider),
                        foregroundColor: p.textPrimary,
                      ),
                      icon: const Icon(Icons.calendar_today_outlined, size: 17),
                      label: Text(
                        hi ? 'अपनी परीक्षा तारीख चुनें' : 'Pick exact exam date',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      onPressed: () async {
                        final now = DateTime.now();
                        final picked = await showDatePicker(
                          context: context,
                          initialDate: custom != null && custom.isAfter(now)
                              ? custom
                              : now.add(Duration(days: days > 0 ? days : 30)),
                          firstDate: now,
                          lastDate: now.add(const Duration(days: 1500)),
                        );
                        if (picked != null) {
                          app.setCustomExamDate(picked);
                        }
                      },
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    hi ? 'परीक्षा लक्ष्य बदलें' : 'SWITCH EXAM GOAL',
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.9,
                      color: p.textMuted,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 9,
                    runSpacing: 9,
                    children: [
                      for (final exam in app.availableExams)
                        SoftChip(
                          label: exam.shortName,
                          isActive: exam.id == app.selectedExamId,
                          accent: exam.id == app.selectedExamId,
                          onTap: () {
                            if (exam.id != app.selectedExamId) {
                              app.selectExam(exam.id);
                            }
                          },
                        ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: p.accent,
                        foregroundColor: p.onAccent,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                      onPressed: () => Navigator.pop(context),
                      child: Text(
                        hi ? 'सेव करें' : 'Done',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _HomeDeckEditorSheet extends StatelessWidget {
  const _HomeDeckEditorSheet({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final hi = app.isHindi;

    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final order = app.homeCardOrder;
        final hidden = app.hiddenHomeCards;

        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(context).height * 0.82,
          ),
          child: Material(
            color: p.background,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
            clipBehavior: Clip.antiAlias,
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 10, 18, 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: p.divider,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                hi ? 'होम कार्ड्स एडिट करें' : 'Customize cards',
                                style: Theme.of(context).textTheme.titleLarge,
                              ),
                              Text(
                                hi
                                    ? 'जो नहीं चाहिए उसे हाइड करें या क्रम बदलें'
                                    : 'Hide what you don’t need or reorder your deck',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                          ),
                        ),
                        TextButton(
                          onPressed: app.resetHomeCards,
                          child: Text(hi ? 'रीसेट' : 'Reset'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Flexible(
                      child: ListView.separated(
                        shrinkWrap: true,
                        itemCount: order.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final id = order[i];
                          final isPinned = id == 'welcome';
                          final isVisible = isPinned || !hidden.contains(id);

                          return SoftSurface(
                            borderRadius: 20,
                            elevation: isVisible ? 0.5 : 0.2,
                            padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
                            child: Row(
                              children: [
                                SoftRecessed(
                                  width: 38,
                                  height: 38,
                                  isCircle: true,
                                  depth: 0.5,
                                  child: Icon(
                                    _cardIcon(id),
                                    size: 18,
                                    color: isVisible
                                        ? p.textPrimary
                                        : p.textMuted,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        _cardLabel(id, hi),
                                        style: TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w700,
                                          color: isVisible
                                              ? p.textPrimary
                                              : p.textMuted,
                                        ),
                                      ),
                                      Text(
                                        isPinned
                                            ? (hi
                                                ? 'हमेशा पहला कार्ड रहेगा'
                                                : 'Always stays pinned first')
                                            : _cardHint(id, hi),
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          color: p.textMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                if (isPinned)
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: p.recessed,
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.push_pin_rounded,
                                          size: 13,
                                          color: p.textSecondary,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          hi ? 'पिन्ड' : 'Pinned',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: p.textSecondary,
                                          ),
                                        ),
                                      ],
                                    ),
                                  )
                                else ...[
                                  IconButton(
                                    visualDensity: VisualDensity.compact,
                                    tooltip: 'Move up',
                                    onPressed: i > 1
                                        ? () => app.moveHomeCard(id, -1)
                                        : null,
                                    icon: const Icon(
                                      Icons.keyboard_arrow_up_rounded,
                                      size: 20,
                                    ),
                                  ),
                                  IconButton(
                                    visualDensity: VisualDensity.compact,
                                    tooltip: 'Move down',
                                    onPressed: i < order.length - 1
                                        ? () => app.moveHomeCard(id, 1)
                                        : null,
                                    icon: const Icon(
                                      Icons.keyboard_arrow_down_rounded,
                                      size: 20,
                                    ),
                                  ),
                                  IconButton(
                                    tooltip: isVisible
                                        ? (hi ? 'हाइड करें' : 'Hide card')
                                        : (hi ? 'दिखाएँ' : 'Show card'),
                                    onPressed: () =>
                                        app.toggleHomeCardVisibility(id),
                                    icon: Icon(
                                      isVisible
                                          ? Icons.visibility_rounded
                                          : Icons.visibility_off_outlined,
                                      size: 20,
                                      color: isVisible
                                          ? p.textPrimary
                                          : p.textMuted,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: p.accent,
                          foregroundColor: p.onAccent,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(99),
                          ),
                        ),
                        onPressed: () => Navigator.pop(context),
                        child: Text(
                          hi ? 'हो गया' : 'Done',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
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

import '../widgets/layout_cards.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/personal_hero.dart';
import 'pass_screen.dart';
import 'study_sheets.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);

    final avgScore = app.attempts.isEmpty
        ? 0.0
        : app.attempts.map((a) => a.percent).reduce((a, b) => a + b) /
              app.attempts.length;

    final insets = MediaQuery.paddingOf(context);
    return ListView(
      scrollCacheExtent: const ScrollCacheExtent.pixels(750),
      padding: EdgeInsets.fromLTRB(16, insets.top + 12, 16, insets.bottom + 114),
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                app.layout.text('tabs','profile',s.profileTitle),
                style: Theme.of(context).textTheme.headlineMedium,
              ),
            ),
            SoftTap(
              width: 40,
              height: 40,
              isCircle: true,
              elevation: 0.65,
              onTap: () {
                app.triggerHaptic('select');
                Scaffold.of(context).openEndDrawer();
              },
              child: Icon(Icons.tune_rounded, size: 19, color: p.textPrimary),
            ),
          ],
        ),
        const SizedBox(height: 20),
        ...layoutCards(context,app,'profile','top'),

        // Profile hero card echoing the exact video card & recessed circular groove
        SoftSurface(
          borderRadius: 34,
          elevation: 1.05,
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 24),
          child: Column(
            children: [
              SizedBox(
                width: 96,
                height: 96,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SoftRecessed(
                      width: 96,
                      height: 96,
                      isCircle: true,
                      depth: 0.9,
                      child: const SizedBox.expand(),
                    ),
                    SoftSurface(
                      width: 68,
                      height: 68,
                      isCircle: true,
                      elevation: 0.65,
                      color: p.surfaceElevated,
                      child: Center(
                        child: Text(
                          app.userInitials,
                          style: TextStyle(
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                            color: p.accent,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Text(
                app.userName,
                style: Theme.of(
                  context,
                ).textTheme.headlineMedium?.copyWith(fontSize: 21),
              ),
              const SizedBox(height: 2),
              Text(
                app.userEmail.isEmpty
                    ? 'Local student profile'
                    : (app.userEmail.endsWith('@phone.paperone.local')
                          ? app.session?.phone ?? 'Phone account'
                          : app.userEmail),
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if(app.session!=null)
                TextButton.icon(
                  icon:const Icon(Icons.sync_rounded,size:17),
                  onPressed:app.syncProgress,
                  label:Text(app.syncStatus),
                ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                alignment: WrapAlignment.center,
                children: [
                  SoftChip(
                    label: 'Target: ${app.selectedExam.name}',
                    accent: true,
                    icon: Icons.flag_outlined,
                  ),
                  SoftChip(
                    label: '${app.totalXp} XP · ${app.studentLevelTitle}',
                    icon: Icons.workspace_premium_outlined,
                  ),
                ],
              ),
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  SoftStatRing(
                    progress: (app.streakDays / 30).clamp(0.0, 1.0),
                    label: '${app.streakDays}',
                    sublabel: 'STREAK',
                    size: 74,
                    strokeWidth: 3.8,
                  ),
                  SoftStatRing(
                    progress: avgScore.clamp(0.0, 1.0),
                    label: '${(avgScore * 100).round()}%',
                    sublabel: 'AVG',
                    size: 74,
                    strokeWidth: 3.8,
                  ),
                  SoftStatRing(
                    progress: app.allTests.isEmpty
                        ? 0.0
                        : (app.attempts.length / app.allTests.length).clamp(
                            0.1,
                            1.0,
                          ),
                    label: '${app.attempts.length}',
                    sublabel: 'TESTS',
                    size: 74,
                    strokeWidth: 3.8,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                alignment: WrapAlignment.center,
                children: [
                  SoftChip(
                    label: '❄ ${app.streakFreezes} Streak Freezes',
                    onTap: () {
                      final used = app.useStreakFreeze();
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            used
                                ? 'Streak protected for 1 day!'
                                : 'No streak freezes left this month.',
                          ),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                    padding: const EdgeInsets.symmetric(
                      horizontal: 11,
                      vertical: 5,
                    ),
                  ),
                  if (app.hasPassPro)
                    SoftChip(
                      label: app.hasPassMax ? '★ Pro Max' : '★ Pass Pro',
                      accent: true,
                      onTap: () => showPaperOnePassSheet(context),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 5,
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),

        // PaperOne Pass Subscription Card (Web parity: Free / Pass Pro / Pro Max)
        SoftTap(
          borderRadius: 28,
          elevation: 0.88,
          padding: const EdgeInsets.all(18),
          onTap: () => showPaperOnePassSheet(context),
          child: Row(
            children: [
              SoftRecessed(
                width: 48,
                height: 48,
                isCircle: true,
                depth: 0.65,
                child: Icon(
                  Icons.workspace_premium_rounded,
                  size: 24,
                  color: app.hasPassPro ? p.warning : p.accent,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          'PaperOne Pass',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
                          decoration: BoxDecoration(
                            color: app.hasPassPro
                                ? p.success.withValues(alpha: 0.16)
                                : p.accent.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text(
                            app.passTierLabel.toUpperCase(),
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.5,
                              color: app.hasPassPro ? p.success : p.accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      app.hasPassMax
                          ? 'OneAI Unlimited · All 7 exams unlocked'
                          : app.hasPassPro
                          ? 'Pro mocks unlocked · 50 OneAI/day'
                          : 'Free · Pass Pro ₹199/mo · Pro Max ₹399/mo',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: p.textMuted),
            ],
          ),
        ),
        const SizedBox(height: 14),

        // Personalize your Home card (moved off front Home screen!)
        SoftTap(
          borderRadius: 26,
          elevation: 0.72,
          padding: const EdgeInsets.all(16),
          onTap: () => showHomeDeckEditorSheet(context),
          child: Row(
            children: [
              SoftRecessed(
                width: 44,
                height: 44,
                isCircle: true,
                depth: 0.58,
                child: Icon(
                  Icons.dashboard_customize_outlined,
                  size: 21,
                  color: p.accent,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      app.isHindi ? 'अपना होम पर्सनलाइज़ करें' : 'Personalize your Home',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      app.isHindi
                          ? 'स्वाइप कार्ड्स हाइड या रीऑर्डर करें (${app.visibleHomeCards.length} दिख रहे हैं)'
                          : 'Hide or reorder swipe cards (${app.visibleHomeCards.length} active)',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: p.textMuted),
            ],
          ),
        ),
        const SizedBox(height: 18),

        // Parent View Weekly Report Summary
        SoftSurface(
          borderRadius: 28,
          elevation: 0.85,
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.family_restroom_rounded,
                    size: 19,
                    color: p.accent,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Parent Report View',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  SoftChip(
                    label: app.totalViolations == 0
                        ? 'Clean ✓'
                        : '${app.totalViolations} Alert${app.totalViolations == 1 ? '' : 's'}',
                    accent: app.totalViolations > 0,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 3,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                'Weekly snapshot: ${app.attendancePercent}% study-day consistency, ${app.attempts.length} tests completed, ${app.totalViolations} proctoring alert${app.totalViolations == 1 ? '' : 's'}.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),

        // Lectures Attended card
        SoftSurface(
          borderRadius: 28,
          elevation: 0.9,
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Lectures Attended',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: p.warning.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      '🔥 ${app.streakDays}d study streak',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: p.warning,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Text(
                    'Lectures Completed',
                    style: TextStyle(fontSize: 12, color: p.textSecondary),
                  ),
                  const Spacer(),
                  Text(
                    '${app.completedLecturesCount}/${app.totalLecturesCount}',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      color: p.textPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              SoftProgressBar(
                value: app.totalLecturesCount == 0
                    ? 0.0
                    : app.completedLecturesCount / app.totalLecturesCount,
                height: 8,
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _WatchMetric(
                      value:
                          '${app.completedChaptersCount}/${app.totalChaptersCount}',
                      label: 'Chapters Completed',
                    ),
                  ),
                  Container(
                    width: 1,
                    height: 30,
                    color: p.divider.withValues(alpha: 0.6),
                  ),
                  Expanded(
                    child: _WatchMetric(
                      value: app.totalWatchTimeLabel,
                      label: 'Total Watch Time',
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),

        // Live Score Trend Chart (driven by real test attempts)
        const _ScoreTrendCard(),
        const SizedBox(height: 18),

        // Weekly DPP Performance Bar Chart (dynamic today bar)
        const _WeeklyDppChartCard(),
        const SizedBox(height: 18),

        // Attendance Ring & Weekly Calendar Strip
        const _AttendanceCard(),
        const SizedBox(height: 22),

        // Study Tools & Student Library (app settings moved to Drawer -> Settings)
        SoftSectionHeader(title: s.studyTools),
        const SizedBox(height: 12),
        SoftSurface(
          borderRadius: 26,
          elevation: 0.78,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
          child: Column(
            children: [
              _PrefRow(
                icon: Icons.notifications_none_rounded,
                title: 'Notifications',
                subtitle: app.unreadNotificationCount > 0
                    ? '${app.unreadNotificationCount} unread alerts'
                    : 'All caught up',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showNotificationsSheet(context),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.auto_awesome_rounded,
                title: 'Study Vault',
                subtitle: 'Recorded lectures library',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showStudyVaultSheet(context),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              ListenableBuilder(
                listenable: app.pdfs,
                builder: (context, _) => _PrefRow(
                  icon: Icons.download_for_offline_outlined,
                  title: 'Offline Downloads',
                  subtitle:
                      '${app.pdfs.saved.length} saved PDFs ready offline',
                  trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                  onTap: () => showDownloadsSheet(context),
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.history_rounded,
                title: 'Tests Attempted',
                subtitle: '${app.attempts.length} mock reports logged',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => app.setTab(2),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.timer_outlined,
                title: 'Focus Pomodoro Timer',
                subtitle: 'Deep study countdown ring',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showFocusTimerSheet(context),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.track_changes_rounded,
                title: 'Daily Study Goal',
                subtitle: '${app.dailyGoalMinutes} min / day target',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showDailyGoalSheet(context),
              ),
            ],
          ),
        ),
        ...layoutCards(context, app, 'profile', 'end'),
      ],
    );
  }
}

class _WatchMetric extends StatelessWidget {
  const _WatchMetric({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Column(
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w800,
            color: p.textPrimary,
          ),
        ),
        const SizedBox(height: 2),
        Text(label, style: TextStyle(fontSize: 11, color: p.textMuted)),
      ],
    );
  }
}

class _ScoreTrendCard extends StatelessWidget {
  const _ScoreTrendCard();

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final attempts = app.attempts.reversed.toList();
    final recent = attempts.length > 6
        ? attempts.sublist(attempts.length - 6)
        : attempts;
    final avgPct = recent.isEmpty
        ? 0
        : ((recent.map((a) => a.percent).reduce((a, b) => a + b) /
                      recent.length) *
                  100)
              .round();

    return SoftSurface(
      borderRadius: 28,
      elevation: 0.9,
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Recent Mock Scores',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              SoftChip(
                label: recent.isEmpty ? 'No attempts' : 'Avg $avgPct%',
                accent: recent.isNotEmpty,
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (recent.isEmpty)
            Text(
              'Attempt any mock test to see your score trend chart here.',
              style: Theme.of(context).textTheme.bodySmall,
            )
          else
            SizedBox(
              height: 120,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: List.generate(recent.length, (i) {
                  final a = recent[i];
                  final pct = (a.percent * 100).round();
                  final h = (a.percent.clamp(0.10, 1.0)) * 74.0;
                  final isLatest = i == recent.length - 1;
                  return Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          '$pct%',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: isLatest ? p.accent : p.textMuted,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Container(
                          width: 20,
                          height: h,
                          decoration: BoxDecoration(
                            color: isLatest
                                ? p.accent
                                : p.textMuted.withValues(alpha: 0.35),
                            borderRadius: BorderRadius.circular(7),
                          ),
                        ),
                        const SizedBox(height: 7),
                        Text(
                          '${a.completedAt.month}/${a.completedAt.day}',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            color: isLatest ? p.textPrimary : p.textMuted,
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ),
            ),
        ],
      ),
    );
  }
}

class _WeeklyDppChartCard extends StatelessWidget {
  const _WeeklyDppChartCard();

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    final days = List.generate(7, (i) {
      final date = DateTime.now().subtract(Duration(days: 6 - i));
      return (date, weekdays[date.weekday - 1], app.dppsSolvedOn(date));
    });
    final maxValue = days
        .map((d) => d.$3)
        .fold<int>(1, (a, b) => a > b ? a : b);
    final weekTotal = days.fold<int>(0, (sum, d) => sum + d.$3);

    return SoftSurface(
      borderRadius: 28,
      elevation: 0.9,
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Weekly DPPs Solved',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              SoftChip(
                label: 'Today ${app.dppsSolvedOn(DateTime.now())}',
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '$weekTotal completions in the last 7 days',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 14),
          if (weekTotal == 0)
            Text(
              'DPPs you mark as solved will appear in this weekly view.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          SizedBox(
            height: 108,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: days.map((day) {
                final isToday =
                    day.$1.year == DateTime.now().year &&
                    day.$1.month == DateTime.now().month &&
                    day.$1.day == DateTime.now().day;
                final height = day.$3 == 0 ? 3.0 : (day.$3 / maxValue) * 62.0;
                return Expanded(
                  child: Semantics(
                    label:
                        '${day.$1.month}/${day.$1.day}: ${day.$3} DPPs solved',
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          '${day.$3}',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: isToday ? p.accent : p.textMuted,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Container(
                          width: 20,
                          height: height,
                          decoration: BoxDecoration(
                            color: isToday
                                ? p.accent
                                : p.textMuted.withValues(alpha: .34),
                            borderRadius: BorderRadius.circular(7),
                          ),
                        ),
                        const SizedBox(height: 7),
                        Text(
                          day.$2,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: isToday
                                ? FontWeight.w800
                                : FontWeight.w600,
                            color: isToday ? p.textPrimary : p.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }
}

class _AttendanceCard extends StatelessWidget {
  const _AttendanceCard();

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final days = List.generate(7, (i) {
      final date = DateTime.now().subtract(Duration(days: 6 - i));
      return (
        date,
        const ['M', 'T', 'W', 'T', 'F', 'S', 'S'][date.weekday - 1],
        app.hasStudyActivity(date),
      );
    });
    return SoftSurface(
      borderRadius: 28,
      elevation: 0.9,
      padding: const EdgeInsets.all(18),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Study Consistency',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              SoftChip(
                label: 'Last 7 days',
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SoftStatRing(
            progress: app.attendancePercent / 100.0,
            label: '${app.attendancePercent}%',
            sublabel: 'ACTIVE DAYS',
            size: 112,
            strokeWidth: 5.5,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _WatchMetric(
                  value: '${app.presentDays}/7',
                  label: 'Active this week',
                ),
              ),
              Container(
                width: 1,
                height: 28,
                color: p.divider.withValues(alpha: 0.6),
              ),
              Expanded(
                child: _WatchMetric(
                  value: '${app.totalStudyDays}',
                  label: 'Tracked days',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: days.map((item) {
              final active = item.$3;
              return Semantics(
                label:
                    '${item.$1.month}/${item.$1.day}: ${active ? 'study activity' : 'no activity'}',
                child: Column(
                  children: [
                    Container(
                      width: 34,
                      height: 36,
                      decoration: BoxDecoration(
                        color: active ? p.accentSoft : p.recessed,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      alignment: Alignment.center,
                      child: active
                          ? Icon(Icons.check_rounded, size: 17, color: p.accent)
                          : Text(
                              '${item.$1.day}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: p.textMuted,
                              ),
                            ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      item.$2,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: p.textMuted,
                      ),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _LegendDot(color: p.recessed, label: 'No activity'),
              const SizedBox(width: 16),
              _LegendDot(color: p.accent, label: 'Study activity'),
            ],
          ),
        ],
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label});
  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 5),
        Text(label, style: TextStyle(fontSize: 10.5, color: p.textMuted)),
      ],
    );
  }
}

class _PrefRow extends StatelessWidget {
  const _PrefRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.trailing,
    this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final Widget trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          children: [
            SoftRecessed(
              width: 38,
              height: 38,
              isCircle: true,
              depth: 0.55,
              child: Icon(icon, size: 18, color: p.accent),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: p.textPrimary,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: TextStyle(fontSize: 11.5, color: p.textMuted),
                  ),
                ],
              ),
            ),
            trailing,
          ],
        ),
      ),
    );
  }
}


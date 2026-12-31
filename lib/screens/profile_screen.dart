import '../widgets/layout_cards.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import 'pass_screen.dart';
import 'pw_sheets.dart';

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
              Text(app.userEmail.endsWith('@phone.paperone.local') ? app.session?.phone ?? 'Phone account' : app.userEmail, style: Theme.of(context).textTheme.bodySmall),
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

        // PW-style Lectures Attended card (from user screenshot #2)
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

        // PW-style Weekly DPP Performance Bar Chart (dynamic today bar)
        const _WeeklyDppChartCard(),
        const SizedBox(height: 18),

        // PW-style Attendance Ring & Weekly Calendar Strip (from user screenshot #3)
        const _AttendanceCard(),
        const SizedBox(height: 22),

        // PW-style Study Tools & More Options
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
                title: 'Khazana Vault',
                subtitle: 'Star faculty recorded lectures',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showKhazanaSheet(context),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              ListenableBuilder(listenable:app.pdfs,builder:(context,_)=>_PrefRow(
                icon: Icons.download_for_offline_outlined,
                title: 'Offline Downloads',
                subtitle:
                    '${app.bookmarkedNoteIds.length+app.pdfs.saved.length} saved PDFs ready offline',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showDownloadsSheet(context),
              )),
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
        const SizedBox(height: 22),

        const SoftSectionHeader(title: 'Preferences'),
        const SizedBox(height: 12),

        SoftSurface(
          borderRadius: 26,
          elevation: 0.78,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        SoftRecessed(
                          width: 38,
                          height: 38,
                          isCircle: true,
                          depth: 0.55,
                          child: Icon(
                            Icons.contrast_rounded,
                            size: 18,
                            color: p.accent,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Appearance',
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: p.textPrimary,
                                ),
                              ),
                              Text(
                                app.themeMode == ThemeMode.system
                                    ? 'Adapting to device theme'
                                    : (app.isDark
                                          ? 'Deep charcoal Soft UI'
                                          : 'Warm stone Soft UI'),
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: p.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    SoftSegmentedControl(
                      labels: const ['Auto', 'Light', 'Dark'],
                      selectedIndex: app.themeMode == ThemeMode.system
                          ? 0
                          : (app.themeMode == ThemeMode.light ? 1 : 2),
                      fontSize: 12,
                      height: 38,
                      onChanged: (i) => app.setThemeMode(
                        i == 0
                            ? ThemeMode.system
                            : (i == 1 ? ThemeMode.light : ThemeMode.dark),
                      ),
                    ),
                  ],
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.translate_rounded,
                title: 'Language',
                subtitle: app.isHindi ? 'हिन्दी सक्रिय' : 'English active',
                trailing: SoftChip(
                  label: app.isHindi ? 'हिं → EN' : 'EN → हिं',
                  accent: true,
                  onTap: () {
                    app.triggerHaptic('select');
                    app.toggleLanguage();
                  },
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.vibration_rounded,
                title: 'Haptic Feedback',
                subtitle: app.hapticsEnabled
                    ? 'Tactile tap vibration ON'
                    : 'Vibration OFF',
                trailing: Switch(
                  value: app.hapticsEnabled,
                  activeThumbColor: p.accent,
                  onChanged: (v) => app.toggleHaptics(v),
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.auto_awesome_rounded,
                title: 'OneAI shortcut',
                subtitle: app.showFloatingAi
                    ? 'Fixed at the bottom right'
                    : 'Hidden from screen',
                trailing: Switch(
                  value: app.showFloatingAi,
                  activeThumbColor: p.accent,
                  onChanged: (v) => app.toggleFloatingAi(v),
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              _PrefRow(
                icon: Icons.notifications_active_outlined,
                title: 'Revision reminders',
                subtitle:
                    app.reminderIssue ??
                    (app.remindersEnabled
                        ? '7 PM when questions are due'
                        : 'Reminders paused'),
                trailing: Switch(
                  value: app.remindersEnabled,
                  activeThumbColor: p.accent,
                  onChanged: (v) => app.toggleReminders(v),
                ),
              ),
              Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              ListenableBuilder(listenable:app.pdfs,builder:(context,_)=>_PrefRow(
                icon: Icons.bookmark_outline_rounded,
                title: 'Saved PDF Notes',
                subtitle:
                    '${app.bookmarkedNoteIds.length+app.pdfs.saved.length} offline sheets ready',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: () => showDownloadsSheet(context),
              )),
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
                icon: Icons.flag_outlined,
                title: 'Replay Cohort Setup',
                subtitle: 'Preview first-time install picker',
                trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                onTap: app.resetCohortOnboarding,
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),

        SoftTap(
          onTap: () => _rankAccount(context, app),
          borderRadius: 18,
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Icon(Icons.leaderboard_outlined, color: p.textPrimary),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ranking account',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const Text('Back up or link another phone'),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded),
            ],
          ),
        ),
        const SizedBox(height: 18),
        const SoftSectionHeader(title: 'Switch Exam Goal'),
        const SizedBox(height: 6),
        Text(
          'Changes Home, Batches & Tests across the whole app.',
          style: TextStyle(fontSize: 11.5, color: p.textMuted),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: app.availableExams.map((exam) {
            final active = exam.id == app.selectedExamId;
            return SoftChip(
              label: exam.name,
              icon: active ? Icons.check_rounded : null,
              isActive: active,
              accent: active,
              onTap: () {
                if (active) return;
                app.selectExam(exam.id);
                ScaffoldMessenger.of(context)
                  ..hideCurrentSnackBar()
                  ..showSnackBar(
                    SnackBar(
                      content: Text('Cohort updated to ${exam.name}'),
                      duration: const Duration(seconds: 2),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
              },
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            );
          }).toList(),
        ),
        const SizedBox(height: 24),

        if (app.session?.authProvider == 'password')
          TextButton.icon(
            icon: Icon(Icons.key_rounded, color: p.textPrimary),
            label: Text('Create backup code', style: TextStyle(color:p.textPrimary)),
            onPressed: () => _createBackupCode(context, app),
          ),
        if (app.session != null) ...[
          TextButton.icon(
            icon: Icon(Icons.devices_rounded, color:p.textPrimary),
            label: Text('Sign out other devices',style:TextStyle(color:p.textPrimary)),
            onPressed: () async {
              final confirmed = await showDialog<bool>(context: context, builder: (dialog) =>
                AlertDialog(title: const Text('Sign out other devices?'),
                  content: const Text('Keep this device signed in. Other phones and browsers will need to sign in again.'),
                  actions: [
                    TextButton(onPressed:()=>Navigator.pop(dialog,false),child: const Text('Cancel')),
                    TextButton(onPressed:()=>Navigator.pop(dialog,true),child: const Text('Sign out others')),
                  ],
                ));
              if (confirmed != true || !context.mounted) return;
              final result = await app.session!.request('logout-others',{});
              if (!context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                content:Text(result.status==200 ? 'Other devices signed out.' : 'Could not sign out other devices. Try again.')));
            },
          ),
          const SizedBox(height: 10),
        ],
        SoftTap(
          borderRadius: 99,
          elevation: 0.65,
          padding: const EdgeInsets.symmetric(vertical: 15),
          onTap: app.signOut,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.logout_rounded, size: 18, color: p.accent),
              const SizedBox(width: 8),
              Text(
                'Sign out to Login Screen',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: p.accent,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        SoftSurface(
          borderRadius: 24,
          elevation: 0.55,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Column(
            children: [
              for (final item in const [
                (
                  'Terms of Service',
                  'App usage rules and student guidelines',
                  'By using PaperOne, you agree to use study material, mock tests, and OneAI responsibly for personal learning.',
                  Icons.description_outlined,
                ),
                (
                  'Privacy Policy',
                  'How we keep your account and progress safe',
                  'PaperOne keeps your study progress encrypted in transit and never sells student data or displays ads.',
                  Icons.privacy_tip_outlined,
                ),
                (
                  'Delete Account',
                  'Permanently remove your account and data',
                  'To permanently delete your PaperOne account and synced progress, open Account Settings on the PaperOne web portal or contact support.',
                  Icons.delete_outline_rounded,
                ),
              ]) ...[
                _PrefRow(
                  icon: item.$4,
                  title: item.$1,
                  subtitle: item.$2,
                  trailing: Icon(Icons.chevron_right_rounded, size: 18, color: p.textMuted),
                  onTap: () => showDialog<void>(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: Text(item.$1),
                      content: Text(item.$3),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(ctx),
                          child: const Text('Close'),
                        ),
                      ],
                    ),
                  ),
                ),
                if (item.$1 != 'Delete Account')
                  Divider(color: p.divider.withValues(alpha: 0.5), height: 1),
              ],
            ],
          ),
        ),
        ...layoutCards(context,app,'profile','end'),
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

Future<void> _rankAccount(BuildContext context, AppState app) async {
  final account = app.rankingAccount;
  String id;
  try {
    id = await account.label;
  } catch (_) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Unlock your phone to use ranking accounts.'),
        ),
      );
    }
    return;
  }
  if (!context.mounted) return;
  String? code, error;
  var input = '';
  await showDialog<void>(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (_, refresh) => AlertDialog(
        scrollable: true,
        title: Text('Ranking ID · $id'),
        content: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Your best scores follow this ranking ID. Keep the recovery code private. Anyone with it can use your ID.',
            ),
            if (code == null)
              TextButton(
                onPressed: () async {
                  final value = await account.code;
                  if (ctx.mounted) refresh(() => code = value);
                },
                child: const Text('Show recovery code'),
              )
            else
              SelectableText(code!),
            const Divider(height: 24),
            const Text(
              'Link another phone by entering its code here. Back up this ID first. Linking replaces the active ranking ID and keeps local study history.',
            ),
            TextField(
              autocorrect: false,
              enableSuggestions: false,
              obscureText: true,
              onChanged: (v) => input = v,
              decoration: InputDecoration(
                labelText: 'Recovery code',
                errorText: error,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
          ),
          FilledButton(
            onPressed: () async {
              final ok = await account.restore(input);
              if (!ctx.mounted) return;
              if (!ok) {
                refresh(() => error = 'Check the entire recovery code');
                return;
              }
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Ranking account linked')),
              );
            },
            child: const Text('Link account'),
          ),
        ],
      ),
    ),
  );
}


Future<void> _createBackupCode(BuildContext context, AppState app) async {
  final session = app.session;
  if (session == null) return;
  final password = TextEditingController();
  String? code, error;
  bool busy = false;
  await showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (dialog) => StatefulBuilder(
      builder: (ctx, refresh) => AlertDialog(
        title: Text(code == null ? 'Create a backup code' : 'Save your backup code'),
        scrollable: true,
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(code == null
                ? 'Use it once to reset your password without email or SMS. This replaces any previous code.'
                : 'Store it privately. It is shown only once and expires in one year.'),
            const SizedBox(height: 14),
            if (code == null)
              TextField(
                controller: password, obscureText: true, enabled: !busy,
                decoration: const InputDecoration(labelText: 'Current password'),
              )
            else
              SelectableText(code!, style: const TextStyle(fontFamily: 'monospace', fontSize: 17)),
            if (error != null) Text(error!),
          ],
        ),
        actions: [
          TextButton(
            onPressed: busy ? null : () => Navigator.pop(dialog),
            child: Text(code == null ? 'Cancel' : 'I’ve saved it'),
          ),
          if (code == null)
            TextButton(
              onPressed: busy ? null : () async {
                refresh(() { busy = true; error = null; });
                final result = await session.request('backup-code',{'password':password.text});
                if (!ctx.mounted) return;
                password.clear();
                refresh(() {
                  busy = false;
                  if (result.status == 200 && result.data?['code'] is String) {
                    code = result.data!['code'] as String;
                  } else {
                    error = result.error ?? 'Please try again.';
                  }
                });
              },
              child: Text(busy ? 'Please wait…' : 'Create code'),
            ),
        ],
      ),
    ),
  );
  password.dispose();
}

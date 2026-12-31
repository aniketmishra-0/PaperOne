import 'paperone_mark.dart';
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../screens/pass_screen.dart';
import '../screens/pw_sheets.dart';
import '../screens/tests_screen.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'floating_ai_orb.dart';
import 'neumorphic.dart';

/// Polished Apple Liquid Glass + 3D Soft Neumorphic right-side control drawer.
/// Sign Out & app version live at the bottom inside the scrollable ListView.
class PaperOneDrawer extends StatelessWidget {
  const PaperOneDrawer({super.key});

  void _editServerUrlDialog(BuildContext context, AppState app) {
    final p = SoftPalette.of(context);
    final ctrl = TextEditingController(text: app.serverUrl);
    final lastSync = app.lastCatalogSync?.toLocal();
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 380),
          child: SoftGlass(
            borderRadius: 28,
            blurSigma: 20,
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Server URL', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 4),
                Text(
                  lastSync == null
                      ? 'Connects OneAI, test series and live doubts'
                      : 'Tests last synced on ${MaterialLocalizations.of(ctx).formatShortDate(lastSync)} at ${TimeOfDay.fromDateTime(lastSync).format(ctx)}',
                  style: TextStyle(fontSize: 12, color: p.textMuted),
                ),
                const SizedBox(height: 14),
                SoftPillInput(
                  label: 'API Endpoint',
                  icon: Icons.dns_outlined,
                  controller: ctrl,
                  keyboardType: TextInputType.url,
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: SoftTap(
                        borderRadius: 99,
                        elevation: 0.45,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        onTap: () {
                          ctrl.dispose();
                          Navigator.pop(ctx);
                        },
                        child: Center(
                          child: Text(
                            'Cancel',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: p.textSecondary,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          final url = ctrl.text.trim();
                          ctrl.dispose();
                          Navigator.pop(ctx);
                          if (url.isNotEmpty) app.setServerUrl(url);
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: p.accent,
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Center(
                            child: Text(
                              'Save & Sync',
                              style: TextStyle(
                                color: p.onAccent,
                                fontSize: 13,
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
      ),
    );
  }

  void _confirmSignOut(BuildContext context, AppState app) {
    final p = SoftPalette.of(context);
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 340),
          child: SoftGlass(
            borderRadius: 28,
            blurSigma: 20,
            padding: const EdgeInsets.all(22),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Sign out?', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 6),
                Text(
                  'Your progress, DPPs, and OneAI chats stay saved on this device.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12.5, color: p.textSecondary),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: SoftTap(
                        borderRadius: 99,
                        elevation: 0.45,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        onTap: () => Navigator.pop(ctx),
                        child: Center(
                          child: Text(
                            'Stay',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: p.textPrimary,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          Navigator.pop(ctx);
                          app.signOut();
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: p.accent,
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Center(
                            child: Text(
                              'Sign Out',
                              style: TextStyle(
                                color: p.onAccent,
                                fontSize: 13,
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
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);
    final drawerWidth = (MediaQuery.of(context).size.width * 0.84).clamp(292.0, 350.0);

    final xp = app.totalXp;
    final nextGoal = xp < 350 ? 350 : (xp < 700 ? 700 : (xp < 1200 ? 1200 : xp + 300));
    final xpProgress = (xp / nextGoal).clamp(0.05, 1.0);

    void closeAndRun(void Function(BuildContext ctx) action) {
      final navContext = Navigator.of(context).context;
      Navigator.of(context).pop();
      Future<void>.delayed(const Duration(milliseconds: 140), () {
        if (navContext.mounted) action(navContext);
      });
    }

    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Drawer(
      width: drawerWidth,
      backgroundColor: Colors.transparent,
      elevation: 0,
      child: SoftGlass(
        borderRadius: 0,
        crystal: true,
        blurSigma: 20,
        elevation: 0.9,
        tintColor: p.isDark ? const Color(0x9E191B22) : const Color(0xB8F1EFEA),
        border: Border(
          left: BorderSide(
            color: p.isDark ? const Color(0x38FFFFFF) : const Color(0xCCFFFFFF),
            width: 1.0,
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              // Fixed Drawer Header
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 16, 12),
                child: Row(
                  children: [
                    const PaperOneMark(size: 32),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            s.menuTitle,
                            style: TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: p.textPrimary,
                            ),
                          ),
                          Text(
                            s.menuSubtitle,
                            style: TextStyle(fontSize: 11, color: p.textMuted),
                          ),
                        ],
                      ),
                    ),
                    SoftTap(
                      width: 36,
                      height: 36,
                      isCircle: true,
                      elevation: 0.45,
                      onTap: () => Navigator.of(context).pop(),
                      child: Icon(Icons.close_rounded, size: 17, color: p.textPrimary),
                    ),
                  ],
                ),
              ),

              // Entire body + Sign Out scrolls smoothly edge-to-edge behind home indicator
              Expanded(
                child: RepaintBoundary(
                  child: ListView(
                    padding: EdgeInsets.fromLTRB(16, 4, 16, bottomInset + 32),
                    children: [
                    // Rich Profile Hero Card with XP Progress Bar
                    SoftSurface(
                      borderRadius: 24,
                      elevation: 0.72,
                      padding: const EdgeInsets.all(15),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              SoftRecessed(
                                width: 50,
                                height: 50,
                                isCircle: true,
                                depth: 0.65,
                                child: Center(
                                  child: Text(
                                    app.userInitials,
                                    style: TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w800,
                                      color: p.accent,
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Flexible(
                                          child: Text(
                                            app.userName,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: Theme.of(context).textTheme.titleMedium,
                                          ),
                                        ),
                                        if (app.hasPassPro) ...[
                                          const SizedBox(width: 6),
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 6,
                                              vertical: 2,
                                            ),
                                            decoration: BoxDecoration(
                                              color: p.warning.withValues(alpha: 0.2),
                                              borderRadius: BorderRadius.circular(99),
                                            ),
                                            child: Text(
                                              app.hasPassMax ? 'MAX' : 'PRO',
                                              style: TextStyle(
                                                fontSize: 9,
                                                fontWeight: FontWeight.w900,
                                                color: p.warning,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    Text(
                                      app.userEmail,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(fontSize: 11, color: p.textMuted),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${app.streakDays}d streak · ${app.studentLevelTitle}',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        color: p.accent,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Text(
                                '$xp XP',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: p.textPrimary,
                                ),
                              ),
                              const Spacer(),
                              Text(
                                'Next rank: $nextGoal XP',
                                style: TextStyle(fontSize: 10.5, color: p.textMuted),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          SoftProgressBar(value: xpProgress, height: 6),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    // Appearance section
                    _DrawerLabel(text: s.appearance),
                    const SizedBox(height: 8),
                    SoftSegmentedControl(
                      labels: const ['Auto', 'Light', 'Dark'],
                      selectedIndex: app.themeMode == ThemeMode.system
                          ? 0
                          : (app.themeMode == ThemeMode.light ? 1 : 2),
                      fontSize: 12,
                      height: 40,
                      onChanged: (i) => app.setThemeMode(
                        i == 0
                            ? ThemeMode.system
                            : (i == 1 ? ThemeMode.light : ThemeMode.dark),
                      ),
                    ),
                    const SizedBox(height: 18),

                    // Cohort Switcher section
                    Row(
                      children: [
                        _DrawerLabel(text: s.targetCohort),
                        const Spacer(),
                        GestureDetector(
                          onTap: () => closeAndRun((_) => app.resetCohortOnboarding()),
                          child: Text(
                            'Full view',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: p.accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    GridView.count(
                      crossAxisCount: 2,
                      mainAxisSpacing: 9,
                      crossAxisSpacing: 9,
                      childAspectRatio: 2.05,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      children: app.availableExams.map((exam) {
                        final active = exam.id == app.selectedExamId;
                        final subPreview = exam.subExams.isNotEmpty
                            ? exam.subExams.take(3).join(' · ')
                            : '${exam.daysLeft}d left';
                        return SoftTap(
                          selected: active,
                          borderRadius: 18,
                          elevation: active ? 0.2 : 0.55,
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          onTap: () {
                            if (exam.id == app.selectedExamId) return;
                            app.selectExam(exam.id);
                            final messenger = ScaffoldMessenger.of(context);
                            messenger.hideCurrentSnackBar();
                            messenger.showSnackBar(
                              SnackBar(
                                content: Text('Switched cohort to ${exam.name}'),
                                duration: const Duration(seconds: 2),
                                behavior: SnackBarBehavior.floating,
                              ),
                            );
                          },
                          child: Row(
                            children: [
                              Container(
                                width: 30,
                                height: 30,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: active ? p.accent : p.recessed,
                                ),
                                child: Center(
                                  child: active
                                      ? Icon(Icons.check_rounded, size: 15, color: p.onAccent)
                                      : Text(
                                          exam.shortName.substring(0, 1),
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w800,
                                            color: p.textSecondary,
                                          ),
                                        ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      exam.shortName,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w800,
                                        color: active ? p.accent : p.textPrimary,
                                      ),
                                    ),
                                    Text(
                                      subPreview,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 9.2,
                                        fontWeight: FontWeight.w600,
                                        color: active ? p.accent.withValues(alpha: 0.78) : p.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Home, Batches & Tests automatically adapt to your selected cohort.',
                      style: TextStyle(fontSize: 10.5, color: p.textMuted),
                    ),
                    const SizedBox(height: 18),

                    // PW Study Tools section
                    _DrawerLabel(text: s.studyHub),
                    const SizedBox(height: 8),
                    SoftSurface(
                      borderRadius: 22,
                      elevation: 0.65,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      child: Column(
                        children: [
                          _DrawerActionRow(
                            icon: Icons.workspace_premium_outlined,
                            label: 'PaperOne Pass',
                            subtitle: 'Free · Pass Pro · Pro Max',
                            trailingText: app.passTierLabel,
                            accentTrailing: app.hasPassPro,
                            onTap: () => closeAndRun(showPaperOnePassSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.auto_awesome_rounded,
                            label: 'OneAI (Live)',
                            subtitle: 'Step-by-step math & doubts',
                            onTap: () => closeAndRun(showAiTutorSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.psychology_outlined,
                            label: 'OneAI Mock Generator',
                            subtitle: 'Instant test from any topic',
                            onTap: () => closeAndRun(showAiMockGeneratorDialog),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.video_library_outlined,
                            label: 'Khazana Vault',
                            subtitle: 'Star faculty library',
                            onTap: () => closeAndRun(showKhazanaSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.menu_book_outlined,
                            label: 'Study Material',
                            subtitle: 'Notes & formula PDFs',
                            onTap: () => closeAndRun(showStudyLibrarySheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.download_for_offline_outlined,
                            label: 'Offline Downloads',
                            trailingText: '${app.bookmarkedNoteIds.length}',
                            onTap: () => closeAndRun(showDownloadsSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.timer_outlined,
                            label: 'Focus Pomodoro',
                            subtitle: 'Countdown ring timer',
                            onTap: () => closeAndRun(showFocusTimerSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.track_changes_rounded,
                            label: 'Daily Goal',
                            trailingText: '${app.dailyGoalMinutes}m',
                            onTap: () => closeAndRun(showDailyGoalSheet),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.notifications_none_rounded,
                            label: 'Notifications',
                            trailingText: app.unreadNotificationCount > 0
                                ? '${app.unreadNotificationCount}'
                                : null,
                            accentTrailing: true,
                            onTap: () => closeAndRun(showNotificationsSheet),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    // Quick Preferences section
                    _DrawerLabel(text: s.preferences),
                    const SizedBox(height: 8),
                    SoftSurface(
                      borderRadius: 22,
                      elevation: 0.65,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      child: Column(
                        children: [
                          _DrawerActionRow(
                            icon: Icons.cloud_sync_rounded,
                            label: 'Server Sync',
                            subtitle: app.serverUrl,
                            trailingText: app.serverOnline ? 'Live' : 'Set',
                            accentTrailing: app.serverOnline,
                            onTap: () => closeAndRun((ctx) => _editServerUrlDialog(ctx, app)),
                          ),
                          _hairline(p),
                          _DrawerActionRow(
                            icon: Icons.translate_rounded,
                            label: s.language,
                            trailingText: app.isHindi ? 'हिन्दी' : 'English',
                            onTap: app.toggleLanguage,
                          ),
                          _hairline(p),
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
                            child: Row(
                              children: [
                                _drawerIcon(p, Icons.vibration_rounded),
                                const SizedBox(width: 11),
                                Expanded(
                                  child: Text(
                                    s.haptics,
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                ),
                                SizedBox(
                                  height: 30,
                                  child: Transform.scale(
                                    scale: 0.84,
                                    child: Switch(
                                      value: app.hapticsEnabled,
                                      activeThumbColor: p.accent,
                                      onChanged: (v) => app.toggleHaptics(v),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          _hairline(p),
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
                            child: Row(
                              children: [
                                _drawerIcon(p, Icons.notifications_active_outlined),
                                const SizedBox(width: 11),
                                Expanded(
                                  child: Text(
                                    s.reminders,
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                ),
                                SizedBox(
                                  height: 30,
                                  child: Transform.scale(
                                    scale: 0.84,
                                    child: Switch(
                                      value: app.remindersEnabled,
                                      activeThumbColor: p.accent,
                                      onChanged: (v) => app.toggleReminders(v),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          _hairline(p),
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
                            child: Row(
                              children: [
                                _drawerIcon(p, Icons.auto_awesome_rounded),
                                const SizedBox(width: 11),
                                Expanded(
                                  child: Text(
                                    'OneAI shortcut',
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                ),
                                SizedBox(
                                  height: 30,
                                  child: Transform.scale(
                                    scale: 0.84,
                                    child: Switch(
                                      value: app.showFloatingAi,
                                      activeThumbColor: p.accent,
                                      onChanged: (v) => app.toggleFloatingAi(v),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),

                    // Sign Out lives INSIDE the scroll view (revealed on scroll!)
                    SoftTap(
                      borderRadius: 99,
                      elevation: 0.55,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      onTap: () => closeAndRun((ctx) => _confirmSignOut(ctx, app)),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.logout_rounded, size: 17, color: p.accent),
                          const SizedBox(width: 7),
                          Text(
                            s.signOut,
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: p.accent,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Center(
                      child: Text(
                        'PaperOne v1.0.0 · ${app.remoteTestsCount} synced tests',
                        style: TextStyle(fontSize: 10.5, color: p.textMuted),
                      ),
                    ),
                  ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _hairline(SoftPalette p) =>
      Divider(color: p.divider.withValues(alpha: 0.45), height: 1);
}

Widget _drawerIcon(SoftPalette p, IconData icon) => SoftRecessed(
      width: 32,
      height: 32,
      isCircle: true,
      depth: 0.5,
      child: Icon(icon, size: 15.5, color: p.accent),
    );

class _DrawerLabel extends StatelessWidget {
  const _DrawerLabel({required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Text(
      text,
      style: TextStyle(
        fontSize: 10.5,
        fontWeight: FontWeight.w800,
        letterSpacing: 0.8,
        color: p.textMuted,
      ),
    );
  }
}

class _DrawerActionRow extends StatelessWidget {
  const _DrawerActionRow({
    required this.icon,
    required this.label,
    required this.onTap,
    this.subtitle,
    this.trailingText,
    this.accentTrailing = false,
  });

  final IconData icon;
  final String label;
  final String? subtitle;
  final String? trailingText;
  final bool accentTrailing;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 2),
        child: Row(
          children: [
            _drawerIcon(p, icon),
            const SizedBox(width: 11),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: p.textPrimary,
                    ),
                  ),
                  if (subtitle != null)
                    Text(
                      subtitle!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 10.5, color: p.textMuted),
                    ),
                ],
              ),
            ),
            if (trailingText != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                margin: const EdgeInsets.only(right: 4),
                decoration: BoxDecoration(
                  color: accentTrailing ? p.accent : p.recessed,
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text(
                  trailingText!,
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: accentTrailing ? p.onAccent : p.textSecondary,
                  ),
                ),
              ),
            Icon(Icons.chevron_right_rounded, size: 17, color: p.textMuted),
          ],
        ),
      ),
    );
  }
}

import 'package:material_ui/material_ui.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/personal_hero.dart';

/// Dedicated App Settings screen opened from the gear icon inside PaperOneDrawer.
/// Keeps Profile focused strictly on the student's progress, stats & personal cards.
class AppSettingsScreen extends StatelessWidget {
  const AppSettingsScreen({super.key});

  void _confirmSignOut(BuildContext context, AppState app) {
    final p = SoftPalette.of(context);
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
      builder: (ctx) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text(
          'Your progress, DPPs, and saved notes stay safe on this device.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Stay'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.of(context).popUntil((route) => route.isFirst);
              app.signOut();
            },
            child: const Text('Sign Out'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;

    return ListenableBuilder(
      listenable: app,
      builder: (context, _) => Scaffold(
        backgroundColor: p.background,
        appBar: AppBar(
          backgroundColor: p.background,
          foregroundColor: p.textPrimary,
          title: Text(
            hi ? 'सेटिंग्स' : 'Settings',
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
        body: SafeArea(
          top: false,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 36),
                children: [
                  SoftSectionHeader(title: hi ? 'डैशबोर्ड' : 'Dashboard'),
                  const SizedBox(height: 10),
                  SoftSurface(
                    borderRadius: 24,
                    elevation: 0.72,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    child: Column(
                      children: [
                        _SettingRow(
                          icon: Icons.dashboard_customize_outlined,
                          title: hi ? 'अपना होम पर्सनलाइज़ करें' : 'Personalize your Home',
                          subtitle: hi
                              ? 'कार्ड्स हाइड या रीऑर्डर करें'
                              : 'Hide or reorder swipeable dashboard cards',
                          trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                          onTap: () => showHomeDeckEditorSheet(context),
                        ),
                        _divider(p),
                        _SettingRow(
                          icon: Icons.flag_outlined,
                          title: hi ? 'परीक्षा काउंटडाउन' : 'Exam countdown',
                          subtitle: '${app.selectedExam.shortName} · ${app.examDaysLeft} ${hi ? "दिन बाकी" : "left for exam"}',
                          trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                          onTap: () => showExamCountdownSheet(context),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),

                  SoftSectionHeader(title: hi ? 'ऐप पसंद' : 'Preferences'),
                  const SizedBox(height: 10),
                  SoftSurface(
                    borderRadius: 24,
                    elevation: 0.72,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    child: Column(
                      children: [
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  _settingIcon(p, Icons.contrast_rounded),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          hi ? 'थीम' : 'Appearance',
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
                                          style: TextStyle(fontSize: 11.5, color: p.textMuted),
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
                        _divider(p),
                        _SettingRow(
                          icon: Icons.translate_rounded,
                          title: hi ? 'भाषा' : 'Language',
                          subtitle: app.isHindi ? 'हिन्दी सक्रिय' : 'English active',
                          trailing: SoftChip(
                            label: app.isHindi ? 'हिं → EN' : 'EN → हिं',
                            accent: true,
                            onTap: () {
                              app.triggerHaptic('select');
                              app.toggleLanguage();
                            },
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          ),
                        ),
                        _divider(p),
                        _SettingRow(
                          icon: Icons.vibration_rounded,
                          title: hi ? 'हैप्टिक फीडबैक' : 'Haptic Feedback',
                          subtitle: app.hapticsEnabled
                              ? 'Tactile tap vibration ON'
                              : 'Vibration OFF',
                          trailing: Switch(
                            value: app.hapticsEnabled,
                            activeThumbColor: p.accent,
                            onChanged: (v) => app.toggleHaptics(v),
                          ),
                        ),
                        _divider(p),
                        _SettingRow(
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
                        _divider(p),
                        _SettingRow(
                          icon: Icons.notifications_active_outlined,
                          title: hi ? 'रिविज़न रिमाइंडर' : 'Revision reminders',
                          subtitle: app.reminderIssue ??
                              (app.remindersEnabled
                                  ? '7 PM when questions are due'
                                  : 'Reminders paused'),
                          trailing: Switch(
                            value: app.remindersEnabled,
                            activeThumbColor: p.accent,
                            onChanged: (v) => app.toggleReminders(v),
                          ),
                        ),
                        _divider(p),
                        _SettingRow(
                          icon: Icons.cloud_done_outlined,
                          title: hi ? 'क्लाउड सिंक' : 'Cloud Sync',
                          subtitle: app.serverOnline
                              ? (hi ? 'लाइव अपडेट चालू' : 'Live updates active')
                              : (hi ? 'ऑफ़लाइन — सेव डेटा उपलब्ध' : 'Offline — saved data ready'),
                          trailing: SoftChip(
                            label: app.serverOnline ? 'Live' : 'Offline',
                            accent: app.serverOnline,
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          ),
                          onTap: () async {
                            final ok = await app.syncFromServer();
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    ok
                                        ? (hi ? 'सब अपडेटेड है' : 'Everything is up to date')
                                        : (hi ? 'इंटरनेट जाँचें' : 'Offline — showing saved data'),
                                  ),
                                  behavior: SnackBarBehavior.floating,
                                ),
                              );
                            }
                          },
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),

                  SoftSectionHeader(title: hi ? 'परीक्षा लक्ष्य बदलें' : 'Switch Exam Goal'),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 9,
                    runSpacing: 9,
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
                        padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 22),

                  SoftSectionHeader(title: hi ? 'अकाउंट और सुरक्षा' : 'Account & Security'),
                  const SizedBox(height: 10),
                  SoftSurface(
                    borderRadius: 24,
                    elevation: 0.72,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    child: Column(
                      children: [
                        _SettingRow(
                          icon: Icons.leaderboard_outlined,
                          title: 'Ranking account',
                          subtitle: 'Back up or link another phone',
                          trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                          onTap: () => _rankAccount(context, app),
                        ),
                        _divider(p),
                        _SettingRow(
                          icon: Icons.restart_alt_rounded,
                          title: 'Replay Cohort Setup',
                          subtitle: 'Preview first-time install picker',
                          trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                          onTap: () {
                            Navigator.of(context).popUntil((r) => r.isFirst);
                            app.resetCohortOnboarding();
                          },
                        ),
                        if (app.session?.authProvider == 'password') ...[
                          _divider(p),
                          _SettingRow(
                            icon: Icons.key_rounded,
                            title: 'Create backup code',
                            subtitle: 'One-time password reset recovery code',
                            trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                            onTap: () => _createBackupCode(context, app),
                          ),
                        ],
                        if (app.session != null) ...[
                          _divider(p),
                          _SettingRow(
                            icon: Icons.devices_rounded,
                            title: 'Sign out other devices',
                            subtitle: 'Keep only this phone signed in',
                            trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
                            onTap: () async {
                              final confirmed = await showDialog<bool>(
                                context: context,
                                builder: (dialog) => AlertDialog(
                                  title: const Text('Sign out other devices?'),
                                  content: const Text(
                                    'Keep this device signed in. Other phones and browsers will need to sign in again.',
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () => Navigator.pop(dialog, false),
                                      child: const Text('Cancel'),
                                    ),
                                    TextButton(
                                      onPressed: () => Navigator.pop(dialog, true),
                                      child: const Text('Sign out others'),
                                    ),
                                  ],
                                ),
                              );
                              if (confirmed != true || !context.mounted) return;
                              final result = await app.session!.request('logout-others', {});
                              if (!context.mounted) return;
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    result.status == 200
                                        ? 'Other devices signed out.'
                                        : 'Could not sign out other devices. Try again.',
                                  ),
                                ),
                              );
                            },
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),

                  SoftSectionHeader(title: hi ? 'कानूनी जानकारी' : 'Legal & Privacy'),
                  const SizedBox(height: 10),
                  SoftSurface(
                    borderRadius: 24,
                    elevation: 0.65,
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
                          _SettingRow(
                            icon: item.$4,
                            title: item.$1,
                            subtitle: item.$2,
                            trailing: Icon(Icons.chevron_right_rounded, color: p.textMuted),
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
                          if (item.$1 != 'Delete Account') _divider(p),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  SoftTap(
                    borderRadius: 99,
                    elevation: 0.6,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    onTap: () => _confirmSignOut(context, app),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.logout_rounded, size: 18, color: p.accent),
                        const SizedBox(width: 8),
                        Text(
                          hi ? 'साइन आउट करें' : 'Sign Out',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                            color: p.accent,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Center(
                    child: Text(
                      'PaperOne v1.0.0 · ${app.remoteTestsCount} synced tests',
                      style: TextStyle(fontSize: 11, color: p.textMuted),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _divider(SoftPalette p) =>
      Divider(color: p.divider.withValues(alpha: 0.45), height: 1);
}

Widget _settingIcon(SoftPalette p, IconData icon) => SoftRecessed(
  width: 38,
  height: 38,
  isCircle: true,
  depth: 0.55,
  child: Icon(icon, size: 18, color: p.accent),
);

class _SettingRow extends StatelessWidget {
  const _SettingRow({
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
            _settingIcon(p, icon),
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
            Text(
              code == null
                  ? 'Use it once to reset your password without email or SMS. This replaces any previous code.'
                  : 'Store it privately. It is shown only once and expires in one year.',
            ),
            const SizedBox(height: 14),
            if (code == null)
              TextField(
                controller: password,
                obscureText: true,
                enabled: !busy,
                decoration: const InputDecoration(labelText: 'Current password'),
              )
            else
              SelectableText(
                code!,
                style: const TextStyle(fontFamily: 'monospace', fontSize: 17),
              ),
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
              onPressed: busy
                  ? null
                  : () async {
                      refresh(() {
                        busy = true;
                        error = null;
                      });
                      final result = await session.request('backup-code', {
                        'password': password.text,
                      });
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

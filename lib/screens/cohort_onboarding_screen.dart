import '../widgets/paperone_mark.dart';
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';

/// Full-bleed native mobile onboarding screen with pinned bottom CTA.
class CohortOnboardingScreen extends StatefulWidget {
  const CohortOnboardingScreen({super.key});

  @override
  State<CohortOnboardingScreen> createState() => _CohortOnboardingScreenState();
}

class _CohortOnboardingScreenState extends State<CohortOnboardingScreen> {
  String _selectedId = 'jee';

  static IconData _iconFor(String id) => switch (id) {
        'jee' => Icons.functions_rounded,
        'neet' => Icons.biotech_rounded,
        'ssc' => Icons.account_balance_rounded,
        'upsc' => Icons.public_rounded,
        _ => Icons.school_rounded,
      };

  static String _metaFor(String id) => switch (id) {
        'jee' => '14.2L+ learners · 34 days left',
        'neet' => '21.8L+ learners · 128 days left',
        'ssc' => '18.5L+ learners · 72 days left',
        'upsc' => '9.4L+ learners · 151 days left',
        _ => 'Live batches & mock tests',
      };

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);

    return Scaffold(
      backgroundColor: p.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: Column(
              children: [
                // Native top header bar
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
                  child: Row(
                    children: [
                      const PaperOneMark(size: 30),
                      const SizedBox(width: 9),
                      Text(
                        'PaperOne',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                          color: p.textPrimary,
                        ),
                      ),
                      const Spacer(),
                      SoftThemeToggle(
                        isDark: app.isDark,
                        onChanged: (d) => app.toggleTheme(d),
                        width: 52,
                        height: 28,
                      ),
                    ],
                  ),
                ),

                // Step progress bar
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: Container(
                          height: 4,
                          decoration: BoxDecoration(
                            color: p.accent,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Container(
                          height: 4,
                          decoration: BoxDecoration(
                            color: p.divider,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
                    children: [
                      Text(
                        'STEP 1 OF 2',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1.0,
                          color: p.accent,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Choose Your Cohort',
                        style: TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.8,
                          height: 1.12,
                          color: p.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'We will personalize live batches, daily DPPs, and mock tests for your target exam.',
                        style: TextStyle(
                          fontSize: 14,
                          height: 1.42,
                          color: p.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 24),

                      ...MockData.exams.map((exam) {
                        final active = _selectedId == exam.id;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: SoftTap(
                            selected: active,
                            borderRadius: 24,
                            elevation: active ? 0.25 : 0.72,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 15,
                            ),
                            onTap: () {
                              app.triggerHaptic('select');
                              setState(() => _selectedId = exam.id);
                            },
                            child: Row(
                              children: [
                                Container(
                                  width: 46,
                                  height: 46,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: active ? p.accent : p.recessed,
                                    boxShadow: active
                                        ? [
                                            BoxShadow(
                                              color: p.accent.withValues(alpha: 0.35),
                                              blurRadius: 10,
                                              offset: const Offset(0, 3),
                                            ),
                                          ]
                                        : null,
                                  ),
                                  child: Icon(
                                    _iconFor(exam.id),
                                    size: 21,
                                    color: active ? p.onAccent : p.textSecondary,
                                  ),
                                ),
                                const SizedBox(width: 14),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        exam.name,
                                        style: TextStyle(
                                          fontSize: 15.5,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: -0.2,
                                          color: p.textPrimary,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        exam.subtitle,
                                        style: TextStyle(
                                          fontSize: 12.5,
                                          color: p.textSecondary,
                                        ),
                                      ),
                                      const SizedBox(height: 3),
                                      Text(
                                        _metaFor(exam.id),
                                        style: TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                          color: active ? p.accent : p.textMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Icon(
                                  active
                                      ? Icons.check_circle_rounded
                                      : Icons.radio_button_unchecked_rounded,
                                  size: 22,
                                  color: active
                                      ? p.accent
                                      : p.textMuted.withValues(alpha: 0.45),
                                ),
                              ],
                            ),
                          ),
                        );
                      }),
                    ],
                  ),
                ),

                // Pinned bottom thumb-zone CTA
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 14),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      GestureDetector(
                        onTap: () => app.confirmCohort(_selectedId),
                        child: Container(
                          width: double.infinity,
                          height: 54,
                          decoration: BoxDecoration(
                            color: p.accent,
                            borderRadius: BorderRadius.circular(99),
                            boxShadow: [
                              BoxShadow(
                                color: p.accent.withValues(alpha: 0.34),
                                blurRadius: 18,
                                offset: const Offset(0, 7),
                              ),
                            ],
                          ),
                          child: Center(
                            child: Text(
                              'Continue →',
                              style: TextStyle(
                                color: p.onAccent,
                                fontSize: 15.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.2,
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'You can switch exams anytime from Profile settings',
                        style: TextStyle(fontSize: 11.5, color: p.textMuted),
                      ),
                    ],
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

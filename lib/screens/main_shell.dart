import '../models/student_layout.dart';
import '../widgets/paperone_mark.dart';
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/app_drawer.dart';
import '../widgets/floating_ai_orb.dart';
import '../widgets/neumorphic.dart';
import 'batches_screen.dart';
import 'home_screen.dart';
import 'practice_screen.dart';
import 'profile_screen.dart';
import 'tests_screen.dart';

class MainShell extends StatelessWidget {
  const MainShell({super.key});

  List<Widget> _screens(String exam) => [
    const HomeScreen(),
    BatchesScreen(key: ValueKey('batches-$exam')),
    TestsScreen(key: ValueKey('tests-$exam')),
    const PracticeScreen(),
    const ProfileScreen(),
  ];

  static const _navItems = <({IconData icon, String label})>[
    (icon: Icons.home_rounded, label: 'Home'),
    (icon: Icons.menu_book_rounded, label: 'Batches'),
    (icon: Icons.assignment_rounded, label: 'Tests'),
    (icon: Icons.bolt_rounded, label: 'Practice'),
    (icon: Icons.person_rounded, label: 'Profile'),
  ];

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);
    final layout = app.layout;
    final order = layout
        .order('tabs', StudentLayout.pages)
        .map((id) => StudentLayout.pages.indexOf(id))
        .toList();
    final navLabels = [
      s.navHome,
      s.navBatches,
      s.navTests,
      s.navPractice,
      s.navProfile,
    ];

    for (final i in order) {
      navLabels[i] = layout.text(
        'tabs',
        StudentLayout.pages[i],
        navLabels[i],
        key: 'label',
      );
    }
    return Scaffold(
      backgroundColor: p.background,
      extendBody: true,
      drawerScrimColor: Colors.black.withValues(alpha: p.isDark ? 0.52 : 0.28),
      // Keep the drawer gesture outside the OneAI shortcut and navigation tabs.
      drawerEdgeDragWidth: 10,
      endDrawer: const PaperOneDrawer(),
      body: LayoutBuilder(
        builder: (context, constraints) {
          final desktop = constraints.maxWidth >= 980;
          final insets = MediaQuery.paddingOf(context);
          return Row(
            children: [
              if (desktop)
                _DesktopStudyNavigation(
                  items: [for (final i in order) _navItems[i]],
                  labels: [for (final i in order) navLabels[i]],
                  selectedIndex: order.indexOf(app.tabIndex),
                  examName: app.selectedExam.name,
                  onSelect: (i) => app.setTab(order[i]),
                ),
              Expanded(
                child: Stack(
                  children: [
                    SafeArea(
                      top: false,
                      bottom: false,
                      child: Center(
                        child: ConstrainedBox(
                          constraints: BoxConstraints(
                            maxWidth: desktop ? 1180 : 680,
                          ),
                          child: RepaintBoundary(
                            child: IndexedStack(
                              index: app.tabIndex,
                              children: _screens(app.selectedExamId),
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (!desktop && insets.top > 0)
                      Positioned(
                        top: 0,
                        left: 0,
                        right: 0,
                        height: insets.top + 24,
                        child: IgnorePointer(
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                stops: const [0.0, 0.58, 1.0],
                                colors: [
                                  p.background,
                                  p.background.withValues(alpha: 0.88),
                                  p.background.withValues(alpha: 0.0),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (!desktop)
                      Positioned(
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: insets.bottom + 98,
                        child: IgnorePointer(
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                stops: const [0.0, 0.42, 1.0],
                                colors: [
                                  p.background.withValues(alpha: 0.0),
                                  p.background.withValues(alpha: 0.82),
                                  p.background.withValues(alpha: 0.96),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (!desktop)
                      Positioned(
                        bottom: 0,
                        left: 0,
                        right: 0,
                        child: SafeArea(
                          top: false,
                          minimum: const EdgeInsets.fromLTRB(12, 0, 12, 10),
                          child: Center(
                            heightFactor: 1.0,
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 548),
                              child: MediaQuery.withClampedTextScaling(
                                maxScaleFactor: 1.12,
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: SoftGlass(
                                        height: 68,
                                        borderRadius: 34,
                                        crystal: true,
                                        forceBlur: true,
                                        blurSigma: 16,
                                        elevation: 0.88,
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 5,
                                          vertical: 5,
                                        ),
                                        child: Row(
                                          children: List.generate(
                                            _navItems.length,
                                            (position) {
                                              final i = order[position];
                                              final active = i == app.tabIndex;
                                              final item = _navItems[i];
                                              final content = Column(
                                                mainAxisAlignment:
                                                    MainAxisAlignment.center,
                                                mainAxisSize: MainAxisSize.min,
                                                children: [
                                                  Icon(
                                                    item.icon,
                                                    size: 20.5,
                                                    color: active
                                                        ? p.accent
                                                        : p.textPrimary
                                                              .withValues(
                                                                alpha: 0.66,
                                                              ),
                                                  ),
                                                  const SizedBox(height: 2.5),
                                                  FittedBox(
                                                    fit: BoxFit.scaleDown,
                                                    child: Text(
                                                      navLabels[i],
                                                      maxLines: 1,
                                                      overflow:
                                                          TextOverflow.ellipsis,
                                                      style: TextStyle(
                                                        fontSize: 10.5,
                                                        height: 1.1,
                                                        fontWeight: active
                                                            ? FontWeight.w800
                                                            : FontWeight.w600,
                                                        color: active
                                                            ? p.accent
                                                            : p.textPrimary
                                                                  .withValues(
                                                                    alpha: 0.66,
                                                                  ),
                                                        letterSpacing: -0.1,
                                                      ),
                                                    ),
                                                  ),
                                                ],
                                              );
                                              return Expanded(
                                                child: Semantics(
                                                  selected: active,
                                                  button: true,
                                                  child: GestureDetector(
                                                    behavior:
                                                        HitTestBehavior.opaque,
                                                    onTap: () => app.setTab(i),
                                                    child: Padding(
                                                      padding:
                                                          const EdgeInsets.symmetric(
                                                            horizontal: 2,
                                                          ),
                                                      child: active
                                                          ? SoftRecessed(
                                                              borderRadius: 27,
                                                              depth: 0.50,
                                                              color: p.recessed,
                                                              padding:
                                                                  const EdgeInsets.symmetric(
                                                                    horizontal:
                                                                        2,
                                                                    vertical: 4,
                                                                  ),
                                                              child: Center(
                                                                child: content,
                                                              ),
                                                            )
                                                          : Padding(
                                                              padding:
                                                                  const EdgeInsets.symmetric(
                                                                    horizontal:
                                                                        2,
                                                                    vertical: 4,
                                                                  ),
                                                              child: Center(
                                                                child: content,
                                                              ),
                                                            ),
                                                    ),
                                                  ),
                                                ),
                                              );
                                            },
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (app.showFloatingAi) ...[
                                      const SizedBox(width: 10),
                                      const OneAiShortcut(),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (desktop && app.showFloatingAi)
                      const Positioned(
                        right: 24,
                        bottom: 24,
                        child: SafeArea(
                          top: false,
                          left: false,
                          child: OneAiShortcut(),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _DesktopStudyNavigation extends StatelessWidget {
  const _DesktopStudyNavigation({
    required this.items,
    required this.labels,
    required this.selectedIndex,
    required this.examName,
    required this.onSelect,
  });

  final List<({IconData icon, String label})> items;
  final List<String> labels;
  final int selectedIndex;
  final String examName;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return SizedBox(
      width: 244,
      child: SafeArea(
        child: Container(
          decoration: BoxDecoration(
            color: p.surface,
            border: Border(
              right: BorderSide(color: p.divider.withValues(alpha: 0.65)),
            ),
          ),
          padding: const EdgeInsets.fromLTRB(18, 22, 18, 18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const PaperOneMark(size: 42),
                  const SizedBox(width: 11),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'PaperOne',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      Text(
                        'STUDENT WORKSPACE',
                        style: TextStyle(
                          color: p.textMuted,
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                          letterSpacing: .7,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 28),
              Text(
                'LEARN',
                style: TextStyle(
                  color: p.textMuted,
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.1,
                ),
              ),
              const SizedBox(height: 10),
              for (final (i, item) in items.indexed)
                Padding(
                  padding: const EdgeInsets.only(bottom: 7),
                  child: SoftTap(
                    selected: selectedIndex == i,
                    borderRadius: 15,
                    elevation: selectedIndex == i ? .2 : 0,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 12,
                    ),
                    onTap: () => onSelect(i),
                    child: Row(
                      children: [
                        Icon(
                          item.icon,
                          size: 19,
                          color: selectedIndex == i ? p.accent : p.textMuted,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            labels[i],
                            style: TextStyle(
                              color: selectedIndex == i
                                  ? p.accent
                                  : p.textSecondary,
                              fontSize: 13.5,
                              fontWeight: selectedIndex == i
                                  ? FontWeight.w800
                                  : FontWeight.w600,
                            ),
                          ),
                        ),
                        if (selectedIndex == i)
                          Icon(
                            Icons.chevron_right_rounded,
                            size: 18,
                            color: p.accent,
                          ),
                      ],
                    ),
                  ),
                ),
              const Spacer(),
              SoftRecessed(
                borderRadius: 18,
                padding: const EdgeInsets.all(13),
                child: Row(
                  children: [
                    Icon(Icons.flag_outlined, color: p.textSecondary, size: 18),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Your target',
                            style: TextStyle(
                              color: p.textMuted,
                              fontSize: 10.5,
                            ),
                          ),
                          Text(
                            examName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: p.textPrimary,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

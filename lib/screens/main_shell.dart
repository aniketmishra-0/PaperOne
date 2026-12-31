import 'dart:math' as math;
import 'package:flutter/services.dart';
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

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  bool _dockMinimized = false;
  double _downAcc = 0;
  double _upAcc = 0;
  int? _lastTab;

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

  bool _onScrollNotification(ScrollNotification notification) {
    // Only respond to top-level vertical feed scrolling.
    if (notification.depth != 0 ||
        notification.metrics.axis != Axis.vertical) {
      return false;
    }
    final pixels = notification.metrics.pixels;
    if (pixels <= 20) {
      _downAcc = 0;
      _upAcc = 0;
      if (_dockMinimized) setState(() => _dockMinimized = false);
      return false;
    }
    if (notification is ScrollUpdateNotification) {
      final delta = notification.scrollDelta ?? 0;
      if (delta.abs() < 1.2) return false;
      if (delta > 0 && pixels > 48) {
        _upAcc = 0;
        _downAcc += delta;
        if (_downAcc > 34 &&
            notification.metrics.maxScrollExtent > 120 &&
            !_dockMinimized) {
          setState(() => _dockMinimized = true);
        }
      } else if (delta < 0) {
        _downAcc = 0;
        _upAcc += -delta;
        if (_upAcc > 18 && _dockMinimized) {
          setState(() => _dockMinimized = false);
        }
      }
    }
    return false;
  }

  void _expandDock() {
    if (!_dockMinimized) return;
    HapticFeedback.selectionClick();
    _downAcc = 0;
    _upAcc = 0;
    setState(() => _dockMinimized = false);
  }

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

    if (_lastTab != null && _lastTab != app.tabIndex && _dockMinimized) {
      _downAcc = 0;
      _upAcc = 0;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _dockMinimized) {
          setState(() => _dockMinimized = false);
        }
      });
    }
    _lastTab = app.tabIndex;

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
          final safeDockMaxW = math.min(constraints.maxWidth - 24, 548.0);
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
                            child: NotificationListener<ScrollNotification>(
                              onNotification: desktop
                                  ? (_) => false
                                  : _onScrollNotification,
                              child: IndexedStack(
                                index: app.tabIndex,
                                children: _screens(app.selectedExamId),
                              ),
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
                          child: AnimatedOpacity(
                            duration: const Duration(milliseconds: 240),
                            opacity: _dockMinimized ? 0.35 : 1.0,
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
                                child: SizedBox(
                                  width: safeDockMaxW,
                                  child: Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.spaceBetween,
                                    children: [
                                      _LiquidGlassNavBar(
                                        expandedWidth: safeDockMaxW -
                                            (app.showFloatingAi ? 68.0 : 0.0),
                                        minimized: _dockMinimized,
                                        onExpand: _expandDock,
                                        items: [
                                          for (final i in order) _navItems[i],
                                        ],
                                        labels: [
                                          for (final i in order) navLabels[i],
                                        ],
                                        selectedIndex: order
                                            .indexOf(app.tabIndex)
                                            .clamp(0, order.length - 1),
                                        onSelect: (pos) {
                                          final next = order[pos];
                                          if (next != app.tabIndex) {
                                            app.setTab(next);
                                          }
                                        },
                                      ),
                                      if (app.showFloatingAi)
                                        const OneAiShortcut(),
                                    ],
                                  ),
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

/// Draggable floating Liquid Glass nav pill that keeps PaperOne's signature
/// pressed/recessed (`SoftRecessed`) active well AND smoothly collapses inward
/// into a compact circular icon button on downward scroll (X / iOS 26 style).
class _LiquidGlassNavBar extends StatefulWidget {
  const _LiquidGlassNavBar({
    required this.expandedWidth,
    required this.minimized,
    required this.onExpand,
    required this.items,
    required this.labels,
    required this.selectedIndex,
    required this.onSelect,
  });

  final double expandedWidth;
  final bool minimized;
  final VoidCallback onExpand;
  final List<({IconData icon, String label})> items;
  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelect;

  @override
  State<_LiquidGlassNavBar> createState() => _LiquidGlassNavBarState();
}

class _LiquidGlassNavBarState extends State<_LiquidGlassNavBar> {
  bool _dragging = false;
  double? _dragPos;
  int? _hoverSlot;

  int get _count => widget.items.length;

  double _posFromLocalX(double x, double trackWidth) {
    final slotW = trackWidth / _count;
    final raw = (x - slotW / 2) / slotW;
    final maxIdx = (_count - 1).toDouble();
    if (raw < 0) return raw * 0.20;
    if (raw > maxIdx) return maxIdx + (raw - maxIdx) * 0.20;
    return raw;
  }

  int _slotFromPos(double pos) => pos.round().clamp(0, _count - 1);

  void _updateDrag(double localX, double trackWidth) {
    if (widget.minimized) return;
    final pos = _posFromLocalX(localX, trackWidth);
    final slot = _slotFromPos(pos);
    final crossed = _hoverSlot != null && _hoverSlot != slot;
    if (crossed) {
      HapticFeedback.selectionClick();
      widget.onSelect(slot);
    }
    setState(() {
      _dragging = true;
      _dragPos = pos;
      _hoverSlot = slot;
    });
  }

  void _endDrag() {
    if (!_dragging && _dragPos == null) return;
    final finalSlot = _slotFromPos(_dragPos ?? widget.selectedIndex.toDouble());
    setState(() {
      _dragging = false;
      _dragPos = null;
      _hoverSlot = null;
    });
    widget.onSelect(finalSlot);
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final minimized = widget.minimized;
    final activeIdx = _hoverSlot ?? widget.selectedIndex;
    final lensPos = _dragPos ?? widget.selectedIndex.toDouble();
    final targetW = minimized ? 58.0 : math.max(220.0, widget.expandedWidth);
    final targetH = minimized ? 58.0 : 68.0;
    final expandedTrackW = math.max(210.0, widget.expandedWidth - 10.0);
    const expandedTrackH = 58.0;
    final slotW = expandedTrackW / _count;

    return AnimatedScale(
      scale: _dragging ? 1.018 : 1.0,
      duration: Duration(milliseconds: _dragging ? 110 : 220),
      curve: Curves.easeOutCubic,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: minimized ? widget.onExpand : null,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOutCubic,
          width: targetW,
          height: targetH,
          child: SoftGlass(
            height: targetH,
            borderRadius: targetH / 2,
            crystal: true,
            forceBlur: true,
            blurSigma: 18,
            elevation: _dragging ? 1.08 : 0.88,
            padding: const EdgeInsets.all(5),
            child: Stack(
              alignment: Alignment.center,
              children: [
                // Expanded draggable 5-tab bar with signature pressed SoftRecessed well
                IgnorePointer(
                  ignoring: minimized,
                  child: AnimatedOpacity(
                    duration: Duration(milliseconds: minimized ? 120 : 240),
                    opacity: minimized ? 0.0 : 1.0,
                    child: ClipRect(
                      child: OverflowBox(
                        alignment: Alignment.centerLeft,
                        minWidth: expandedTrackW,
                        maxWidth: expandedTrackW,
                        minHeight: expandedTrackH,
                        maxHeight: expandedTrackH,
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onHorizontalDragStart: (d) {
                            HapticFeedback.selectionClick();
                            _updateDrag(d.localPosition.dx, expandedTrackW);
                          },
                          onHorizontalDragUpdate: (d) =>
                              _updateDrag(d.localPosition.dx, expandedTrackW),
                          onHorizontalDragEnd: (_) => _endDrag(),
                          onHorizontalDragCancel: _endDrag,
                          onLongPressStart: (d) {
                            HapticFeedback.lightImpact();
                            _updateDrag(d.localPosition.dx, expandedTrackW);
                          },
                          onLongPressMoveUpdate: (d) =>
                              _updateDrag(d.localPosition.dx, expandedTrackW),
                          onLongPressEnd: (_) => _endDrag(),
                          child: Stack(
                            children: [
                              // Sliding signature pressed-in SoftRecessed active well
                              AnimatedPositioned(
                                duration: _dragging
                                    ? Duration.zero
                                    : const Duration(milliseconds: 260),
                                curve: Curves.easeOutCubic,
                                left: (lensPos * slotW) + 2,
                                top: 0,
                                width: math.max(20.0, slotW - 4),
                                height: expandedTrackH,
                                child: IgnorePointer(
                                  child: SoftRecessed(
                                    borderRadius: 27,
                                    depth: _dragging ? 0.82 : 0.56,
                                    color: p.recessed,
                                    child: const SizedBox.expand(),
                                  ),
                                ),
                              ),
                              // Tab icons & labels sitting crisply above the recessed pill
                              Positioned.fill(
                                child: Row(
                                  children: List.generate(_count, (pos) {
                                    final active = pos == activeIdx;
                                    final proximity = (1.0 -
                                            (lensPos - pos).abs())
                                        .clamp(0.0, 1.0);
                                    final item = widget.items[pos];
                                    final baseColor = p.textPrimary.withValues(
                                      alpha: 0.65,
                                    );
                                    final fg = Color.lerp(
                                          baseColor,
                                          p.accent,
                                          proximity,
                                        ) ??
                                        (active ? p.accent : baseColor);

                                    return Expanded(
                                      child: Semantics(
                                        selected: active,
                                        button: true,
                                        child: GestureDetector(
                                          behavior: HitTestBehavior.opaque,
                                          onTap: () {
                                            if (pos != widget.selectedIndex) {
                                              HapticFeedback.selectionClick();
                                            }
                                            widget.onSelect(pos);
                                          },
                                          child: Center(
                                            child: AnimatedScale(
                                              scale: _dragging && active
                                                  ? 0.94
                                                  : (proximity > 0.5
                                                      ? 0.98
                                                      : 1.0),
                                              duration: const Duration(
                                                milliseconds: 110,
                                              ),
                                              child: Padding(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                  horizontal: 2,
                                                  vertical: 4,
                                                ),
                                                child: Column(
                                                  mainAxisAlignment:
                                                      MainAxisAlignment.center,
                                                  mainAxisSize:
                                                      MainAxisSize.min,
                                                  children: [
                                                    Icon(
                                                      item.icon,
                                                      size: 20.5,
                                                      color: fg,
                                                    ),
                                                    const SizedBox(height: 2.5),
                                                    FittedBox(
                                                      fit: BoxFit.scaleDown,
                                                      child: Text(
                                                        widget.labels[pos],
                                                        maxLines: 1,
                                                        overflow: TextOverflow
                                                            .ellipsis,
                                                        style: TextStyle(
                                                          fontSize: 10.5,
                                                          height: 1.1,
                                                          fontWeight:
                                                              proximity > 0.5
                                                                  ? FontWeight
                                                                      .w800
                                                                  : FontWeight
                                                                      .w600,
                                                          color: fg,
                                                          letterSpacing: -0.1,
                                                        ),
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    );
                                  }),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                // Compact circular active-tab icon shown when collapsed (X style)
                IgnorePointer(
                  child: AnimatedOpacity(
                    duration: Duration(milliseconds: minimized ? 240 : 90),
                    opacity: minimized ? 1.0 : 0.0,
                    child: AnimatedScale(
                      duration: const Duration(milliseconds: 240),
                      curve: Curves.easeOutCubic,
                      scale: minimized ? 1.0 : 0.6,
                      child: Semantics(
                        label:
                            'Expand navigation (${widget.labels[activeIdx]})',
                        child: SoftRecessed(
                          width: 44,
                          height: 44,
                          isCircle: true,
                          depth: 0.55,
                          color: p.recessed,
                          child: Icon(
                            widget.items[activeIdx].icon,
                            size: 22,
                            color: p.accent,
                          ),
                        ),
                      ),
                    ),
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

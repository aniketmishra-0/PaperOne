import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../models/studio_vibe.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

/// Opens the personal dashboard customizer sheet so every student can tune
/// their own vibe color, background art, and short study motto.
void showStudioCustomizerSheet(BuildContext context) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 560),
    backgroundColor: Colors.transparent,
    builder: (_) => _StudioCustomizerSheet(app: app),
  );
}

class PersonalHeroCard extends StatelessWidget {
  const PersonalHeroCard({
    super.key,
    required this.customGreeting,
  });

  final String? customGreeting;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final vibe = app.studioVibe;
    final pattern = app.studioPattern;
    final accent = vibe.accentFor(p.isDark);
    final displayName = StudioVibe.cleanDisplayName(app.userName);
    final firstWord = app.userName.trim().split(RegExp(r'\s+')).first;
    final kicker = StudioVibe.timeGreeting(hi, DateTime.now());
    final deskTag = StudioVibe.shortWorkspaceLabel(app.userName, vibe, hi);
    final pendingTasks = app.dailyMissions.where((m) => !m.done).length;
    final motto = app.studioMotto.trim().isNotEmpty
        ? app.studioMotto.trim()
        : (hi
            ? '${vibe.taglineHi} · $pendingTasks काम बाकी'
            : '${vibe.tagline} · $pendingTasks ${pendingTasks == 1 ? "task" : "tasks"} left');

    // Scale font cleanly for long names (10-25 chars) with zero awkward clipping.
    final nameLen = displayName.length;
    final nameFontSize = nameLen <= 10
        ? 28.0
        : nameLen <= 15
            ? 24.0
            : 21.0;

    final cardGradient = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: p.isDark
          ? [
              Color.alphaBlend(accent.withValues(alpha: 0.16), p.surfaceTop),
              p.surfaceBottom,
            ]
          : [
              Color.alphaBlend(accent.withValues(alpha: 0.085), p.surfaceTop),
              p.surfaceBottom,
            ],
    );

    return ClipRRect(
      borderRadius: BorderRadius.circular(28),
      child: Container(
        decoration: BoxDecoration(
          gradient: cardGradient,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(
            color: p.isDark
                ? accent.withValues(alpha: 0.24)
                : accent.withValues(alpha: 0.14),
            width: 1.0,
          ),
          boxShadow: [
            BoxShadow(
              color: p.highlight.withValues(alpha: p.isDark ? 0.32 : 0.85),
              offset: const Offset(-4, -4),
              blurRadius: 12,
            ),
            BoxShadow(
              color: p.shadow.withValues(alpha: p.isDark ? 0.68 : 0.48),
              offset: const Offset(5, 5),
              blurRadius: 14,
            ),
          ],
        ),
        child: Stack(
          children: [
            // Signature geometric backdrop unique to each student's vibe
            Positioned(
              top: -12,
              right: -18,
              child: IgnorePointer(
                child: CustomPaint(
                  size: const Size(156, 136),
                  painter: _VibePatternPainter(
                    pattern: pattern,
                    color: accent.withValues(alpha: p.isDark ? 0.16 : 0.12),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 16, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Row(
                          children: [
                            Container(
                              width: 7,
                              height: 7,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: accent,
                              ),
                            ),
                            const SizedBox(width: 7),
                            Flexible(
                              child: Text(
                                '$kicker · $deskTag',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 10.2,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: hi ? 0.2 : 0.95,
                                  color: p.textSecondary,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Semantics(
                        button: true,
                        label: hi ? 'डैशबोर्ड सजाएँ' : 'Customize dashboard',
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () => showStudioCustomizerSheet(context),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 9,
                              vertical: 5,
                            ),
                            decoration: BoxDecoration(
                              color: p.surfaceElevated.withValues(
                                alpha: p.isDark ? 0.55 : 0.78,
                              ),
                              borderRadius: BorderRadius.circular(99),
                              border: Border.all(
                                color: accent.withValues(alpha: 0.22),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.palette_outlined,
                                  size: 13.5,
                                  color: accent,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  hi ? 'स्टाइल' : 'Style',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: p.textPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      // Personal monogram badge tinted by student's unique vibe
                      Container(
                        width: 46,
                        height: 46,
                        decoration: BoxDecoration(
                          color: accent,
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: accent.withValues(alpha: 0.28),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Center(
                          child: Text(
                            app.userInitials,
                            style: TextStyle(
                              fontSize: 16.5,
                              fontWeight: FontWeight.w800,
                              color: p.isDark && vibe.id == 'obsidian'
                                  ? const Color(0xFF111317)
                                  : Colors.white,
                              letterSpacing: -0.3,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 13),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              customGreeting != null &&
                                      customGreeting!.trim().isNotEmpty
                                  ? customGreeting!.trim()
                                  : (firstWord.length <= 12
                                      ? (hi
                                          ? 'नमस्ते, $displayName'
                                          : 'Hey, $displayName')
                                      : displayName),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: nameFontSize,
                                height: 1.12,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.75,
                                color: p.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              motto,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12.2,
                                fontWeight: FontWeight.w500,
                                color: p.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  // Compact personal live metrics unique to this student
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      _HeroStatPill(
                        icon: Icons.local_fire_department_rounded,
                        label: '${app.streakDays}d ${hi ? "स्ट्रीक" : "streak"}',
                        accent: accent,
                        p: p,
                      ),
                      _HeroStatPill(
                        icon: Icons.bolt_rounded,
                        label: '${app.totalXp} XP',
                        accent: accent,
                        p: p,
                      ),
                      _HeroStatPill(
                        icon: Icons.timer_outlined,
                        label:
                            '${app.studiedMinutesToday}/${app.dailyGoalMinutes}m',
                        accent: accent,
                        p: p,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _HeroStatPill extends StatelessWidget {
  const _HeroStatPill({
    required this.icon,
    required this.label,
    required this.accent,
    required this.p,
  });

  final IconData icon;
  final String label;
  final Color accent;
  final SoftPalette p;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5.5),
      decoration: BoxDecoration(
        color: p.surfaceElevated.withValues(alpha: p.isDark ? 0.50 : 0.72),
        borderRadius: BorderRadius.circular(99),
        border: Border.all(
          color: p.divider.withValues(alpha: 0.55),
          width: 0.8,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.5, color: accent),
          const SizedBox(width: 5),
          Text(
            label,
            style: TextStyle(
              fontSize: 11.2,
              fontWeight: FontWeight.w700,
              color: p.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _VibePatternPainter extends CustomPainter {
  const _VibePatternPainter({required this.pattern, required this.color});

  final StudioPattern pattern;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.15;
    switch (pattern) {
      case StudioPattern.orbits:
        canvas.save();
        canvas.translate(size.width * 0.72, size.height * 0.42);
        for (var i = 0; i < 14; i++) {
          canvas.save();
          canvas.rotate(i * math.pi / 14);
          canvas.drawOval(
            Rect.fromCenter(center: Offset.zero, width: 118, height: 48),
            stroke,
          );
          canvas.restore();
        }
        canvas.restore();
      case StudioPattern.arcs:
        final center = Offset(size.width * 0.9, size.height * 0.12);
        for (var r = 24.0; r <= 128.0; r += 16.0) {
          canvas.drawCircle(center, r, stroke);
        }
      case StudioPattern.dots:
        final dot = Paint()..color = color;
        for (var y = 12.0; y < size.height; y += 16.0) {
          for (var x = 20.0; x < size.width; x += 16.0) {
            final fade = (x / size.width) * (1.0 - y / (size.height * 1.25));
            if (fade <= 0.18) continue;
            dot.color = color.withValues(alpha: (color.a * fade * 1.5).clamp(0.05, 0.35));
            canvas.drawCircle(Offset(x, y), 2.1, dot);
          }
        }
      case StudioPattern.waves:
        for (var row = 0; row < 5; row++) {
          final path = Path();
          final baseY = 18.0 + row * 22.0;
          for (var x = 0.0; x <= size.width; x += 8.0) {
            final y = baseY + math.sin((x / size.width) * math.pi * 2.2 + row * 0.7) * 9.0;
            if (x == 0) {
              path.moveTo(x, y);
            } else {
              path.lineTo(x, y);
            }
          }
          canvas.drawPath(path, stroke);
        }
    }
  }

  @override
  bool shouldRepaint(_VibePatternPainter old) =>
      old.pattern != pattern || old.color != color;
}

class _StudioCustomizerSheet extends StatefulWidget {
  const _StudioCustomizerSheet({required this.app});
  final AppState app;

  @override
  State<_StudioCustomizerSheet> createState() => _StudioCustomizerSheetState();
}

class _StudioCustomizerSheetState extends State<_StudioCustomizerSheet> {
  late final TextEditingController _mottoCtrl =
      TextEditingController(text: widget.app.studioMotto);

  static const _mottosEn = [
    'AIR 100 Push',
    'Quiet Focus Mode',
    'One Chapter at a Time',
    'Consistency Wins',
  ];
  static const _mottosHi = [
    'लक्ष्य पक्का है',
    'शांत फ़ोकस मोड',
    'हर दिन एक कदम आगे',
    'निरंतरता ही जीत है',
  ];

  @override
  void dispose() {
    _mottoCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = widget.app;
    final hi = app.isHindi;
    final mottos = hi ? _mottosHi : _mottosEn;

    return ListenableBuilder(
      listenable: app,
      builder: (context, _) {
        final chosenVibe = app.studioVibeId;
        final chosenPattern = app.studioPatternId;
        final activeVibe = app.studioVibe;
        final accent = activeVibe.accentFor(p.isDark);

        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(context).height * 0.86,
          ),
          child: Material(
            color: p.background,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
            clipBehavior: Clip.antiAlias,
            child: SafeArea(
              top: false,
              child: Padding(
                padding: EdgeInsets.fromLTRB(
                  18,
                  10,
                  18,
                  16 + MediaQuery.viewInsetsOf(context).bottom,
                ),
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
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
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  hi ? 'अपना डैशबोर्ड सजाएँ' : 'Your Personal Studio',
                                  style: Theme.of(context).textTheme.titleLarge,
                                ),
                                Text(
                                  hi
                                      ? 'ये लुक सिर्फ आपके अकाउंट पर दिखेगा'
                                      : 'Unique to your account — saved on this device',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.pop(context),
                            icon: const Icon(Icons.close_rounded),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Text(
                        hi ? 'कलर वाइब' : 'COLOR VIBE',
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
                          _ChoicePill(
                            label: hi ? 'ऑटो' : 'Auto',
                            swatch: StudioVibe.resolve(
                              seed: '${app.userName}|${app.userEmail}',
                            ).accentFor(p.isDark),
                            selected: chosenVibe == 'auto',
                            p: p,
                            onTap: () => app.setStudioStyle(vibeId: 'auto'),
                          ),
                          for (final v in StudioVibe.presets)
                            _ChoicePill(
                              label: hi ? v.nameHi : v.name,
                              swatch: v.accentFor(p.isDark),
                              selected: chosenVibe == v.id,
                              p: p,
                              onTap: () => app.setStudioStyle(vibeId: v.id),
                            ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      Text(
                        hi ? 'बैकग्राउंड आर्ट' : 'BACKDROP PATTERN',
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
                          for (final entry in [
                            ('auto', hi ? 'ऑटो' : 'Auto'),
                            ('orbits', hi ? 'ऑर्बिट्स' : 'Orbits'),
                            ('arcs', hi ? 'आर्क्स' : 'Arcs'),
                            ('dots', hi ? 'डॉट्स' : 'Dots'),
                            ('waves', hi ? 'वेव्स' : 'Waves'),
                          ])
                            SoftChip(
                              label: entry.$2,
                              isActive: chosenPattern == entry.$1,
                              accent: chosenPattern == entry.$1,
                              onTap: () =>
                                  app.setStudioStyle(patternId: entry.$1),
                            ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      Text(
                        hi ? 'मेरा स्टडी मोटो' : 'MY STUDY MOTTO',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.9,
                          color: p.textMuted,
                        ),
                      ),
                      const SizedBox(height: 10),
                      SoftPillInput(
                        label: hi ? 'छोटी लाइन लिखें' : 'Custom short line',
                        icon: Icons.edit_outlined,
                        controller: _mottoCtrl,
                        onChanged: (v) =>
                            app.setStudioStyle(motto: v.length > 40 ? v.substring(0, 40) : v),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (final m in mottos)
                            SoftChip(
                              label: m,
                              isActive: app.studioMotto == m,
                              onTap: () {
                                _mottoCtrl.text = m;
                                app.setStudioStyle(motto: m);
                              },
                            ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: accent,
                            foregroundColor:
                                p.isDark && activeVibe.id == 'obsidian'
                                    ? const Color(0xFF111317)
                                    : Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(99),
                            ),
                          ),
                          onPressed: () => Navigator.pop(context),
                          child: Text(
                            hi ? 'हो गया' : 'Looks great',
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _ChoicePill extends StatelessWidget {
  const _ChoicePill({
    required this.label,
    required this.swatch,
    required this.selected,
    required this.p,
    required this.onTap,
  });

  final String label;
  final Color swatch;
  final bool selected;
  final SoftPalette p;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? swatch.withValues(alpha: 0.14) : p.surfaceElevated,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(
            color: selected ? swatch : p.divider.withValues(alpha: 0.65),
            width: selected ? 1.5 : 1.0,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 12,
              height: 12,
              decoration: BoxDecoration(color: swatch, shape: BoxShape.circle),
            ),
            const SizedBox(width: 7),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                color: p.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

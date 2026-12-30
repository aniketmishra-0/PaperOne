import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

/// Search and summary components shared by the batch and exam catalogues.
class CatalogHeader extends StatelessWidget {
  const CatalogHeader(this.title, this.subtitle, {super.key});
  final String title, subtitle;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final app = AppStateScope.of(context);
    void settings() {
      app.triggerHaptic('select');
      Scaffold.of(context).openEndDrawer();
    }

    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: text.headlineMedium),
              const SizedBox(height: 4),
              Text(subtitle, style: text.bodySmall),
            ],
          ),
        ),
        const SizedBox(width: 10),
        Semantics(
          button: true,
          label: app.isHindi ? 'ताज़ा करें' : 'Refresh',
          child: SoftTap(
            width: 44,
            height: 44,
            isCircle: true,
            elevation: 0.65,
            onTap: () async {
              app.triggerHaptic('select');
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
            child: app.isSyncing
                ? SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: SoftPalette.of(context).accent,
                    ),
                  )
                : Icon(
                    Icons.refresh_rounded,
                    size: 20,
                    color: SoftPalette.of(context).textPrimary,
                  ),
          ),
        ),
        const SizedBox(width: 8),
        Semantics(
          button: true,
          label: app.isHindi ? 'सेटिंग्स' : 'Exam settings',
          child: SoftTap(
            width: 44,
            height: 44,
            isCircle: true,
            elevation: 0.65,
            onTap: settings,
            child: Icon(Icons.tune_rounded, size: 20, color: SoftPalette.of(context).textPrimary),
          ),
        ),
      ],
    );
  }
}

class CatalogSearch extends StatelessWidget {
  const CatalogSearch({
    super.key,
    required this.controller,
    required this.hint,
    required this.onChanged,
  });
  final TextEditingController controller;
  final String hint;
  final ValueChanged<String> onChanged;
  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return SoftRecessed(
      borderRadius: 26,
      depth: 0.65,
      padding: const EdgeInsets.only(left: 16, right: 6),
      child: Row(
        children: [
          Icon(Icons.search_rounded, size: 20, color: p.textSecondary),
          const SizedBox(width: 10),
          Expanded(
            child: TextField(
              controller: controller,
              onChanged: onChanged,
              textInputAction: TextInputAction.search,
              style: TextStyle(fontSize: 14, color: p.textPrimary),
              decoration: InputDecoration.collapsed(
                hintText: hint,
                hintStyle: TextStyle(color: p.textMuted, fontSize: 13),
              ).copyWith(contentPadding: const EdgeInsets.symmetric(vertical: 15), hintMaxLines: 1),
            ),
          ),
          if (controller.text.isNotEmpty)
            IconButton(
              tooltip: 'Clear search',
              onPressed: () {
                controller.clear();
                onChanged('');
              },
              icon: Icon(Icons.close_rounded, size: 18, color: p.textSecondary),
            ),
        ],
      ),
    );
  }
}

class CatalogAction extends StatelessWidget {
  const CatalogAction(
    this.label, {
    super.key,
    this.icon = Icons.arrow_forward_rounded,
    this.onTap,
    this.enabled = true,
  });
  final String label;
  final IconData icon;
  final VoidCallback? onTap;
  final bool enabled;
  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final color = enabled ? p.onAccent : p.textSecondary;
    final content = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 13),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(
            child: Text(
              label,
              textAlign: TextAlign.center,
              style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: 13.5),
            ),
          ),
          const SizedBox(width: 8),
          Icon(icon, size: 17, color: color),
        ],
      ),
    );
    if (onTap == null) {
      return DecoratedBox(
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(40), color: p.accent),
        child: content,
      );
    }
    return Semantics(
      button: true,
      enabled: enabled,
      child: SoftTap(
        onTap: enabled ? onTap : null,
        elevation: enabled ? 0.68 : 0,
        borderRadius: 40,
        color: enabled ? p.accent : p.recessed,
        child: content,
      ),
    );
  }
}

class CatalogCover extends StatelessWidget {
  const CatalogCover({
    super.key,
    required this.caption,
    required this.title,
    required this.subtitle,
    this.variant = 0,
  });
  final String caption, title, subtitle;
  final int variant;
  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: p.isDark
                ? const [Color(0xff33353a), Color(0xff18191c)]
                : const [Color(0xff303237), Color(0xff101114)],
          ),
        ),
        child: Stack(
          children: [
            Positioned(
              top: -21,
              right: -42,
              child: RepaintBoundary(
                child: CustomPaint(size: const Size(172, 184), painter: _OrbitLines(variant)),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(19, 19, 18, 19),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 72),
                    child: Text(
                      caption.toUpperCase(),
                      style: const TextStyle(
                        color: Color(0xFFDCDEE2),
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.3,
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Padding(
                    padding: const EdgeInsets.only(right: 72),
                    child: Text(
                      title,
                      style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                        fontSize: 22,
                        color: Colors.white,
                        height: 1.15,
                        letterSpacing: -0.75,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Padding(
                    padding: const EdgeInsets.only(right: 72),
                    child: Text(
                      subtitle,
                      style: const TextStyle(
                        color: Color(0xFFE1E2E5),
                        fontSize: 12.5,
                        height: 1.4,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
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

class _OrbitLines extends CustomPainter {
  const _OrbitLines(this.variant);
  final int variant;
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.85;
    canvas.translate(size.width * .61, size.height * .52);
    for (var i = 0; i < 34; i++) {
      final t = i / 33;
      final a = t * math.pi;
      canvas.save();
      canvas.rotate(a + variant * .53);
      paint.color = Colors.white.withValues(alpha: 0.14 + 0.50 * math.sin(a));
      canvas.drawOval(
        Rect.fromCenter(
          center: Offset(10 * math.cos(a), 0),
          width: 140 - 16 * math.sin(a),
          height: 60.0 + variant % 3 * 8,
        ),
        paint,
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_OrbitLines old) => old.variant != variant;
}

class StudyMetrics extends StatelessWidget {
  const StudyMetrics(this.items, {super.key});
  final List<(String, String)> items;
  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Row(
      children: [
        for (final (i, item) in items.indexed) ...[
          if (i > 0) Container(width: 1, height: 28, color: p.divider),
          Expanded(
            child: Column(
              children: [
                Text(
                  item.$1,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 2),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    item.$2,
                    style: TextStyle(
                      color: p.textSecondary,
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class BatchOverview extends StatelessWidget {
  const BatchOverview(this.batch, {super.key, required this.onTap, this.detail = false});
  final BatchCourse batch;
  final VoidCallback? onTap;
  final bool detail;

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final p = SoftPalette.of(context);
    final text = Theme.of(context).textTheme;
    final enrolled = app.isEnrolled(batch.id);
    final progress = app.batchProgress(batch);
    final rating = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(Icons.star_rounded, color: p.textPrimary, size: 16),
        const SizedBox(width: 3),
        Text('${batch.rating}', style: text.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
      ],
    );
    final label = detail
        ? (batch.isFree
              ? (hi ? 'मुफ़्त जुड़ें' : 'Enroll for free')
              : (hi ? 'बैच खरीदें · ₹${batch.price}' : 'Buy batch · ₹${batch.price}'))
        : enrolled
        ? (hi ? 'बैच खोलें' : 'Open batch')
        : (hi ? 'विवरण देखें' : 'View batch');
    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CatalogCover(
          caption: '${batch.examId}  ·  ${batch.language}',
          title: batch.title,
          subtitle: batch.facultyName,
          variant: batch.title.length % 4,
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(10, 16, 10, 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      batch.subjects.join('  ·  '),
                      style: text.bodyMedium?.copyWith(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        height: 1.45,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  rating,
                ],
              ),
              const SizedBox(height: 6),
              Text(
                detail ? batch.subtitle : batch.startDate,
                style: text.bodySmall?.copyWith(height: 1.4),
              ),
              const SizedBox(height: 17),
              StudyMetrics([
                ('${batch.lectures.length}', hi ? 'लेक्चर' : 'Lectures'),
                ('${batch.lectures.where((l) => l.hasDpp).length}', 'DPPs'),
                ('${app.batchPapers(batch.examId).length}', hi ? 'टेस्ट' : 'Tests'),
              ]),
              const SizedBox(height: 16),
              if (enrolled) ...[
                Row(
                  children: [
                    Expanded(
                      child: Text(hi ? 'बैच की प्रगति' : 'Batch progress', style: text.bodySmall),
                    ),
                    Text('${(progress * 100).round()}%', style: text.titleSmall),
                  ],
                ),
                const SizedBox(height: 7),
                SoftProgressBar(value: progress),
                if (!detail) const SizedBox(height: 16),
              ],
              if (!enrolled && !detail)
                Row(
                  children: [
                    Expanded(
                      child: Wrap(
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 6,
                        children: [
                          Text(
                            batch.isFree ? (hi ? 'मुफ़्त' : 'Free') : '₹${batch.price}',
                            style: text.titleLarge,
                          ),
                          if (!batch.isFree && batch.originalPrice > batch.price)
                            Text(
                              '₹${batch.originalPrice}',
                              style: text.bodySmall?.copyWith(
                                decoration: TextDecoration.lineThrough,
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      flex: 2,
                      child: Align(alignment: Alignment.centerRight, child: CatalogAction(label)),
                    ),
                  ],
                )
              else if (!detail || !enrolled)
                CatalogAction(label, onTap: detail ? onTap : null),
            ],
          ),
        ),
      ],
    );
    if (detail) {
      return SoftSurface(borderRadius: 30, padding: const EdgeInsets.all(9), child: content);
    }
    return Semantics(
      button: true,
      child: SoftTap(
        borderRadius: 30,
        padding: const EdgeInsets.all(9),
        onTap: onTap,
        child: content,
      ),
    );
  }
}

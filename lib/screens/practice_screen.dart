import '../widgets/layout_cards.dart';
import '../widgets/batch_pdf_shelf.dart';
import 'pdf_reader_screen.dart';
import 'dart:math' as math;
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../l10n/strings.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/floating_ai_orb.dart';
import '../widgets/neumorphic.dart';
import 'test_briefing_screen.dart';
import 'mock_test_screen.dart' show revisionImage;

class PracticeScreen extends StatefulWidget {
  const PracticeScreen({super.key});

  @override
  State<PracticeScreen> createState() => _PracticeScreenState();
}

class _PracticeScreenState extends State<PracticeScreen> {
  int _cardIndex = 0;
  bool _dueOnly = false;
  bool _generating = false;
  String? _plan;
  Future<void> _coach(
    AppState app,
    List<MistakeEntry> entries,
    bool quiz,
  ) async {
    if (_generating) return;
    final topics = entries
        .take(12)
        .map(
          (m) =>
              '${m.question.subject} ${m.question.chapter} (${m.tag}): ${m.question.text}',
        )
        .join(' | ');
    setState(() => _generating = true);
    try {
      if (quiz) {
        final result = await app.generateAiMockTest(
          topic: 'Mistake revision',
          focus: topics,
          count: 5,
        );
        if (!mounted) return;
        if (result.test != null) {
          Navigator.push(
            context,
            MaterialPageRoute<void>(
              builder: (_) => TestBriefingScreen(test: result.test!),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(result.error ?? 'OneAI unavailable')),
          );
        }
      } else {
        final plan = await app.studyHelp(
          'Give a concise three-day revision plan with one concrete exercise per day. Use ${app.isHindi ? "Hindi" : "English"}. Mistakes: $topics',
        );
        if (mounted) setState(() => _plan = plan);
      }
    } finally {
      if (mounted) setState(() => _generating = false);
    }
  }

  bool _flipped = false;

  void _openAskDoubtSheet(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AskDoubtSheet(palette: p, app: app),
    );
  }

  void _openAiDoubtSheet(BuildContext context) {
    showAiTutorSheet(context);
  }

  void _openAiFlashcardsDialog(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
      builder: (_) => _AiFlashcardsDialog(
        palette: p,
        app: app,
        onGenerated: () {
          if (mounted) {
            setState(() {
              _cardIndex = 0;
              _flipped = false;
            });
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final s = AppStrings.of(app.isHindi);
    final cards = app.allFlashcards;
    final notebook =
        app.mistakes
            .where((m) => m.examId.isEmpty || m.examId == app.selectedExamId)
            .toList()
          ..sort((a, b) => a.due.compareTo(b.due));
    final due = notebook.where((m) => m.ready).toList();
    final entries = _dueOnly ? due : notebook;
    final safeIdx = cards.isEmpty ? 0 : _cardIndex.clamp(0, cards.length - 1);
    final card = cards[safeIdx];

    final insets = MediaQuery.paddingOf(context);
    return ListView(
      scrollCacheExtent: const ScrollCacheExtent.pixels(750),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: EdgeInsets.fromLTRB(16, insets.top + 12, 16, insets.bottom + 114),
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    app.layout.text('tabs','practice',s.practiceTitle),
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    s.practiceSubtitle,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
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
        const SizedBox(height: 18),

        ...layoutCards(context,app,'practice','top'),
        SoftSegmentedControl(
          labels: ['Flashcards', 'Mistakes (${notebook.length})', 'Doubts'],
          selectedIndex: app.practiceTab,
          fontSize: 12,
          onChanged: app.openPractice,
        ),
        const SizedBox(height: 20),

        if (app.practiceTab == 1) ...[
          if (notebook.isEmpty)
            SoftSurface(
              borderRadius: 28,
              padding: const EdgeInsets.all(28),
              child: Column(
                children: [
                  Icon(Icons.verified_rounded, size: 38, color: p.success),
                  const SizedBox(height: 10),
                  Text(
                    'Mistake Notebook is Clean!',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Wrong or skipped questions from any mock test automatically collect here for smart revision.',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            )
          else ...[
            SoftSegmentedControl(
              labels: ['All (${notebook.length})', 'Due now (${due.length})'],
              selectedIndex: _dueOnly ? 1 : 0,
              onChanged: (v) => setState(() => _dueOnly = v == 1),
            ),
            const SizedBox(height: 12),
            if (entries.isEmpty)
              Text(
                'Next revision · ${MaterialLocalizations.of(context).formatMediumDate(notebook.first.due)}',
              )
            else ...[
              Wrap(
                spacing: 8,
                children: [
                  TextButton(
                    onPressed: _generating
                        ? null
                        : () => _coach(app, entries, false),
                    child: const Text('OneAI revision plan'),
                  ),
                  TextButton(
                    onPressed: _generating
                        ? null
                        : () => _coach(app, entries, true),
                    child: const Text('OneAI drill'),
                  ),
                ],
              ),
              if (_generating) const LinearProgressIndicator(),
              if (_plan != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: SelectableText(_plan!),
                ),
              SoftTap(
                borderRadius: 22,
                elevation: 0.72,
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 14,
                ),
                onTap: () {
                  app.triggerHaptic('medium');
                  final qs = entries.map((m) => m.question).toList();
                  final quiz = MockTest(
                    id: 'mistakes-${DateTime.now().millisecondsSinceEpoch}',
                    title: 'Mistake Revision Drill (${qs.length} Qs)',
                    examId: app.selectedExamId,
                    category: TestCategory.sectional,
                    durationMinutes: (qs.length * 2).clamp(4, 60),
                    totalMarks: qs
                        .fold<double>(0, (sum, q) => sum + q.marks)
                        .round(),
                    difficulty: 'Revision',
                    attemptsLabel: 'From Mistake Notebook',
                    syllabusTag: 'Weak Areas',
                    questions: qs,
                    isCustom: true,
                  );
                  Navigator.push(
                    context,
                    MaterialPageRoute<void>(
                      builder: (_) => TestBriefingScreen(test: quiz),
                    ),
                  );
                },
                child: Row(
                  children: [
                    Icon(Icons.replay_rounded, size: 19, color: p.accent),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Retry My Mistakes (${entries.length} Qs)',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: p.accent,
                            ),
                          ),
                          Text(
                            'Practise these questions again at your own pace',
                            style: TextStyle(fontSize: 11, color: p.textMuted),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.arrow_forward_rounded,
                      size: 18,
                      color: p.accent,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              ...entries.map(
                (m) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: SoftSurface(
                    borderRadius: 26,
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                '${m.question.subject} · ${m.ready ? "Due now" : MaterialLocalizations.of(context).formatMediumDate(m.due)} · ${m.stage + 1}/5',
                              ),
                            ),
                            IconButton(
                              tooltip: 'Remove from notebook',
                              icon: const Icon(Icons.delete_outline),
                              onPressed: () => app.clearMistake(m.question.id),
                            ),
                          ],
                        ),
                        PopupMenuButton<String>(
                          onSelected: (reason) =>
                              app.tagMistake(m.question.id, reason),
                          itemBuilder: (_) => [
                            for (final reason in [
                              'Concept gap',
                              'Calculation',
                              'Careless mistake',
                              'Misread question',
                              'Ran out of time',
                              'Guessed',
                            ])
                              PopupMenuItem(value: reason, child: Text(reason)),
                          ],
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            child: Row(
                              children: [
                                Expanded(child: Text(m.tag)),
                                const Icon(Icons.edit_outlined, size: 18),
                              ],
                            ),
                          ),
                        ),
                        revisionImage(context, m.question),
                        const SizedBox(height: 10),
                        Text(
                          m.question.text,
                          style: Theme.of(
                            context,
                          ).textTheme.titleMedium?.copyWith(fontSize: 14),
                        ),
                        const SizedBox(height: 8),
                        SoftRecessed(
                          borderRadius: 16,
                          depth: 0.5,
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Correct: ${m.question.correctLabel}',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: p.success,
                                ),
                              ),
                              Text(
                                'You picked: ${m.userAnswerLabel}',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: p.accent,
                                ),
                              ),
                              const SizedBox(height: 4),
                              revisionImage(
                                context,
                                m.question,
                                solution: true,
                              ),
                              Text(
                                m.question.explanation,
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: p.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ],
        ] else if (app.practiceTab == 0) ...[
          // AI Flashcard Generator bar
          Row(
            children: [
              Text(
                '${safeIdx + 1} / ${cards.length} cards',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: p.textMuted,
                ),
              ),
              const Spacer(),
              SoftChip(
                label: '✦ Create with OneAI',
                accent: true,
                onTap: () => _openAiFlashcardsDialog(context),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Real 3D Y-axis Flip Flashcard
          GestureDetector(
            onTap: () {
              app.triggerHaptic('light');
              setState(() => _flipped = !_flipped);
            },
            child: TweenAnimationBuilder<double>(
              tween: Tween<double>(begin: 0, end: _flipped ? math.pi : 0),
              duration: const Duration(milliseconds: 420),
              curve: Curves.easeOutCubic,
              builder: (context, angle, _) {
                final showBack = angle > math.pi / 2;
                return Transform(
                  alignment: Alignment.center,
                  transform: Matrix4.identity()
                    ..setEntry(3, 2, 0.0012)
                    ..rotateY(angle),
                  child: SoftSurface(
                    borderRadius: 34,
                    elevation: 1.15,
                    height: 270,
                    padding: const EdgeInsets.all(24),
                    child: Transform(
                      alignment: Alignment.center,
                      transform: Matrix4.identity()
                        ..rotateY(showBack ? math.pi : 0),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              SoftChip(
                                label: card.subject,
                                accent: true,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Flexible(
                                child: SoftChip(
                                  label: card.topic,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const Spacer(),
                          if (!showBack) ...[
                            Text(
                              card.front,
                              textAlign: TextAlign.center,
                              style: Theme.of(context).textTheme.headlineMedium
                                  ?.copyWith(fontSize: 21),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              'Tap card to flip for formula',
                              style: TextStyle(
                                fontSize: 12,
                                color: p.textMuted,
                              ),
                            ),
                          ] else ...[
                            SoftRecessed(
                              borderRadius: 20,
                              depth: 0.65,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 20,
                                vertical: 14,
                              ),
                              child: Text(
                                card.formula,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 18.5,
                                  fontWeight: FontWeight.w800,
                                  color: p.accent,
                                  letterSpacing: -0.2,
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                            Text(
                              card.back,
                              textAlign: TextAlign.center,
                              maxLines: 4,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.bodyMedium
                                  ?.copyWith(
                                    color: p.textSecondary,
                                    height: 1.45,
                                  ),
                            ),
                          ],
                          const Spacer(),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 20),

          // Card switcher controls echoing the video's dots + circular arrow button
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SoftTap(
                width: 48,
                height: 48,
                isCircle: true,
                elevation: 0.6,
                onTap: () {
                  app.triggerHaptic('select');
                  setState(() {
                    _flipped = false;
                    _cardIndex = (safeIdx - 1 + cards.length) % cards.length;
                  });
                },
                child: Icon(
                  Icons.arrow_back_rounded,
                  size: 19,
                  color: p.textPrimary,
                ),
              ),
              const SizedBox(width: 18),
              SoftStepDots(
                count: math.min(cards.length, 7),
                activeIndex: safeIdx % math.min(cards.length, 7),
                onTap: (i) => setState(() {
                  _flipped = false;
                  _cardIndex = i;
                }),
              ),
              const SizedBox(width: 18),
              SoftCircleButton(
                size: 48,
                icon: Icons.arrow_forward_rounded,
                iconColor: p.accent,
                onTap: () {
                  app.triggerHaptic('select');
                  setState(() {
                    _flipped = false;
                    _cardIndex = (safeIdx + 1) % cards.length;
                  });
                },
              ),
            ],
          ),
          const SizedBox(height: 28),

          const BatchPdfShelf(),
          if (MockData.notes.isNotEmpty) ...[
            const SizedBox(height: 14),
            const SoftSectionHeader(title: 'Revision PDFs & Mind Maps'),
            const SizedBox(height: 12),
          ],
          ...MockData.notes.map((n) {
            final saved = app.isNoteSaved(n.id);
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: SoftTap(
                key: ValueKey('open-pdf-${n.id}'),
                onTap: () => openStudyPdf(context, n),
                borderRadius: 24,
                elevation: 0.72,
                padding: const EdgeInsets.all(15),
                child: Row(
                  children: [
                    SoftRecessed(
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      depth: 0.55,
                      child: Icon(
                        Icons.picture_as_pdf_outlined,
                        color: p.accent,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            n.title,
                            style: Theme.of(
                              context,
                            ).textTheme.titleMedium?.copyWith(fontSize: 13.8),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${n.tag} · ${n.pages} pgs · ${n.sizeLabel}',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: p.textMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    GestureDetector(
                      onTap: () {
                        app.toggleNoteSaved(n.id);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              saved
                                  ? 'Removed from saved PDFs'
                                  : 'Saved "${n.title}" offline',
                            ),
                          ),
                        );
                      },
                      child: Icon(
                        saved
                            ? Icons.bookmark_rounded
                            : Icons.bookmark_outline_rounded,
                        color: saved ? p.accent : p.textMuted,
                        size: 22,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),
        ] else ...[
          Row(
            children: [
              Expanded(
                child: SoftTap(
                  borderRadius: 22,
                  elevation: 0.75,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 14,
                  ),
                  onTap: () => _openAskDoubtSheet(context),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '+ Ask Faculty',
                        style: Theme.of(
                          context,
                        ).textTheme.titleMedium?.copyWith(fontSize: 13.5),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Verified in ~15 min',
                        style: TextStyle(fontSize: 11, color: p.textMuted),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: SoftTap(
                  borderRadius: 22,
                  elevation: 0.75,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 14,
                  ),
                  onTap: () => _openAiDoubtSheet(context),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '✦ Ask OneAI',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontSize: 13.5, color: p.accent),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Step-by-step formula',
                        style: TextStyle(fontSize: 11, color: p.textMuted),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          ...app.doubts.map((d) {
            final upvoted = app.upvotedDoubtIds.contains(d.id);
            return Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: SoftSurface(
                borderRadius: 26,
                elevation: 0.8,
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        SoftRecessed(
                          width: 32,
                          height: 32,
                          isCircle: true,
                          depth: 0.55,
                          child: Center(
                            child: Text(
                              d.authorInitials,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: p.textPrimary,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                d.author,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                  color: p.textPrimary,
                                ),
                              ),
                              Text(
                                '${d.subject} · ${d.timeAgo}',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: p.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        SoftChip(
                          label: d.isResolved ? 'Solved' : 'Pending',
                          accent: !d.isResolved,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 3,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      d.question,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        height: 1.38,
                        color: p.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    SoftRecessed(
                      borderRadius: 18,
                      depth: 0.55,
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            d.answeredBy,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: p.accent,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            d.answer,
                            style: TextStyle(
                              fontSize: 12.5,
                              height: 1.4,
                              color: p.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        SoftChip(
                          label: '${d.upvotes} helpful',
                          icon: upvoted
                              ? Icons.thumb_up_rounded
                              : Icons.thumb_up_outlined,
                          isActive: upvoted,
                          onTap: () => app.toggleUpvote(d.id),
                        ),
                        const SizedBox(width: 8),
                        SoftChip(
                          label: 'Copy',
                          icon: Icons.copy_rounded,
                          onTap: () {
                            Clipboard.setData(
                              ClipboardData(
                                text: '${d.question}\n\n${d.answer}',
                              ),
                            );
                            app.triggerHaptic('light');
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Copied doubt & answer'),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
        ...layoutCards(context,app,'practice','end'),
      ],
    );
  }
}

class _AskDoubtSheet extends StatefulWidget {
  const _AskDoubtSheet({required this.palette, required this.app});
  final SoftPalette palette;
  final AppState app;

  @override
  State<_AskDoubtSheet> createState() => _AskDoubtSheetState();
}

class _AskDoubtSheetState extends State<_AskDoubtSheet> {
  final _qCtrl = TextEditingController();
  String _selectedSubject = 'Physics';
  static const _subjects = [
    'Physics',
    'Chemistry',
    'Maths',
    'Biology',
    'Quant',
  ];

  @override
  void dispose() {
    _qCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: SoftGlass(
        customBorderRadius: const BorderRadius.vertical(
          top: Radius.circular(32),
        ),
        blurSigma: 28,
        border: Border(
          top: BorderSide(color: p.glassBorder, width: p.isDark ? 1.0 : 1.2),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 14, 22, 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 38,
                    height: 4,
                    decoration: BoxDecoration(
                      color: p.divider,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  'Ask a Doubt',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 4),
                Text(
                  'Verified faculty answer in under 15 minutes',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _subjects
                      .map(
                        (s) => SoftChip(
                          label: s,
                          isActive: _selectedSubject == s,
                          onTap: () => setState(() => _selectedSubject = s),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 16),
                SoftRecessed(
                  borderRadius: 22,
                  depth: 0.72,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      TextField(
                        controller: _qCtrl,
                        enableInteractiveSelection: true,
                        maxLines: 3,
                        cursorColor: p.accent,
                        style: TextStyle(fontSize: 14, color: p.textPrimary),
                        decoration: InputDecoration(
                          border: InputBorder.none,
                          hintText:
                              'Type your concept doubt or paste a question...',
                          hintStyle: TextStyle(
                            color: p.textMuted,
                            fontSize: 13,
                          ),
                        ),
                      ),
                      GestureDetector(
                        onTap: () async {
                          final data = await Clipboard.getData(
                            Clipboard.kTextPlain,
                          );
                          final text = data?.text?.trim();
                          if (text == null || text.isEmpty || !mounted) return;
                          widget.app.triggerHaptic('light');
                          setState(() {
                            _qCtrl.text = _qCtrl.text.isEmpty
                                ? text
                                : '${_qCtrl.text} $text';
                            _qCtrl.selection = TextSelection.collapsed(
                              offset: _qCtrl.text.length,
                            );
                          });
                        },
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.content_paste_rounded,
                              size: 14,
                              color: p.accent,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'Paste',
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: p.accent,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                SoftTap(
                  borderRadius: 99,
                  elevation: 0.65,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  onTap: () {
                    if (_qCtrl.text.trim().isEmpty) return;
                    widget.app.postDoubt(
                      subject: _selectedSubject,
                      question: _qCtrl.text,
                    );
                    Navigator.pop(context);
                  },
                  child: Center(
                    child: Text(
                      'Post Doubt →',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: p.accent,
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

class _AiFlashcardsDialog extends StatefulWidget {
  const _AiFlashcardsDialog({
    required this.palette,
    required this.app,
    required this.onGenerated,
  });

  final SoftPalette palette;
  final AppState app;
  final VoidCallback onGenerated;

  @override
  State<_AiFlashcardsDialog> createState() => _AiFlashcardsDialogState();
}

class _AiFlashcardsDialogState extends State<_AiFlashcardsDialog> {
  final _topicCtrl = TextEditingController(text: 'Thermodynamics');
  int _count = 4;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _topicCtrl.dispose();
    super.dispose();
  }

  Future<void> _generate() async {
    final topic = _topicCtrl.text.trim();
    if (topic.isEmpty || _loading) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _loading = true;
      _error = null;
    });
    final res = await widget.app.generateAiFlashcards(
      topic: topic,
      count: _count,
    );
    if (!mounted) return;
    if (res.added > 0) {
      widget.onGenerated();
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Added ${res.added} OneAI flashcards for $topic!'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } else {
      setState(() {
        _loading = false;
        _error = res.error ?? 'Could not generate flashcards.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    return Dialog(
      backgroundColor: Colors.transparent,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 400),
        child: SoftGlass(
          borderRadius: 30,
          blurSigma: 20,
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'OneAI Flashcards',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ),
                  GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Icon(Icons.close_rounded, color: p.textPrimary),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'Generate instant formula & concept flip cards for any chapter.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 14),
              SoftPillInput(
                label: 'Chapter / Topic',
                icon: Icons.style_outlined,
                controller: _topicCtrl,
                hintText: 'e.g. Optics, Organic Reactions, Matrices',
                onSubmitted: (_) => _generate(),
              ),
              const SizedBox(height: 12),
              SoftSegmentedControl(
                labels: const ['3 Cards', '4 Cards', '6 Cards'],
                selectedIndex: _count == 3 ? 0 : (_count == 4 ? 1 : 2),
                fontSize: 12,
                height: 38,
                onChanged: (i) =>
                    setState(() => _count = i == 0 ? 3 : (i == 1 ? 4 : 6)),
              ),
              if (_error != null) ...[
                const SizedBox(height: 10),
                Text(
                  _error!,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: p.accent,
                  ),
                ),
              ],
              const SizedBox(height: 16),
              GestureDetector(
                onTap: _loading ? null : _generate,
                child: Container(
                  width: double.infinity,
                  height: 48,
                  decoration: BoxDecoration(
                    color: p.accent,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Center(
                    child: _loading
                        ? SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.3,
                              color: p.onAccent,
                            ),
                          )
                        : Text(
                            'Generate Flip Cards →',
                            style: TextStyle(
                              color: p.onAccent,
                              fontWeight: FontWeight.w800,
                              fontSize: 13.5,
                            ),
                          ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

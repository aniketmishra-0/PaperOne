part of 'mock_test_screen.dart';

class TestResultScreen extends StatefulWidget {
  const TestResultScreen({
    super.key,
    required this.test,
    required this.attempt,
  });

  final MockTest test;
  final TestAttempt attempt;

  @override
  State<TestResultScreen> createState() => _TestResultScreenState();
}

class _TestResultScreenState extends State<TestResultScreen> {
  int _tab = 0;

  String _fmt(int secs) {
    final m = (secs ~/ 60).toString().padLeft(2, '0');
    final s = (secs % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  String _filter = 'all';
  String? _subject;
  int _page = 0;
  MockTest get test => widget.test;
  TestAttempt get attempt => widget.attempt;
  late final grades = [
    for (final (i, q) in test.questions.indexed) attempt.gradeAt(q, i),
  ];
  late final groups = <String, List<int>>{
    for (final sub in test.questions.map((q) => q.subject).toSet())
      sub: [
        for (final (i, q) in test.questions.indexed)
          if (q.subject == sub) i,
      ],
  };
  bool get hi => AppStateScope.of(context).isHindi;
  SoftPalette get p => SoftPalette.of(context);
  TextTheme get text => Theme.of(context).textTheme;
  String get accuracy => '${(attempt.accuracy * 100).round()}%';
  Future<Map<String, dynamic>>? _board;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _board ??= AppStateScope.of(context).standings(test, attempt);
  }

  String get total => formatMarks(attempt.totalMarks);
  String get score => formatMarks(attempt.score);
  List<int> _matches(String filter) => [
    for (final (i, grade) in grades.indexed)
      if ((_subject == null || test.questions[i].subject == _subject) &&
          (filter == 'all' ||
              filter == grade.status.name ||
              filter == 'marked' && attempt.marked.contains(i)))
        i,
  ];

  void _solutions({String? subject, String filter = 'all'}) {
    setState(() {
      _tab = 1;
      _subject = subject;
      _filter = filter;
      _page = 0;
    });
  }

  void _copy(String value) {
    Clipboard.setData(ClipboardData(text: value));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(hi ? 'कॉपी किया' : 'Copied to clipboard')),
    );
  }

  void _share() {
    final report = [
      'PaperOne · ${test.title}',
      'Score $score / $total',
      'Accuracy $accuracy',
      '${attempt.correct} credited · ${attempt.incorrect} wrong · ${attempt.unanswered} skipped',
      'Time ${_fmt(attempt.timeTakenSeconds)}',
      if (attempt.mode != 'legacy') 'Mode · ${attempt.mode}',
      'Proctoring warnings ${attempt.violations}',
    ].join('\n');
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: const EdgeInsets.all(18),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: SingleChildScrollView(
            child: SoftSurface(
              padding: const EdgeInsets.all(19),
              borderRadius: 28,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'PAPERONE SCORECARD',
                          style: text.titleMedium,
                        ),
                      ),
                      _RoundAction(
                        'Close',
                        Icons.close_rounded,
                        () => Navigator.pop(ctx),
                        size: 38,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _scorePanel(),
                  const SizedBox(height: 20),
                  StudyMetrics([
                    (accuracy, hi ? 'सटीकता' : 'Accuracy'),
                    (_fmt(attempt.timeTakenSeconds), hi ? 'समय' : 'Time'),
                    ('${attempt.correct}', hi ? 'सही' : 'Credited'),
                  ]),
                  const SizedBox(height: 18),
                  CatalogAction(
                    hi ? 'कॉपी करें' : 'Copy Report',
                    icon: Icons.copy_rounded,
                    onTap: () {
                      Navigator.pop(ctx);
                      _copy(report);
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _scorePanel() {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF34363B), Color(0xFF101113)],
        ),
      ),
      child: Row(
        children: [
          SizedBox.square(
            dimension: 88,
            child: Stack(
              alignment: Alignment.center,
              children: [
                Positioned.fill(
                  child: CircularProgressIndicator(
                    value: attempt.percent,
                    strokeWidth: 5,
                    strokeCap: StrokeCap.round,
                    color: Colors.white,
                    backgroundColor: Colors.white24,
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          score,
                          style: const TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                            height: 1.1,
                          ),
                        ),
                      ),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          'OF $total',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Colors.white70,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 18),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  hi ? 'टेस्ट जमा हो गया' : 'TEST SUBMITTED',
                  style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  test.title,
                  style: text.titleLarge?.copyWith(
                    fontSize: 18,
                    color: Colors.white,
                    height: 1.25,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _overview() {
    final partial = grades
        .where((g) => g.status == AnswerStatus.partial)
        .length;
    final review = _matches('wrong').isNotEmpty
        ? 'wrong'
        : partial > 0
        ? 'partial'
        : _matches('skipped').isNotEmpty
        ? 'skipped'
        : 'all';
    final label = switch (review) {
      'wrong' => hi ? 'गलत उत्तर देखें' : 'Review mistakes',
      'partial' => hi ? 'आंशिक उत्तर देखें' : 'Review partial answers',
      'skipped' => hi ? 'छोड़े गए प्रश्न देखें' : 'Review skipped',
      _ => hi ? 'हल देखें' : 'View solutions',
    };
    return ListView(
      key: const ValueKey('summary'),
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 30),
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SoftSurface(
              borderRadius: 30,
              padding: const EdgeInsets.all(9),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _scorePanel(),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(10, 20, 10, 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        StudyMetrics([
                          (
                            '${attempt.correct}',
                            partial == 0
                                ? (hi ? 'सही' : 'Correct')
                                : (hi ? 'अंक मिले' : 'Credited'),
                          ),
                          ('${attempt.incorrect}', hi ? 'गलत' : 'Wrong'),
                          ('${attempt.unanswered}', hi ? 'छोड़े' : 'Skipped'),
                        ]),
                        if (partial > 0)
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: Text(
                              hi
                                  ? '$partial आंशिक अंक वाले उत्तर'
                                  : 'Includes $partial with partial credit',
                              textAlign: TextAlign.center,
                              style: text.bodySmall,
                            ),
                          ),
                        const SizedBox(height: 18),
                        SoftRecessed(
                          borderRadius: 18,
                          depth: .55,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 13,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: _inlineStat(
                                  Icons.track_changes_rounded,
                                  hi ? 'सटीकता' : 'Accuracy',
                                  accuracy,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _inlineStat(
                                  Icons.timer_outlined,
                                  hi ? 'समय' : 'Time taken',
                                  _fmt(attempt.timeTakenSeconds),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),
                        CatalogAction(
                          label,
                          onTap: () => _solutions(filter: review),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 19),
            _insights(),
            const SizedBox(height: 16),
            SoftSurface(
              borderRadius: 26,
              padding: const EdgeInsets.all(19),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    hi ? 'विषयवार अंक और कटऑफ' : 'Subject Breakdown & Cutoffs',
                    style: text.titleLarge?.copyWith(fontSize: 17),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    hi
                        ? 'हल देखने के लिए विषय चुनें'
                        : 'Select a subject to review its questions.',
                    style: text.bodySmall,
                  ),
                  for (final entry in groups.entries)
                    _subjectRow(entry.key, entry.value),
                ],
              ),
            ),
            const SizedBox(height: 18),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              runSpacing: 10,
              spacing: 10,
              children: [
                Text(
                  attempt.violations == 0
                      ? 'Proctored Clean ✓'
                      : 'Warnings · ${attempt.violations}',
                  style: text.bodySmall,
                ),
                SoftTap(
                  onTap: _share,
                  borderRadius: 26,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 17,
                    vertical: 13,
                  ),
                  child: Text(
                    hi ? 'स्कोरकार्ड शेयर करें' : 'Share Scorecard',
                    style: text.titleMedium?.copyWith(fontSize: 13),
                  ),
                ),
              ],
            ),
          ],
        ),
      ],
    );
  }

  Widget _inlineStat(IconData icon, String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, size: 20, color: p.textSecondary),
        const SizedBox(width: 9),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: text.bodySmall?.copyWith(fontSize: 11.5)),
              Text(value, style: text.titleMedium),
            ],
          ),
        ),
      ],
    );
  }

  Widget _insights() {
    final penalty = grades
        .where((g) => g.marks < 0)
        .fold<double>(0, (sum, g) => sum - g.marks);
    final gaps = <String, int>{};
    final easy = <int>[];
    for (final (i, q) in test.questions.indexed) {
      if (grades[i].status == AnswerStatus.correct ||
          grades[i].status == AnswerStatus.unavailable) {
        continue;
      }
      final topic = q.chapter.isEmpty ? q.subject : q.chapter;
      gaps[topic] = (gaps[topic] ?? 0) + 1;
      if (q.difficulty.toLowerCase() == 'easy') easy.add(i + 1);
    }
    final weak = gaps.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    final times =
        attempt.questionSeconds.entries
            .where((e) => e.key < grades.length && e.value > 0)
            .toList()
          ..sort((a, b) => b.value.compareTo(a.value));
    final forecast = ScoreOutlook.forAttempt(
      AppStateScope.of(context).attempts,
      attempt,
    );
    return SoftSurface(
      padding: const EdgeInsets.all(18),
      borderRadius: 22,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(hi ? 'अगला लक्ष्य' : 'What to work on', style: text.titleMedium),
          const SizedBox(height: 10),
          if (weak.isEmpty)
            const Text('Full credit on all graded questions.')
          else
            for (final part in weak.take(3))
              Text('${part.key} · ${part.value} to review'),
          if (easy.isNotEmpty)
            Text(
              'Easy questions to revisit · ${easy.map((n) => "Q$n").join(", ")}',
            ),
          const Divider(height: 24),
          Text('Negative marks lost · ${formatMarks(penalty)}'),
          if (penalty > 0)
            Text(
              'Without penalties · ${formatMarks(attempt.score + penalty)} / $total',
            ),
          if (times.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text('Most time spent', style: text.titleMedium),
            for (final e in times.take(3))
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text('Q${e.key + 1} · ${test.questions[e.key].subject}'),
                subtitle: Text(grades[e.key].label),
                trailing: Text(_fmt(e.value)),
                onTap: () => setState(() {
                  _subject = null;
                  _filter = 'all';
                  _page = e.key;
                  _tab = 1;
                }),
              ),
            if (times.first.value > test.durationMinutes * 60 / grades.length)
              Text(
                'Try a first pass of ${(test.durationMinutes * 60 / grades.length).floor()} seconds per question. Mark longer ones for review.',
                style: text.bodySmall,
              ),
          ],
          const SizedBox(height: 10),
          if (forecast == null)
            Text(
              hi
                  ? 'एक जैसे तीन प्रयासों के बाद अनुमान दिखेगा।'
                  : 'Score outlook unlocks after three attempts with the same settings.',
              style: text.bodySmall,
            )
          else ...[
            const Divider(height: 24),
            Text(
              hi ? 'अगले प्रयास का अनुमान' : 'Next attempt outlook',
              style: text.titleMedium,
            ),
            const SizedBox(height: 10),
            StudyMetrics([
              (formatMarks(forecast.expected), 'Estimate'),
              (
                '${forecast.trend > 0 ? "+" : ""}${formatMarks(forecast.trend)}',
                'Last 3 change',
              ),
              ('${forecast.count}', 'Attempts'),
            ]),
            const SizedBox(height: 10),
            Text(
              'Recent spread · ${formatMarks(forecast.lower)} to ${formatMarks(forecast.upper)} marks',
              style: text.bodySmall,
            ),
            if (forecast.error != null)
              Text(
                'Average past forecast error · ${formatMarks(forecast.error!)} marks',
                style: text.bodySmall,
              ),
            Text(
              'Uses recent scores and their trend on this paper. Repeating familiar questions can raise this estimate.',
              style: text.bodySmall,
            ),
          ],
        ],
      ),
    );
  }

  Widget _subjectRow(String subject, List<int> ids) {
    final earned = ids.fold<double>(0, (v, i) => v + grades[i].marks);
    final max = ids.fold<double>(0, (v, i) => v + test.questions[i].marks);
    final cutoff = test.subjectCutoffs?[subject];
    final unavailable = ids.any(
      (i) => grades[i].status == AnswerStatus.unavailable,
    );
    final caption = unavailable
        ? '—'
        : '${formatMarks(earned)} / ${formatMarks(max)}';
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => _solutions(subject: subject),
        child: Padding(
          padding: const EdgeInsets.only(top: 17, bottom: 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      subject,
                      style: text.titleMedium?.copyWith(fontSize: 14),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    caption,
                    style: text.titleMedium?.copyWith(fontSize: 14),
                  ),
                  const SizedBox(width: 7),
                  Icon(
                    Icons.chevron_right_rounded,
                    color: p.textSecondary,
                    size: 18,
                  ),
                ],
              ),
              const SizedBox(height: 8),
              SoftProgressBar(
                value: unavailable || max <= 0
                    ? 0
                    : (earned / max).clamp(0.0, 1.0),
              ),
              Text(
                '${ids.where((i) => grades[i].credited).length} credited / ${ids.where((i) => grades[i].status != AnswerStatus.skipped).length} attempted · ${_fmt(ids.fold<int>(0, (sum, i) => sum + (attempt.questionSeconds[i] ?? 0)))}',
                style: text.bodySmall,
              ),
              if (ids.any(
                (i) =>
                    grades[i].credited ||
                    grades[i].status == AnswerStatus.wrong,
              ))
                Text(
                  'Accuracy · ${(100 * ids.where((i) => grades[i].credited).length / ids.where((i) => grades[i].credited || grades[i].status == AnswerStatus.wrong).length).round()}%',
                  style: text.bodySmall,
                ),
              if (cutoff != null && !unavailable)
                Text(
                  'Cutoff ${formatMarks(cutoff)} · ${earned >= cutoff ? "Cleared" : "Below cutoff"}',
                  style: text.bodySmall,
                ),
            ],
          ),
        ),
      ),
    );
  }

  void _jumpSheet(List<int> ids) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      backgroundColor: p.surface,
      builder: (ctx) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(ctx).height * .65,
            maxWidth: 560,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                hi ? 'प्रश्न चुनें' : 'Jump to solution',
                style: text.titleLarge,
              ),
              const SizedBox(height: 10),
              Flexible(
                child: ListView.builder(
                  shrinkWrap: true,
                  itemCount: ids.length,
                  itemBuilder: (_, n) {
                    final i = ids[n];
                    return ListTile(
                      selected: n == _page,
                      title: Text('Q${i + 1} · ${test.questions[i].subject}'),
                      subtitle: Text(grades[i].label),
                      trailing: attempt.marked.contains(i)
                          ? const Icon(Icons.flag_rounded)
                          : null,
                      onTap: () {
                        Navigator.pop(ctx);
                        setState(() => _page = n);
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _review() {
    final ids = _matches(_filter);
    final i = ids[_page];
    final q = test.questions[i];
    final g = grades[i];
    final elapsed = attempt.questionSeconds[i];
    final flagged = attempt.marked.contains(i);
    final filters = {
      'all': hi ? 'सभी' : 'All',
      'wrong': hi ? 'गलत' : 'Wrong',
      'skipped': hi ? 'छोड़े' : 'Skipped',
      'correct': hi ? 'सही' : 'Correct',
      'partial': hi ? 'आंशिक' : 'Partial',
      'marked': hi ? 'चिह्नित' : 'Marked',
      'unavailable': 'Unavailable',
    };
    final picks =
        attempt.multiAnswers[i] ??
        {if ((attempt.answers[i] ?? -1) >= 0) attempt.answers[i]!};
    String answer(Set<int> indices, String fallback) {
      if (q.type == QuestionType.numeric || indices.isEmpty) return fallback;
      return (indices.toList()..sort())
          .map(
            (index) => index < 0 || index >= q.options.length
                ? 'Unavailable'
                : '${String.fromCharCode(65 + index)} · ${_optionText(q, index, hi)}',
          )
          .join('\n');
    }

    final correct = answer(q.expectedIndices, q.correctLabel);
    final response = answer(picks, g.response);
    final good = g.status == AnswerStatus.correct;
    Widget answerRow(String label, String value, Set<int> indices, bool dark) {
      final color = dark ? p.onAccent : p.textPrimary;
      final inside = Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            dark
                ? Icons.check_circle_outline_rounded
                : g.status == AnswerStatus.wrong
                ? Icons.cancel_outlined
                : Icons.remove_circle_outline_rounded,
            color: color,
            size: 21,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    color: color.withValues(alpha: .8),
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                for (final idx in indices) _optionPicture(context, q, idx),
                MathText(
                  value,
                  style: text.titleMedium?.copyWith(color: color, height: 1.4),
                ),
              ],
            ),
          ),
        ],
      );
      if (dark) {
        return Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            color: p.accent,
          ),
          padding: const EdgeInsets.all(15),
          child: inside,
        );
      }
      return SoftRecessed(
        depth: .55,
        borderRadius: 18,
        padding: const EdgeInsets.all(15),
        child: inside,
      );
    }

    return Column(
      children: [
        Expanded(
          child: ListView(
            key: ValueKey('$_filter-$_subject-$i'),
            padding: const EdgeInsets.fromLTRB(18, 6, 18, 16),
            children: [
              if (_subject != null)
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: () => _solutions(),
                    icon: const Icon(Icons.close_rounded, size: 16),
                    label: Text(_subject!),
                  ),
                ),
              Wrap(
                spacing: 8,
                runSpacing: 10,
                children: [
                  for (final entry in filters.entries)
                    if (_matches(entry.key).isNotEmpty)
                      SoftChip(
                        label: '${entry.value} ${_matches(entry.key).length}',
                        isActive: _filter == entry.key,
                        onTap: () =>
                            _solutions(filter: entry.key, subject: _subject),
                      ),
                ],
              ),
              const SizedBox(height: 18),
              SoftSurface(
                borderRadius: 26,
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        if (flagged)
                          Icon(
                            Icons.flag_rounded,
                            size: 16,
                            color: p.textPrimary,
                          ),
                        Expanded(
                          child: Text(
                            'Q${i + 1} · ${q.subject}',
                            style: text.bodySmall?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(width: 5),
                        SoftChip(
                          label: g.label,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    if (q.contentBlocks != null && q.contentBlocks!.isNotEmpty)
                      MathContentBlocks(
                        blocks: q.contentBlocks!,
                        style: text.titleMedium?.copyWith(
                          height: 1.45,
                          fontSize: 16,
                        ),
                        imageBuilder: (ctx, url, _) =>
                            _picture(ctx, null, url, zoomable: true),
                      )
                    else ...[
                      _picture(
                        context,
                        q.imageBytes,
                        q.imageUrl,
                        zoomable: true,
                      ),
                      if (_prompt(q, hi).trim().isNotEmpty)
                        MathText(
                          _prompt(q, hi),
                          style: text.titleMedium?.copyWith(
                            height: 1.45,
                            fontSize: 16,
                          ),
                        ),
                    ],
                    const SizedBox(height: 16),
                    if (!good) ...[
                      answerRow(
                        hi ? 'आपका उत्तर' : 'Your answer',
                        response,
                        picks,
                        false,
                      ),
                      const SizedBox(height: 10),
                    ],
                    answerRow(
                      good
                          ? (hi ? 'आपका सही उत्तर' : 'Your answer · Correct')
                          : (hi ? 'सही उत्तर' : 'Correct answer'),
                      correct,
                      q.type == QuestionType.numeric ? {} : q.expectedIndices,
                      true,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      [
                        if (elapsed != null)
                          '${hi ? "समय" : "Your time"} ${_fmt(elapsed)}',
                        if (q.topperSeconds > 0)
                          '${hi ? "लक्ष्य" : "Target"} ${q.topperSeconds}s',
                      ].join('   ·   '),
                      style: text.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              SoftSurface(
                borderRadius: 24,
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            hi ? 'हल' : 'Explanation',
                            style: text.titleLarge?.copyWith(fontSize: 17),
                          ),
                        ),
                        _RoundAction(
                          'Copy solution',
                          Icons.copy_rounded,
                          () => _copy(
                            '${_prompt(q, hi)}\n$correct\n${q.explanation}',
                          ),
                          size: 38,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    if (q.solutionBlocks != null &&
                        q.solutionBlocks!.isNotEmpty)
                      MathContentBlocks(
                        blocks: q.solutionBlocks!,
                        style: text.bodyMedium?.copyWith(height: 1.55),
                        imageBuilder: (ctx, url, _) =>
                            _picture(ctx, null, url, zoomable: true),
                      )
                    else ...[
                      _picture(
                        context,
                        q.explanationImageBytes,
                        q.explanationImageUrl,
                        zoomable: true,
                      ),
                      if (q.explanation.isNotEmpty)
                        MathText(
                          q.explanation,
                          style: text.bodyMedium?.copyWith(height: 1.55),
                        ),
                    ],
                    if (q.explanation.isEmpty &&
                        q.explanationImageBytes == null &&
                        q.explanationImageUrl == null)
                      Text(
                        hi ? 'हल उपलब्ध नहीं है' : 'No explanation provided.',
                        style: text.bodySmall,
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 10, 18, 14),
          child: Row(
            children: [
              _RoundAction(
                'Previous solution',
                Icons.arrow_back_rounded,
                _page == 0 ? null : () => setState(() => _page--),
                size: 46,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: SoftTap(
                  borderRadius: 28,
                  height: 46,
                  onTap: () => _jumpSheet(ids),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.grid_view_rounded,
                        color: p.textPrimary,
                        size: 17,
                      ),
                      const SizedBox(width: 7),
                      Flexible(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            '${_page + 1} / ${ids.length}',
                            style: text.titleMedium,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: CatalogAction(
                  _page + 1 < ids.length
                      ? (hi ? 'आगे' : 'Next')
                      : (hi ? 'पूरा' : 'Done'),
                  onTap: () => setState(() {
                    if (_page + 1 < ids.length) {
                      _page++;
                    } else {
                      _tab = 0;
                    }
                  }),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _leaderboard() => FutureBuilder<Map<String, dynamic>>(
    future: _board,
    builder: (_, snapshot) {
      if (snapshot.connectionState != ConnectionState.done) {
        return const Center(child: CircularProgressIndicator());
      }
      final data = snapshot.data ?? {};
      final totalEntries = data['total'] as int? ?? 0;
      final top = data['top'] as List? ?? [];
      return ListView(
        padding: const EdgeInsets.all(18),
        children: [
          Text('PaperOne · Paper leaderboard', style: text.titleLarge),
          const SizedBox(height: 12),
          if (data['error'] != null || totalEntries < 2)
            Text(
              data['error']?.toString() ??
                  'Waiting for a second participant. Your score is $score / $total.',
            )
          else ...[
            SoftSurface(
              padding: const EdgeInsets.all(18),
              child: Column(
                children: [
                  Text(
                    'Rank #${data['rank']} of $totalEntries',
                    style: text.titleLarge,
                  ),
                  Text(
                    '${(data['percentile'] as num).toStringAsFixed(2)} percentile · Best ${formatMarks((data['best'] as num).toDouble())} / $total',
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Best Real Exam score per PaperOne ranking account on this server. Ties share a rank. Percentile includes equal scores.',
                    style: text.bodySmall,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'Gap to highest score · ${formatMarks((top.first['score'] as num).toDouble() - attempt.score)} marks',
              style: text.titleMedium,
            ),
            for (final (i, row) in top.indexed)
              ListTile(
                leading: Text('#${row['position']}'),
                title: Text(row['mine'] == 1 ? 'You' : 'Participant ${i + 1}'),
                trailing: Text(
                  '${formatMarks((row['score'] as num).toDouble())} / $total',
                ),
              ),
          ],
          if (attempt.mode == 'exam')
            TextButton(
              onPressed: () => setState(
                () =>
                    _board = AppStateScope.of(context).standings(test, attempt),
              ),
              child: const Text('Refresh standings'),
            ),
        ],
      );
    },
  );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: p.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 10, 18, 15),
                  child: Row(
                    children: [
                      _RoundAction(
                        'Back',
                        Icons.arrow_back_rounded,
                        () => Navigator.pop(context),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          hi ? 'टेस्ट विश्लेषण' : 'Test Analysis',
                          style: text.titleLarge,
                        ),
                      ),
                      const SizedBox(width: 8),
                      _RoundAction(
                        'Share scorecard',
                        Icons.share_outlined,
                        _share,
                      ),
                      const SizedBox(width: 10),
                      SoftTap(
                        borderRadius: 24,
                        height: 42,
                        padding: const EdgeInsets.symmetric(horizontal: 15),
                        onTap: () => Navigator.pushReplacement(
                          context,
                          MaterialPageRoute<void>(
                            builder: (_) => TestBriefingScreen(test: test),
                          ),
                        ),
                        child: Center(
                          child: Text(
                            hi ? 'फिर दें' : 'Retry',
                            style: text.titleMedium?.copyWith(fontSize: 13),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: SoftSegmentedControl(
                    labels: [
                      hi ? 'परिणाम' : 'Result',
                      '${hi ? "हल" : "Solutions"} (${test.questions.length})',
                      hi ? 'रैंक' : 'Leaderboard',
                    ],
                    fontSize: 12.5,
                    selectedIndex: _tab,
                    onChanged: (n) {
                      if (n == 1) {
                        _solutions();
                      } else {
                        setState(() => _tab = n);
                      }
                    },
                  ),
                ),
                const SizedBox(height: 6),
                Expanded(
                  child: _tab == 0
                      ? _overview()
                      : _tab == 1 && grades.isNotEmpty
                      ? _review()
                      : _leaderboard(),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

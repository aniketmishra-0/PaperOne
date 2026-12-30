import '../widgets/layout_cards.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/study_catalog.dart';
import 'mock_test_screen.dart';
import 'test_briefing_screen.dart';

/// Opens the offline question-bank Custom Test builder dialog.
void showCustomTestBuilder(BuildContext context) {
  final p = SoftPalette.of(context);
  final app = AppStateScope.of(context);
  var subject = 'All';
  var count = 5;
  final bank = app.catalogTests
      .where((t) => t.examId == app.selectedExamId && !t.isLocked && (!t.isPro || app.hasPassPro))
      .expand((t) => t.questions);
  final subjects = ['All', ...bank.map((q) => q.subject).toSet()];

  showDialog<void>(
    context: context,
    barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setDlg) => Dialog(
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
                      child: Text('Build Custom Test', style: Theme.of(ctx).textTheme.titleLarge),
                    ),
                    GestureDetector(
                      onTap: () => Navigator.pop(ctx),
                      child: Icon(Icons.close_rounded, color: p.textPrimary),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  'Pick subject & question count to generate an offline mock.',
                  style: Theme.of(ctx).textTheme.bodySmall,
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: subjects
                      .map(
                        (s) => SoftChip(
                          label: s,
                          isActive: subject == s,
                          accent: subject == s,
                          onTap: () => setDlg(() => subject = s),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 14),
                SoftSegmentedControl(
                  labels: const ['3 Qs', '5 Qs', '8 Qs'],
                  selectedIndex: count == 3 ? 0 : (count == 5 ? 1 : 2),
                  onChanged: (i) => setDlg(() => count = i == 0 ? 3 : (i == 1 ? 5 : 8)),
                ),
                const SizedBox(height: 18),
                GestureDetector(
                  onTap: () {
                    final pool =
                        bank.where((q) => subject == 'All' || q.subject == subject).toList()
                          ..shuffle();
                    final chosen = pool.take(count).toList();
                    if (chosen.isEmpty) {
                      ScaffoldMessenger.of(ctx).showSnackBar(
                        SnackBar(
                          content: Text(
                            'No $subject questions available yet — try another subject.',
                          ),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                      return;
                    }
                    final custom = MockTest(
                      id: 'gen-${DateTime.now().millisecondsSinceEpoch}',
                      title: 'Custom $subject Practice (${chosen.length} Qs)',
                      examId: app.selectedExamId,
                      category: TestCategory.sectional,
                      durationMinutes: chosen.length * 2,
                      totalMarks: chosen.fold<double>(0, (sum, q) => sum + q.marks).round(),
                      difficulty: 'Custom',
                      attemptsLabel: 'Just generated',
                      syllabusTag: subject,
                      questions: chosen,
                      isCustom: true,
                    );
                    Navigator.pop(ctx);
                    Navigator.push(
                      context,
                      MaterialPageRoute<void>(builder: (_) => TestBriefingScreen(test: custom)),
                    );
                  },
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    decoration: BoxDecoration(
                      color: p.accent,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Center(
                      child: Text(
                        'Generate & Start →',
                        style: TextStyle(color: p.onAccent, fontWeight: FontWeight.w800),
                      ),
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
}

/// Opens the live OpenRouter-powered OneAI Mock Test Generator dialog.
void showAiMockGeneratorDialog(BuildContext context) {
  final p = SoftPalette.of(context);
  final app = AppStateScope.of(context);
  showDialog<void>(
    context: context,
    barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
    builder: (_) => _AiMockGeneratorDialog(palette: p, app: app),
  );
}

class TestsScreen extends StatefulWidget {
  const TestsScreen({super.key});

  @override
  State<TestsScreen> createState() => _TestsScreenState();
}

class _TestsScreenState extends State<TestsScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  int _filter = 0; // 0 All Tests, 1 Live, 2 Mocks, 3 Drill, 4 PYQ
  int _viewMode = 0; // 0 Tests, 1 Series Folders
  String _selectedSubExam = '';
  String _selectedTier = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<MockTest> _filteredTests(List<MockTest> source, String examId) {
    final q = _query.trim().toLowerCase();
    return source.where((t) {
      if (t.examId != examId) return false;
      if (_selectedSubExam.isNotEmpty &&
          t.subExam.toLowerCase() != _selectedSubExam.toLowerCase()) {
        return false;
      }
      if (_selectedTier.isNotEmpty && t.tier.toLowerCase() != _selectedTier.toLowerCase()) {
        return false;
      }
      if (_filter == 1) {
        if (t.category != TestCategory.live) return false;
      } else if (_filter == 2) {
        if (t.category != TestCategory.fullMock) return false;
      } else if (_filter == 3) {
        if (t.category != TestCategory.sectional) return false;
      } else if (_filter == 4) {
        if (t.category != TestCategory.pyq) return false;
      }
      if (q.isNotEmpty) {
        final hay =
            '${t.title} ${t.description} ${t.examId} ${t.subExam} ${t.tier} ${t.seriesTitle} ${t.categorySection} ${t.template} ${t.syllabus} ${t.syllabusTag} ${t.yearTag} ${t.shiftTag}'
                .toLowerCase();
        if (!hay.contains(q) &&
            !t.questions.any((item) => item.subject.toLowerCase().contains(q))) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  void _openSeriesSheet(BuildContext context, String seriesTitle, List<MockTest> items) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.78),
        child: SoftGlass(
          customBorderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
          blurSigma: 20,
          border: Border(top: BorderSide(color: p.glassBorder, width: 1.0)),
          child: SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(18, 12, 18, 18),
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
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          seriesTitle,
                          style: Theme.of(ctx).textTheme.titleLarge?.copyWith(fontSize: 17.5),
                        ),
                      ),
                      SoftTap(
                        width: 36,
                        height: 36,
                        isCircle: true,
                        elevation: 0.4,
                        onTap: () {
                          app.togglePinSeries(seriesTitle);
                          (ctx as Element).markNeedsBuild();
                        },
                        child: Icon(
                          app.isSeriesPinned(seriesTitle)
                              ? Icons.push_pin_rounded
                              : Icons.push_pin_outlined,
                          size: 16,
                          color: app.isSeriesPinned(seriesTitle) ? p.accent : p.textMuted,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${items.length} tests in this series',
                    style: Theme.of(ctx).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 14),
                  Flexible(
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: items.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (_, i) => ExamPaperCard(test: items[i]),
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

  int _status = 0;
  void _reset() {
    _searchCtrl.clear();
    setState(() {
      _query = '';
      _selectedTier = '';
      _selectedSubExam = '';
      _filter = 0;
      _status = 0;
    });
  }

  void _filters(AppState app, List<String> stages) {
    final hi = app.isHindi;
    String tier = _selectedTier;
    int status = _status;
    final labels = hi
        ? ['सभी', 'बाकी', 'पूर्ण', 'मुफ़्त']
        : ['All', 'Unattempted', 'Completed', 'Free'];
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, refresh) => SafeArea(
          child: SoftSurface(
            padding: const EdgeInsets.all(24),
            borderRadius: 30,
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(hi ? 'फ़िल्टर' : 'Filter tests', style: Theme.of(ctx).textTheme.titleLarge),
                  if (stages.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    Text(hi ? 'चरण' : 'Stage', style: Theme.of(ctx).textTheme.titleMedium),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 10,
                      runSpacing: 12,
                      children: [
                        for (final st in ['', ...stages])
                          SoftChip(
                            label: st.isEmpty ? labels.first : st,
                            isActive: tier == st,
                            onTap: () => refresh(() => tier = st),
                          ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 18),
                  Text(hi ? 'स्थिति' : 'Status', style: Theme.of(ctx).textTheme.titleMedium),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 12,
                    children: [
                      for (final (i, label) in labels.indexed)
                        SoftChip(
                          label: label,
                          isActive: status == i,
                          onTap: () => refresh(() => status = i),
                        ),
                    ],
                  ),
                  const SizedBox(height: 22),
                  CatalogAction(
                    hi ? 'लागू करें' : 'Apply filters',
                    onTap: () {
                      Navigator.pop(ctx);
                      setState(() {
                        _selectedTier = tier;
                        _status = status;
                      });
                    },
                  ),
                  TextButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      _reset();
                    },
                    child: Text(hi ? 'सभी हटाएँ' : 'Reset filters'),
                  ),
                ],
              ),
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
    final hi = app.isHindi;
    final text = Theme.of(context).textTheme;
    final cohortTests = app.catalogTests.where((t) => t.examId == app.selectedExamId).toList();
    final tests = _filteredTests(cohortTests, app.selectedExamId)
        .where(
          (t) => switch (_status) {
            1 => app.latestAttemptFor(t.id) == null,
            2 => app.latestAttemptFor(t.id) != null,
            3 => !t.isPro,
            _ => true,
          },
        )
        .toList();
    final subExams = app.subExamsFor(app.selectedExamId);
    final stages = app.stagesFor(app.selectedExamId);
    final cohortAttempts = cohortTests
        .map((t) => app.latestAttemptFor(t.id))
        .whereType<TestAttempt>()
        .toList();
    final done = cohortAttempts.length;
    final avg = done == 0 ? 0.0 : cohortAttempts.fold<double>(0, (s, a) => s + a.accuracy) / done;
    final active = _status != 0 || _selectedTier.isNotEmpty;
    final saved = app.savedTestSession;
    final resume = cohortTests
        .where((t) => t.id == saved?['testId'] && !t.isLocked && (!t.isPro || app.hasPassPro))
        .firstOrNull;
    Widget tool(String label, IconData icon, VoidCallback tap) => Expanded(
      child: SoftTap(
        borderRadius: 24,
        elevation: 0.52,
        onTap: tap,
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 13),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 17, color: p.textPrimary),
            const SizedBox(width: 6),
            Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(label, style: text.titleMedium?.copyWith(fontSize: 13)),
              ),
            ),
          ],
        ),
      ),
    );
    return RefreshIndicator(
      onRefresh: () async {
        await app.syncFromServer();
      },
      child: ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      scrollCacheExtent: const ScrollCacheExtent.pixels(750),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 118),
      children: [
        CatalogHeader(
          app.layout.text('tabs','tests',AppStrings.of(hi).testsTitle),
          '${app.selectedExam.shortName}  ·  ${cohortTests.length} ${hi ? "टेस्ट" : "tests"}',
        ),
        const SizedBox(height: 20),
        ...layoutCards(context,app,'tests','top'),
        if (resume != null && saved != null) ...[
          SoftSurface(
            borderRadius: 26,
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(hi ? 'अधूरा टेस्ट' : 'IN PROGRESS', style: text.bodySmall),
                const SizedBox(height: 6),
                Text(resume.title, style: text.titleLarge),
                const SizedBox(height: 6),
                Text(
                  'Q${(saved["index"] ?? 0) + 1} / ${resume.questions.length}  ·  ${Duration(seconds: saved["remainingSeconds"] ?? 0).toString().split(".").first} ${hi ? "शेष" : "left"}',
                  style: text.bodySmall,
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: CatalogAction(
                        hi ? 'जारी रखें' : 'Resume test',
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute<void>(
                            builder: (_) => MockTestScreen(test: resume, resumeSession: saved),
                          ),
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: () async {
                        final discard = await showDialog<bool>(
                          context: context,
                          builder: (ctx) => AlertDialog(
                            title: Text(hi ? 'टेस्ट हटाएँ?' : 'Discard saved answers?'),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(ctx, false),
                                child: Text(hi ? 'रखें' : 'Keep'),
                              ),
                              TextButton(
                                onPressed: () => Navigator.pop(ctx, true),
                                child: Text(hi ? 'हटाएँ' : 'Discard'),
                              ),
                            ],
                          ),
                        );
                        if (discard == true) app.clearSavedTestProgress();
                      },
                      child: Text(hi ? 'हटाएँ' : 'Discard'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
        ],
        SoftSurface(
          borderRadius: 28,
          padding: const EdgeInsets.all(17),
          elevation: 0.75,
          child: Row(
            children: [
              SoftStatRing(
                progress: avg,
                label: done == 0 ? '—' : '${(100 * avg).round()}%',
                sublabel: hi ? 'सटीकता' : 'ACCURACY',
                size: 78,
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${app.selectedExam.shortName} ${hi ? "तैयारी" : "Readiness"}',
                      style: text.titleLarge,
                    ),
                    const SizedBox(height: 5),
                    Text(
                      hi
                          ? '$done / ${cohortTests.length} टेस्ट पूरे'
                          : '$done of ${cohortTests.length} tests completed',
                      style: text.bodySmall,
                    ),
                    const SizedBox(height: 12),
                    SoftProgressBar(value: cohortTests.isEmpty ? 0 : done / cohortTests.length),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 15),
        Row(
          children: [
            tool(
              hi ? 'OneAI मॉक टेस्ट' : 'OneAI Mock Test',
              Icons.auto_awesome_outlined,
              () => showAiMockGeneratorDialog(context),
            ),
            const SizedBox(width: 12),
            tool(
              app.hasPassPro ? 'Pass Pro Active' : 'Pass Pro ₹299',
              Icons.workspace_premium_outlined,
              () => _openPassProSheet(context),
            ),
          ],
        ),
        const SizedBox(height: 21),
        Row(
          children: [
            Expanded(
              child: CatalogSearch(
                controller: _searchCtrl,
                hint: hi ? 'टेस्ट या विषय खोजें' : 'Search tests or topics',
                onChanged: (v) => setState(() => _query = v),
              ),
            ),
            const SizedBox(width: 12),
            Semantics(
              button: true,
              label: hi ? 'फ़िल्टर' : 'Filter tests',
              child: SoftTap(
                isCircle: true,
                width: 46,
                height: 46,
                color: active ? p.accent : null,
                onTap: () => _filters(app, stages),
                child: Icon(
                  Icons.filter_list_rounded,
                  size: 21,
                  color: active ? p.onAccent : p.textPrimary,
                ),
              ),
            ),
          ],
        ),
        if (active)
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: _reset,
              icon: const Icon(Icons.close_rounded, size: 16),
              label: Text(
                [
                  _selectedTier,
                  if (_status > 0)
                    (hi
                        ? ['', 'बाकी', 'पूर्ण', 'मुफ़्त']
                        : ['', 'Unattempted', 'Completed', 'Free'])[_status],
                ].where((s) => s.isNotEmpty).join(' · '),
              ),
            ),
          ),
        const SizedBox(height: 14),

        if (subExams.length > 1) ...[
          SizedBox(
            height: 42,
            child: ListView(
              scrollDirection: Axis.horizontal,
              clipBehavior: Clip.hardEdge,
              children: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: SoftChip(
                    label: 'All ${app.selectedExam.shortName}',
                    isActive: _selectedSubExam.isEmpty,
                    onTap: () => setState(() => _selectedSubExam = ''),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  ),
                ),
                ...subExams.map(
                  (sub) => Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: SoftChip(
                      label: sub,
                      isActive: _selectedSubExam == sub,
                      accent: _selectedSubExam == sub,
                      onTap: () =>
                          setState(() => _selectedSubExam = _selectedSubExam == sub ? '' : sub),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
        ],

        SoftSegmentedControl(
          labels: hi
              ? const ['सभी', 'लाइव', 'मॉक', 'अभ्यास', 'PYQ']
              : const ['All', 'Live', 'Mocks', 'Drill', 'PYQ'],
          selectedIndex: _filter,
          fontSize: 12,
          onChanged: (i) => setState(() => _filter = i),
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: Text(
                hi
                    ? '${tests.length} टेस्ट'
                    : 'Showing ${tests.length} test${tests.length == 1 ? "" : "s"}',
                style: text.titleMedium,
              ),
            ),
            SoftChip(
              label: _viewMode == 1 ? (hi ? 'सूची' : 'List') : (hi ? 'फ़ोल्डर' : 'Folders'),
              icon: _viewMode == 1 ? Icons.list_rounded : Icons.folder_open_rounded,
              onTap: () => setState(() => _viewMode = 1 - _viewMode),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (tests.isEmpty)
          SoftSurface(
            borderRadius: 26,
            padding: const EdgeInsets.all(22),
            child: Column(
              children: [
                Text(
                  hi ? 'कोई टेस्ट नहीं मिला' : 'No matching tests found',
                  style: text.titleMedium,
                ),
                const SizedBox(height: 14),
                CatalogAction(hi ? 'फ़िल्टर हटाएँ' : 'Reset filters', onTap: _reset),
              ],
            ),
          )
        else if (_viewMode == 1) ...[
          Builder(
            builder: (_) {
              final groups = <String, List<MockTest>>{};
              for (final t in tests) {
                final key = t.effectiveSeriesTitle;
                groups.putIfAbsent(key, () => []).add(t);
              }
              final entries = groups.entries.toList()
                ..sort((a, b) {
                  final ap = app.isSeriesPinned(a.key) ? 0 : 1;
                  final bp = app.isSeriesPinned(b.key) ? 0 : 1;
                  if (ap != bp) return ap.compareTo(bp);
                  return b.value.length.compareTo(a.value.length);
                });
              return Column(
                children: entries.map((entry) {
                  final doneCount = entry.value
                      .where((t) => app.latestAttemptFor(t.id) != null)
                      .length;
                  final pinned = app.isSeriesPinned(entry.key);
                  final progress = entry.value.isEmpty ? 0.0 : doneCount / entry.value.length;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: SoftTap(
                      borderRadius: 26,
                      elevation: 0.85,
                      padding: const EdgeInsets.all(18),
                      onTap: () => _openSeriesSheet(context, entry.key, entry.value),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              SoftRecessed(
                                width: 42,
                                height: 42,
                                borderRadius: 14,
                                depth: 0.55,
                                child: Icon(Icons.folder_copy_outlined, size: 19, color: p.accent),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      entry.key,
                                      style: Theme.of(
                                        context,
                                      ).textTheme.titleMedium?.copyWith(fontSize: 15),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${entry.value.length} test${entry.value.length == 1 ? '' : 's'} · $doneCount completed',
                                      style: TextStyle(fontSize: 11.5, color: p.textMuted),
                                    ),
                                  ],
                                ),
                              ),
                              GestureDetector(
                                onTap: () => app.togglePinSeries(entry.key),
                                child: Padding(
                                  padding: const EdgeInsets.all(6),
                                  child: Icon(
                                    pinned ? Icons.push_pin_rounded : Icons.push_pin_outlined,
                                    size: 18,
                                    color: pinned ? p.accent : p.textMuted,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          SoftProgressBar(value: progress.clamp(0.06, 1.0), height: 6),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
        ] else
          ...tests.map(
            (test) => Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: ExamPaperCard(test: test),
            ),
          ),
        if (cohortAttempts.isNotEmpty) _WeakAreaCard(app: app, allTests: cohortTests),
        ...layoutCards(context,app,'tests','end'),
      ],
      ),
    );
  }
}

class ExamPaperCard extends StatelessWidget {
  const ExamPaperCard({super.key, required this.test});

  final MockTest test;

  String _formatCountdown(DateTime unlockAt) {
    final diff = unlockAt.difference(DateTime.now());
    if (diff.isNegative) return 'Unlocked';
    if (diff.inDays > 0) return 'Starts in ${diff.inDays}d ${diff.inHours % 24}h';
    if (diff.inHours > 0) return 'Starts in ${diff.inHours}h ${diff.inMinutes % 60}m';
    return 'Starts in ${diff.inMinutes.clamp(1, 59)}m';
  }

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final p = SoftPalette.of(context);
    final hi = app.isHindi;
    final attempt = app.latestAttemptFor(test.id);
    final pro = test.isPro && !app.hasPassPro;
    final saved = app.savedTestSession;
    final resume = saved?['testId'] == test.id;
    final text = Theme.of(context).textTheme;
    final type = switch (test.category) {
      TestCategory.live => 'Live',
      TestCategory.sectional => hi ? 'अभ्यास' : 'Drill',
      TestCategory.fullMock => hi ? 'मॉक' : 'Full mock',
      TestCategory.pyq => 'PYQ',
    };
    final meta = [type, test.subExam, test.tier].where((s) => s.isNotEmpty).join('  ·  ');
    void open() {
      FocusScope.of(context).unfocus();
      if (test.isLocked) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_formatCountdown(test.unlockAt!))));
      } else if (pro) {
        _openPassProSheet(context);
      } else {
        Navigator.push(
          context,
          MaterialPageRoute<void>(
            builder: (_) => resume
                ? MockTestScreen(test: test, resumeSession: saved)
                : TestBriefingScreen(test: test),
          ),
        );
      }
    }

    final action = test.isLocked
        ? _formatCountdown(test.unlockAt!)
        : pro
        ? (hi ? 'अनलॉक' : 'Unlock')
        : resume
        ? (hi ? 'जारी रखें' : 'Resume')
        : attempt != null
        ? (hi ? 'दोबारा दें' : 'Retry')
        : (hi ? 'विवरण देखें' : 'View details');
    return SoftTap(
      borderRadius: 27,
      elevation: 0.8,
      padding: const EdgeInsets.all(19),
      onTap: open,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  meta.toUpperCase(),
                  style: TextStyle(
                    fontSize: 11,
                    letterSpacing: 0.75,
                    fontWeight: FontWeight.w800,
                    color: p.textSecondary,
                  ),
                ),
              ),
              const SizedBox(width: 7),
              SoftChip(
                label: test.isPro ? 'Pass Pro' : (hi ? 'मुफ़्त' : 'Free'),
                icon: pro ? Icons.lock_outline_rounded : null,
                padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
              ),
            ],
          ),
          const SizedBox(height: 9),
          Text(test.title, style: text.titleLarge),
          const SizedBox(height: 6),
          Text(
            test.description.isEmpty ? test.syllabusTag : test.description,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: text.bodySmall,
          ),
          const SizedBox(height: 15),
          Wrap(
            spacing: 15,
            runSpacing: 8,
            children: [
              for (final item in [
                (Icons.assignment_outlined, '${test.questions.length} ${hi ? "प्रश्न" : "Qs"}'),
                (Icons.timer_outlined, '${test.durationMinutes} min'),
                (Icons.outlined_flag_rounded, '${test.totalMarks} ${hi ? "अंक" : "marks"}'),
                if (test.template.isNotEmpty && test.template != 'Standard')
                  (Icons.layers_outlined, test.template),
                if (test.language.isNotEmpty)
                  (Icons.translate_rounded, test.language),
              ])
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(item.$1, size: 16, color: p.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      item.$2,
                      style: text.bodySmall?.copyWith(fontSize: 12.5, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
            ],
          ),
          const SizedBox(height: 15),
          Divider(height: 1, color: p.divider),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: attempt == null
                    ? Text(
                        test.difficulty,
                        style: text.bodySmall?.copyWith(fontWeight: FontWeight.w600),
                      )
                    : GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute<void>(
                            builder: (_) => TestResultScreen(test: test, attempt: attempt),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${formatMarks(attempt.score)} / ${formatMarks(attempt.totalMarks)}',
                              style: text.titleMedium,
                            ),
                            Text(
                              hi ? 'विश्लेषण' : 'Analysis',
                              style: text.bodySmall?.copyWith(decoration: TextDecoration.underline),
                            ),
                          ],
                        ),
                      ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 2,
                child: Align(
                  alignment: Alignment.centerRight,
                  child: CatalogAction(
                    action,
                    icon: test.isLocked
                        ? Icons.schedule_rounded
                        : pro
                        ? Icons.lock_outline_rounded
                        : Icons.arrow_forward_rounded,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

void _openPassProSheet(BuildContext context) {
  final p = SoftPalette.of(context);
  final app = AppStateScope.of(context);
  showDialog<void>(
    context: context,
    barrierColor: Colors.black.withValues(alpha: p.isDark ? 0.56 : 0.30),
    builder: (_) => _PassProDialog(palette: p, app: app),
  );
}

class _PassProDialog extends StatefulWidget {
  const _PassProDialog({required this.palette, required this.app});
  final SoftPalette palette;
  final AppState app;

  @override
  State<_PassProDialog> createState() => _PassProDialogState();
}

class _PassProDialogState extends State<_PassProDialog> {
  final _couponCtrl = TextEditingController();
  bool _discount = false;

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    final app = widget.app;
    return Dialog(
      backgroundColor: Colors.transparent,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 400),
        child: SoftGlass(
          borderRadius: 30,
          blurSigma: 28,
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.workspace_premium_rounded, size: 38, color: p.warning),
              const SizedBox(height: 8),
              Text('PaperOne Pass Pro', style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 4),
              Text(
                'Unlock 500+ All-India Mocks, PYQs, Mistake Notebook & OneAI.',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 14),
              SoftPillInput(
                label: 'Coupon Code (Try: SOFT50)',
                icon: Icons.confirmation_number_outlined,
                controller: _couponCtrl,
                onChanged: (v) => setState(() => _discount = v.trim().toUpperCase() == 'SOFT50'),
              ),
              const SizedBox(height: 14),
              Text(
                _discount ? '₹149 / year (50% OFF applied!)' : '₹299 / year',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: _discount ? p.success : p.textPrimary,
                ),
              ),
              const SizedBox(height: 16),
              GestureDetector(
                onTap: () {
                  final messenger = ScaffoldMessenger.of(context);
                  final alreadyActive = app.hasPassPro;
                  if (!alreadyActive) {
                    app.activatePassPro();
                  }
                  Navigator.pop(context);
                  if (!alreadyActive) {
                    messenger.showSnackBar(
                      const SnackBar(
                        content: Text('PaperOne Pass Pro activated (demo)!'),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  }
                },
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  decoration: BoxDecoration(
                    color: app.hasPassPro ? p.success : p.accent,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Center(
                    child: Text(
                      app.hasPassPro ? 'Active ✓' : 'Activate Demo Pass →',
                      style: TextStyle(color: p.onAccent, fontWeight: FontWeight.w800),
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

class _AiMockGeneratorDialog extends StatefulWidget {
  const _AiMockGeneratorDialog({required this.palette, required this.app});
  final SoftPalette palette;
  final AppState app;

  @override
  State<_AiMockGeneratorDialog> createState() => _AiMockGeneratorDialogState();
}

class _AiMockGeneratorDialogState extends State<_AiMockGeneratorDialog> {
  final _topicCtrl = TextEditingController(text: 'Electrostatics');
  int _count = 4;
  String _difficulty = 'Moderate';
  bool _generating = false;
  String? _error;

  @override
  void dispose() {
    _topicCtrl.dispose();
    super.dispose();
  }

  Future<void> _generate() async {
    final topic = _topicCtrl.text.trim();
    if (topic.isEmpty || _generating) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _generating = true;
      _error = null;
    });
    final res = await widget.app.generateAiMockTest(
      topic: topic,
      count: _count,
      difficulty: _difficulty,
    );
    if (!mounted) return;
    if (res.test != null) {
      Navigator.pop(context);
      Navigator.push(
        context,
        MaterialPageRoute<void>(builder: (_) => TestBriefingScreen(test: res.test!)),
      );
    } else {
      setState(() {
        _generating = false;
        _error = res.error ?? 'Could not generate test.';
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
                    child: Text('OneAI Mock Generator', style: Theme.of(context).textTheme.titleLarge),
                  ),
                  GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Icon(Icons.close_rounded, color: p.textPrimary),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'Enter any topic — OneAI builds a live CBT mock.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 14),
              SoftPillInput(
                label: 'Topic',
                icon: Icons.psychology_outlined,
                controller: _topicCtrl,
                hintText: 'e.g. Thermodynamics, Optics, Polity',
                onSubmitted: (_) => _generate(),
              ),
              const SizedBox(height: 12),
              SoftSegmentedControl(
                labels: const ['Easy', 'Moderate', 'Hard'],
                selectedIndex: _difficulty == 'Easy' ? 0 : (_difficulty == 'Moderate' ? 1 : 2),
                fontSize: 12,
                height: 38,
                onChanged: (i) =>
                    setState(() => _difficulty = i == 0 ? 'Easy' : (i == 1 ? 'Moderate' : 'Hard')),
              ),
              const SizedBox(height: 12),
              SoftSegmentedControl(
                labels: const ['3 Qs', '4 Qs', '6 Qs'],
                selectedIndex: _count == 3 ? 0 : (_count == 4 ? 1 : 2),
                fontSize: 12,
                height: 38,
                onChanged: (i) => setState(() => _count = i == 0 ? 3 : (i == 1 ? 4 : 6)),
              ),
              if (_error != null) ...[
                const SizedBox(height: 10),
                Text(
                  _error!,
                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: p.accent),
                ),
              ],
              const SizedBox(height: 16),
              GestureDetector(
                onTap: _generating ? null : _generate,
                child: Container(
                  width: double.infinity,
                  height: 48,
                  decoration: BoxDecoration(
                    color: p.accent,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Center(
                    child: _generating
                        ? SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2.3, color: p.onAccent),
                          )
                        : Text(
                            'Generate & Start →',
                            style: TextStyle(
                              color: p.onAccent,
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                            ),
                          ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Center(
                child: GestureDetector(
                  onTap: () {
                    final nav = Navigator.of(context);
                    final hostContext = nav.context;
                    nav.pop();
                    Future<void>.delayed(const Duration(milliseconds: 100), () {
                      if (hostContext.mounted) showCustomTestBuilder(hostContext);
                    });
                  },
                  child: Text(
                    'Or build offline custom drill →',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: p.textSecondary,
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

class _WeakAreaCard extends StatelessWidget {
  const _WeakAreaCard({required this.app, required this.allTests});
  final AppState app;
  final List<MockTest> allTests;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final bySubject = <String, ({int right, int total})>{};
    for (final a in app.attempts) {
      final t = allTests.cast<MockTest?>().firstWhere((x) => x?.id == a.testId, orElse: () => null);
      if (t == null) continue;
      for (var i = 0; i < t.questions.length; i++) {
        final q = t.questions[i];
        final cur = bySubject[q.subject] ?? (right: 0, total: 0);
        final grade = a.gradeAt(q, i);
        if (grade.status == AnswerStatus.unavailable) continue;
        final ok = grade.credited;
        bySubject[q.subject] = (right: cur.right + (ok ? 1 : 0), total: cur.total + 1);
      }
    }
    if (bySubject.isEmpty) return const SizedBox.shrink();
    final rows = bySubject.entries.toList()
      ..sort((a, b) => (a.value.right / a.value.total).compareTo(b.value.right / b.value.total));
    final weak = rows.first;
    final weakPct = ((weak.value.right / weak.value.total) * 100).round();

    return SoftSurface(
      borderRadius: 24,
      elevation: 0.72,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.radar_rounded, size: 17, color: p.accent),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  'Topic Accuracy Radar',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(fontSize: 14),
                ),
              ),
              SoftChip(
                label: 'Focus: ${weak.key} ($weakPct%)',
                accent: weakPct < 60,
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ...rows.take(4).map((e) {
            final ratio = e.value.right / e.value.total;
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  SizedBox(
                    width: 82,
                    child: Text(
                      e.key,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: p.textSecondary,
                      ),
                    ),
                  ),
                  Expanded(
                    child: SoftProgressBar(
                      value: ratio.clamp(0.06, 1.0),
                      height: 6,
                      color: ratio >= 0.7 ? p.success : p.accent,
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 34,
                    child: Text(
                      '${(ratio * 100).round()}%',
                      textAlign: TextAlign.right,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: p.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}

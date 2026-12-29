import '../services/paper_media.dart';
import 'package:material_ui/material_ui.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/study_catalog.dart';
import 'mock_test_screen.dart';

class TestBriefingScreen extends StatefulWidget {
  const TestBriefingScreen({super.key, required this.test});
  final MockTest test;

  @override
  State<TestBriefingScreen> createState() => _TestBriefingScreenState();
}

class _TestBriefingScreenState extends State<TestBriefingScreen> {
  bool _agreed = false;
  bool _saving = false;
  int _done = 0, _failed = 0;
  Future<void> _download(AppState app) async {
    if (_saving) return;
    setState(() {
      _saving = true;
      _done = 0;
      _failed = 0;
    });
    final failures = await PaperMedia.store(widget.test, (done, failed) {
      if (mounted) {
        setState(() {
          _done = done;
          _failed = failed;
        });
      }
    });
    if (!mounted) return;
    if (failures == 0) app.keepOffline(widget.test);
    setState(() => _saving = false);
  }

  bool _practice = false;
  bool _timer = false, _penalty = false, _sections = false;
  @override
  void initState() {
    super.initState();
    _practice =
        widget.test.id.startsWith('mistakes-') ||
        widget.test.id.startsWith('ai-test-') ||
        widget.test.id.startsWith('gen-');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context).textTheme;
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final t = widget.test;
    final attempt = app.latestAttemptFor(t.id);
    final mediaCount = PaperMedia.urls(t).length;
    final offline = app.downloaded(t);
    final restricted =
        t.isLocked || t.isPro && !app.hasPassPro || t.questions.isEmpty;
    final subjects = <String, List<Question>>{};
    final schemes = <(double, double)>{};
    for (final q in t.questions) {
      subjects.putIfAbsent(q.subject, () => []).add(q);
      schemes.add((q.marks, _practice && !_penalty ? 0.0 : q.negativeMarks));
    }
    final limits = t.timers(practice: _practice);
    final hasSections =
        subjects.keys.where((s) => limits?.containsKey(s) ?? false).length > 1;
    final timed = hasSections && (!_practice || _sections && _timer);
    final meta = [
      t.examId.toUpperCase(),
      t.subExam,
      t.tier,
    ].where((s) => s.isNotEmpty).join('  ·  ');
    final info = [
      t.yearTag,
      t.shiftTag,
      if (t.template.isNotEmpty && t.template != 'Standard') t.template,
      if (t.language.isNotEmpty) t.language,
      if (t.mode.isNotEmpty && t.mode != 'ONLINE') t.mode,
      t.difficulty,
    ].where((s) => s.isNotEmpty).join('  ·  ');
    Widget rule(IconData icon, String label) => Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: p.textSecondary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(label, style: theme.bodySmall?.copyWith(height: 1.46)),
          ),
        ],
      ),
    );
    Widget section(String title, List<Widget> children) => SoftSurface(
      borderRadius: 26,
      elevation: 0.72,
      padding: const EdgeInsets.all(19),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: theme.titleLarge?.copyWith(fontSize: 18)),
          ...children,
        ],
      ),
    );
    Widget row(
      String subject,
      String count,
      String marks, {
      String? detail,
      bool header = false,
    }) {
      final style = header
          ? theme.bodySmall?.copyWith(fontSize: 12)
          : theme.titleMedium?.copyWith(fontSize: 14);
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(
          children: [
            Expanded(
              flex: 5,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(subject, style: style),
                  if (detail != null && detail.isNotEmpty)
                    Text(
                      detail,
                      style: theme.bodySmall?.copyWith(fontSize: 11.5),
                    ),
                ],
              ),
            ),
            Expanded(
              flex: 3,
              child: Text(count, style: style, textAlign: TextAlign.center),
            ),
            Expanded(
              flex: 3,
              child: Text(marks, style: style, textAlign: TextAlign.right),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      backgroundColor: p.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 10, 18, 8),
                  child: Row(
                    children: [
                      Semantics(
                        label: 'Back',
                        button: true,
                        child: SoftTap(
                          width: 44,
                          height: 44,
                          isCircle: true,
                          elevation: 0.55,
                          onTap: () => Navigator.pop(context),
                          child: Icon(
                            Icons.arrow_back_rounded,
                            size: 20,
                            color: p.textPrimary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Text(
                          hi ? 'परीक्षा विवरण' : 'Exam details',
                          style: theme.titleLarge,
                        ),
                      ),
                      SoftThemeToggle(
                        isDark: app.isDark,
                        onChanged: app.toggleTheme,
                        width: 52,
                        height: 28,
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(18, 12, 18, 20),
                    children: [
                      SoftSurface(
                        borderRadius: 30,
                        padding: const EdgeInsets.all(9),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            CatalogCover(
                              caption: meta,
                              title: t.title,
                              subtitle: info,
                              variant: 2,
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                vertical: 18,
                                horizontal: 6,
                              ),
                              child: StudyMetrics([
                                (
                                  '${t.questions.length}',
                                  hi ? 'प्रश्न' : 'Questions',
                                ),
                                (
                                  _practice && !_timer
                                      ? '∞'
                                      : '${t.durationMinutes} min',
                                  hi ? 'समय' : 'Duration',
                                ),
                                ('${t.totalMarks}', hi ? 'अंक' : 'Marks'),
                              ]),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 18),
                      if (attempt != null) ...[
                        section(hi ? 'पिछला स्कोर' : 'Last score', [
                          Text(
                            '${formatMarks(attempt.score)} / ${formatMarks(attempt.totalMarks)}',
                            style: theme.headlineSmall?.copyWith(color: p.accent),
                          ),
                        ]),
                        const SizedBox(height: 18),
                      ],
                      if (t.description.isNotEmpty) ...[
                        section(hi ? 'परीक्षा के बारे में' : 'About this test', [
                          const SizedBox(height: 10),
                          Text(
                            t.description,
                            style: theme.bodyMedium?.copyWith(
                              height: 1.5,
                              color: p.textSecondary,
                            ),
                          ),
                        ]),
                        const SizedBox(height: 18),
                      ],
                      if (!restricted &&
                          (mediaCount > 0 ||
                              t.isCustom && !t.id.startsWith('milestone-')))
                        Padding(
                          padding: const EdgeInsets.only(bottom: 14),
                          child: Column(
                            children: [
                              TextButton.icon(
                                onPressed: offline || _saving
                                    ? null
                                    : () => _download(app),
                                icon: Icon(
                                  offline
                                      ? Icons.offline_pin_outlined
                                      : Icons.download_outlined,
                                ),
                                label: Text(
                                  offline
                                      ? 'Saved offline'
                                      : _saving
                                      ? 'Saving images · $_done / $mediaCount'
                                      : _failed > 0
                                      ? 'Retry · $_failed images unavailable'
                                      : 'Save paper & solutions offline',
                                ),
                              ),
                              if (_saving)
                                LinearProgressIndicator(
                                  value: mediaCount == 0
                                      ? null
                                      : _done / mediaCount,
                                ),
                            ],
                          ),
                        ),
                      section('${t.simulator}  ·  ${hi ? "मोड चुनें" : "Choose mode"}', [
                        const SizedBox(height: 12),
                        SoftSegmentedControl(
                          labels: hi
                              ? ['परीक्षा', 'अभ्यास']
                              : ['Real Exam', 'Practice'],
                          selectedIndex: _practice ? 1 : 0,
                          onChanged: (i) => setState(() {
                            _practice = i == 1;
                            _agreed = false;
                          }),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _practice
                              ? (hi
                                    ? 'विराम, हल, रफ शीट और OneAI सहायता उपलब्ध हैं।'
                                    : 'Pause, check solutions, use scratch paper or ask for a hint. Practice scores stay private.')
                              : (hi
                                    ? 'टाइमर नहीं रुकेगा। समय खत्म होने पर टेस्ट जमा होगा।'
                                    : 'The clock keeps running even if you leave. No pause or hints. Auto-submit at zero.'),
                          style: theme.bodySmall,
                        ),
                        if (_practice) ...[
                          SwitchListTile.adaptive(
                            contentPadding: EdgeInsets.zero,
                            title: Text(hi ? 'टाइमर' : 'Countdown'),
                            value: _timer,
                            onChanged: (v) => setState(() => _timer = v),
                          ),
                          SwitchListTile.adaptive(
                            contentPadding: EdgeInsets.zero,
                            title: Text(
                              hi ? 'ऋणात्मक अंक' : 'Negative marking',
                            ),
                            value: _penalty,
                            onChanged: (v) => setState(() => _penalty = v),
                          ),
                          if (hasSections && _timer)
                            SwitchListTile.adaptive(
                              contentPadding: EdgeInsets.zero,
                              title: Text(
                                hi ? 'विषय समय सीमा' : 'Section timers',
                              ),
                              value: _sections,
                              onChanged: (v) => setState(() => _sections = v),
                            ),
                        ],
                        if (t.omr)
                          rule(
                            Icons.radio_button_checked,
                            _practice
                                ? (hi
                                      ? 'उत्तर बदल सकते हैं।'
                                      : 'Tap a filled OMR bubble to clear it.')
                                : (hi
                                      ? 'पुष्टि के बाद गोला नहीं बदल सकते।'
                                      : 'Confirm each OMR bubble before filling. Confirmed answers are permanent.'),
                          ),
                        if (!_practice &&
                            timed &&
                            (t.banking || t.examId == 'ssc'))
                          rule(
                            Icons.lock_outline,
                            hi
                                ? 'अगला भाग समय पूरा होने पर खुलेगा।'
                                : 'Sections unlock in order as each timer expires.',
                          ),
                      ]),
                      const SizedBox(height: 18),
                      section(hi ? 'विषयवार विवरण' : 'Paper pattern', [
                        if (t.pattern case final ref?)
                          rule(
                            Icons.info_outline,
                            [
                              if (ref.count != t.questions.length ||
                                  ref.minutes != t.durationMinutes)
                                hi
                                    ? 'अभ्यास पेपर · नीचे इस टेस्ट के नियम हैं।'
                                    : 'Custom paper · This test uses the settings below.',
                              '${ref.name} · ${ref.count} ${hi ? "प्रश्न" : "Qs"} · ${ref.minutes} min',
                              if (ref.perSection != null)
                                '${ref.perSection} min / ${hi ? "भाग" : "section"}',
                            ].join('  ·  '),
                          ),
                        const SizedBox(height: 5),
                        row(
                          hi ? 'विषय' : 'Subject',
                          hi ? 'प्रश्न' : 'Qs',
                          hi ? 'अंक' : 'Marks',
                          header: true,
                        ),
                        for (final entry in subjects.entries) ...[
                          Divider(height: 1, color: p.divider),
                          row(
                            t.optionalSections.contains(entry.key)
                                ? '${entry.key} (${hi ? "वैकल्पिक" : "Optional"})'
                                : entry.key,
                            '${entry.value.length}',
                            formatMarks(
                              entry.value.fold<double>(
                                0,
                                (s, q) => s + q.marks,
                              ),
                            ),
                            detail: [
                              ...entry.value
                                  .map((q) => q.chapter.trim())
                                  .where((chapter) => chapter.isNotEmpty)
                                  .toSet(),
                              if (timed && limits?[entry.key] != null)
                                '${limits![entry.key]} min',
                              if (t.subjectCutoffs?[entry.key] != null)
                                '${hi ? "कटऑफ" : "Cutoff"} ${formatMarks(t.subjectCutoffs![entry.key]!)}',
                            ].join(' · '),
                          ),
                        ],
                        if (timed)
                          Text(
                            hi
                                ? 'कुल समय समाप्त होने पर टेस्ट जमा हो जाएगा।'
                                : 'The overall timer takes priority over section limits.',
                            style: theme.bodySmall,
                          ),
                      ]),
                      const SizedBox(height: 18),
                      if (t.syllabus.isNotEmpty) ...[
                        section(hi ? 'सिलेबस' : 'Syllabus', [
                          const SizedBox(height: 8),
                          Text(
                            t.syllabus,
                            style: theme.bodySmall?.copyWith(height: 1.5),
                          ),
                        ]),
                        const SizedBox(height: 18),
                      ],
                      section(hi ? 'अंक योजना' : 'Marking scheme', [
                        for (final scheme in schemes) ...[
                          const SizedBox(height: 14),
                          if (schemes.length > 1)
                            Text(
                              t.questions.indexed
                                  .where(
                                    (e) =>
                                        e.$2.marks == scheme.$1 &&
                                        e.$2.negativeMarks == scheme.$2,
                                  )
                                  .map((e) => 'Q${e.$1 + 1}')
                                  .join(', '),
                              style: theme.bodySmall,
                            ),
                          StudyMetrics([
                            (
                              '+${formatMarks(scheme.$1)}',
                              hi ? 'सही' : 'Correct',
                            ),
                            (
                              scheme.$2 == 0
                                  ? '0'
                                  : '−${formatMarks(scheme.$2)}',
                              hi ? 'गलत' : 'Wrong',
                            ),
                            ('0', hi ? 'छोड़ा' : 'Skipped'),
                          ]),
                        ],
                        if (t.questions.any(
                          (q) => q.type == QuestionType.multiCorrect,
                        ))
                          rule(
                            Icons.checklist_rounded,
                            hi
                                ? 'एक से अधिक सही विकल्प वाले प्रश्नों में सिर्फ़ सही विकल्प चुनने पर आंशिक अंक मिल सकते हैं।'
                                : 'Multi-select questions award partial credit for a correct subset with no wrong picks.',
                          ),
                      ]),
                      const SizedBox(height: 18),
                      section(hi ? 'परीक्षा के नियम' : 'Exam rules', [
                        rule(
                          Icons.grid_view_rounded,
                          !_practice && !t.omr
                              ? (hi
                                    ? 'उत्तर दर्ज करने के लिए सहेजें या समीक्षा और आगे दबाएँ। समय खत्म होने पर केवल सहेजे गए उत्तर गिने जाएंगे।'
                                    : 'Use Save & Next or Mark for Review & Next. Only saved answers count at timeout.')
                              : hi
                              ? 'प्रश्न संख्या से किसी भी खुले प्रश्न पर जाएँ। उत्तर अपने आप सहेजे जाते हैं।'
                              : 'Tap a question number to jump to it. Your answers save automatically.',
                        ),
                        rule(
                          Icons.flag_outlined,
                          hi
                              ? 'समीक्षा के लिए रखे गए उत्तर भी गिने जाते हैं। उत्तर हटाने के लिए “उत्तर हटाएँ” दबाएँ।'
                              : 'Marked answers still count. Use Clear Response to remove an answer.',
                        ),
                        if (t.questions.any(
                          (q) =>
                              q.imageBytes != null ||
                              (q.imageUrl?.isNotEmpty ?? false),
                        ))
                          rule(
                            Icons.zoom_in_rounded,
                            hi
                                ? 'प्रश्न के चित्र पर टैप करें और दो उँगलियों से ज़ूम करें।'
                                : 'Tap a question image, then pinch to zoom.',
                          ),
                        rule(
                          Icons.fullscreen_rounded,
                          hi
                              ? 'टेस्ट फ़ुल स्क्रीन में खुलेगा।'
                              : 'The test opens in fullscreen.',
                        ),
                        if (!_practice)
                          rule(
                            Icons.shield_outlined,
                            hi
                                ? 'ऐप छोड़ने पर चेतावनी मिलेगी। तीन चेतावनियों पर टेस्ट जमा हो जाएगा।'
                                : 'Leaving the app triggers a warning. Three warnings submit the test automatically.',
                          ),
                        rule(
                          Icons.visibility_outlined,
                          hi
                              ? 'प्रश्नों पर आपका ईमेल दिखेगा। स्क्रीनशॉट या रिकॉर्डिंग न लें।'
                              : 'Your email appears on the paper. Do not take screenshots or record the exam.',
                        ),
                      ]),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.fromLTRB(18, 2, 18, 12),
                  decoration: BoxDecoration(
                    border: Border(top: BorderSide(color: p.divider)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (!restricted)
                        Semantics(
                          checked: _agreed,
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () => setState(() => _agreed = !_agreed),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 13),
                              child: Row(
                                children: [
                                  Container(
                                    width: 23,
                                    height: 23,
                                    decoration: BoxDecoration(
                                      color: _agreed ? p.accent : p.recessed,
                                      borderRadius: BorderRadius.circular(7),
                                      border: Border.all(
                                        color: _agreed ? p.accent : p.textMuted,
                                      ),
                                    ),
                                    child: _agreed
                                        ? Icon(
                                            Icons.check_rounded,
                                            color: p.onAccent,
                                            size: 17,
                                          )
                                        : null,
                                  ),
                                  const SizedBox(width: 11),
                                  Expanded(
                                    child: Text(
                                      hi
                                          ? 'मैं परीक्षा के नियमों से सहमत हूँ'
                                          : 'I agree to the exam rules',
                                      style: theme.bodyMedium,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        )
                      else
                        const SizedBox(height: 12),
                      CatalogAction(
                        restricted
                            ? (hi ? 'अभी उपलब्ध नहीं' : 'Currently unavailable')
                            : (hi
                                  ? 'परीक्षा शुरू करें'
                                  : (_practice
                                        ? 'Start practice'
                                        : 'Start exam')),
                        enabled: _agreed && !restricted && !_saving,
                        onTap: () async {
                          if (!_agreed || restricted) return;
                          if (app.savedTestSession != null) {
                            final replace = await showDialog<bool>(
                              context: context,
                              builder: (ctx) => AlertDialog(
                                title: Text(
                                  hi
                                      ? 'पिछला प्रयास हटाएँ?'
                                      : 'Replace saved attempt?',
                                ),
                                content: Text(
                                  hi
                                      ? 'नया टेस्ट शुरू करने पर पिछली प्रगति हट जाएगी।'
                                      : 'Starting this test replaces the unfinished attempt saved on this device.',
                                ),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx, false),
                                    child: Text(
                                      hi ? 'रद्द करें' : 'Keep saved attempt',
                                    ),
                                  ),
                                  FilledButton(
                                    onPressed: () => Navigator.pop(ctx, true),
                                    child: Text(
                                      hi
                                          ? 'नया शुरू करें'
                                          : 'Start new attempt',
                                    ),
                                  ),
                                ],
                              ),
                            );
                            if (!context.mounted || replace != true) return;
                          }
                          if (!app.allTests.any((paper) => paper.id == t.id)) {
                            app.addCustomTest(t);
                          }
                          Navigator.pushReplacement(
                            context,
                            MaterialPageRoute<void>(
                              builder: (_) => MockTestScreen(
                                test: t,
                                practice: _practice,
                                timed: !_practice || _timer,
                                negative: !_practice || _penalty,
                                sectionTimers: !_practice || _sections,
                              ),
                            ),
                          );
                        },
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

import 'admin_pdf_screen.dart';
import '../widgets/paperone_mark.dart';
import 'package:material_ui/material_ui.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import 'mock_test_screen.dart';

/// Soft Neumorphic PaperAdmin for bulk-importing mock tests from ZIP (question/option
/// photos + answer key) or Excel/CSV, reviewing & selecting A/B/C/D answers,
/// and publishing directly into the live Test Series catalog.
class AdminStudioScreen extends StatefulWidget {
  const AdminStudioScreen({super.key,required this.pin});
  final String pin;

  @override
  State<AdminStudioScreen> createState() => _AdminStudioScreenState();
}

class _DraftQuestion {
  _DraftQuestion({
    required this.subject,
    required this.text,
    required this.options,
    required this.correctIndex,
    required this.explanation,
    this.imageHint,
  });

  String subject;
  String text;
  List<String> options;
  int correctIndex;
  String explanation;
  String? imageHint;
}

class _AdminStudioScreenState extends State<AdminStudioScreen> {
  int _tab = 0; // 0 Import, 1 Review & Publish, 2 Manage Tests
  final _titleCtrl = TextEditingController(text: 'Custom Mock Test #01');
  final _descriptionCtrl = TextEditingController();
  final _csvCtrl = TextEditingController();
  final _durCtrl = TextEditingController(text: '15');
  final _subExamCtrl = TextEditingController();
  final _tierCtrl = TextEditingController();
  final _seriesCtrl = TextEditingController();
  final _yearCtrl = TextEditingController(text: '2026');
  final _shiftCtrl = TextEditingController();
  final _manageCtrl = TextEditingController();
  String _manageQuery = '';
  String _examId = 'ssc';
  String _difficulty = 'Moderate';
  bool _isPro = false;
  TestCategory _category = TestCategory.fullMock;
  final List<_DraftQuestion> _drafts = [];

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descriptionCtrl.dispose();
    _csvCtrl.dispose();
    _durCtrl.dispose();
    _subExamCtrl.dispose();
    _tierCtrl.dispose();
    _seriesCtrl.dispose();
    _yearCtrl.dispose();
    _shiftCtrl.dispose();
    _manageCtrl.dispose();
    super.dispose();
  }

  void _openAddExamDialog(BuildContext context, AppState app, SoftPalette p) {
    final nameCtrl = TextEditingController();
    final shortCtrl = TextEditingController();
    final subCtrl = TextEditingController(text: 'NTPC, Group D, ALP');
    final stageCtrl = TextEditingController(text: 'CBT 1, CBT 2');
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: SoftGlass(
          borderRadius: 28,
          blurSigma: 20,
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Add Exam Family',
                style: Theme.of(ctx).textTheme.titleLarge,
              ),
              const SizedBox(height: 4),
              Text(
                'e.g. Railway RRB, Banking IBPS, Defence NDA',
                style: Theme.of(ctx).textTheme.bodySmall,
              ),
              const SizedBox(height: 12),
              SoftPillInput(
                label: 'Exam Name',
                icon: Icons.school_outlined,
                controller: nameCtrl,
              ),
              const SizedBox(height: 8),
              SoftPillInput(
                label: 'Short Label',
                icon: Icons.short_text_rounded,
                controller: shortCtrl,
              ),
              const SizedBox(height: 8),
              SoftPillInput(
                label: 'Sub-Exams (comma separated)',
                icon: Icons.account_tree_outlined,
                controller: subCtrl,
              ),
              const SizedBox(height: 8),
              SoftPillInput(
                label: 'Stages / Tiers (comma separated)',
                icon: Icons.layers_outlined,
                controller: stageCtrl,
              ),
              const SizedBox(height: 14),
              SoftTap(
                borderRadius: 99,
                padding: const EdgeInsets.symmetric(vertical: 13),
                onTap: () async {
                  final short = shortCtrl.text.trim().isEmpty
                      ? nameCtrl.text.trim()
                      : shortCtrl.text.trim();
                  final id = short.toLowerCase().replaceAll(
                    RegExp(r'[^a-z0-9]+'),
                    '-',
                  );
                  if (id.isEmpty) return;
                  final ok = await app.saveTaxonomyExam(
                    adminPin: widget.pin,
                    id: id,
                    shortName: short,
                    name: nameCtrl.text.trim().isEmpty
                        ? short
                        : nameCtrl.text.trim(),
                    subtitle: subCtrl.text.trim().replaceAll(',', ' ·'),
                    subExams: subCtrl.text
                        .split(',')
                        .map((e) => e.trim())
                        .where((e) => e.isNotEmpty)
                        .toList(),
                    stages: stageCtrl.text
                        .split(',')
                        .map((e) => e.trim())
                        .where((e) => e.isNotEmpty)
                        .toList(),
                  );
                  if (!ctx.mounted) return;
                  setState(() => _examId = id);
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        ok
                            ? 'Added $short & synced to server!'
                            : 'Added $short locally.',
                      ),
                    ),
                  );
                },
                child: Center(
                  child: Text(
                    'Save Exam Family →',
                    style: TextStyle(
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
    );
  }

  /// Parses CSV rows: question,option_a,option_b,option_c,option_d,answer(A-D/1-4),subject,explanation
  void _parseCsv() {
    final raw = _csvCtrl.text.trim();
    if (raw.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Paste CSV rows or load the sample template first.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    final lines = raw
        .split(RegExp(r'\r?\n'))
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();

    var imported = 0;
    var skipped = 0;
    for (var i = 0; i < lines.length; i++) {
      final cols = _splitCsvLine(lines[i]);
      if (i == 0 && cols[0].trim().toLowerCase() == 'question') continue;
      if (cols.length < 6 || cols[0].trim().isEmpty) {
        skipped++;
        continue;
      }

      final ansToken = cols[5].trim().toUpperCase();
      final ansIdx = switch (ansToken) {
        'A' || '1' => 0,
        'B' || '2' => 1,
        'C' || '3' => 2,
        'D' || '4' => 3,
        _ => null,
      };
      final options = [
        cols[1].trim(),
        cols[2].trim(),
        cols[3].trim(),
        cols[4].trim(),
      ];
      if (ansIdx == null || options.any((option) => option.isEmpty)) {
        skipped++;
        continue;
      }

      _drafts.add(
        _DraftQuestion(
          text: cols[0].trim(),
          options: options,
          correctIndex: ansIdx,
          subject: cols.length > 6 && cols[6].trim().isNotEmpty
              ? cols[6].trim()
              : 'General',
          explanation: cols.length > 7 && cols[7].trim().isNotEmpty
              ? cols[7].trim()
              : 'Verified solution added via PaperAdmin.',
          imageHint: cols.length > 8 && cols[8].trim().isNotEmpty
              ? cols[8].trim()
              : null,
        ),
      );
      imported++;
    }

    setState(() {
      if (imported > 0) _tab = 1;
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          imported > 0
              ? 'Imported $imported question${imported == 1 ? '' : 's'}${skipped > 0 ? ' · skipped $skipped invalid row${skipped == 1 ? '' : 's'}' : ''}.'
              : 'No valid rows. Add a question, four options and an A–D answer key.',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  List<String> _splitCsvLine(String line) {
    final result = <String>[];
    final buf = StringBuffer();
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      final ch = line[i];
      if (ch == '"') {
        inQuotes = !inQuotes;
      } else if (ch == ',' && !inQuotes) {
        result.add(buf.toString());
        buf.clear();
      } else {
        buf.write(ch);
      }
    }
    result.add(buf.toString());
    return result;
  }

  Future<void> _confirmRemoveDraft(int index) async {
    final remove = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove draft question?'),
        content: Text('Question ${index + 1} will be removed from this draft.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Keep'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (remove == true && mounted && index < _drafts.length) {
      setState(() => _drafts.removeAt(index));
    }
  }

  Future<void> _confirmDeleteTest(AppState app, MockTest test) async {
    final remove = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete published test?'),
        content: Text(
          '“${test.title}” will be removed from the local catalog and sync request sent to the server.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (remove == true && mounted) app.deleteCustomTest(test.id,adminPin:widget.pin);
  }

  void _loadSampleZipDemo() {
    setState(() {
      _titleCtrl.text = 'Photo ZIP · Physics Optics Set';
      _examId = 'jee';
      _category = TestCategory.sectional;
      _drafts
        ..clear()
        ..addAll([
          _DraftQuestion(
            subject: 'Physics',
            text:
                'Find the equivalent focal length of two thin lenses in contact (diagram q1.png).',
            options: ['10 cm', '15 cm', '20 cm', '30 cm'],
            correctIndex: 2,
            explanation: '1/f = 1/f1 + 1/f2 = 1/30 + 1/60 = 3/60 → f = 20 cm.',
            imageHint: 'q1.png (ZIP photo)',
          ),
          _DraftQuestion(
            subject: 'Chemistry',
            text: 'Identify the major product of the reaction shown in q2.png.',
            options: [
              'Option A (q2_a.png)',
              'Option B (q2_b.png)',
              'Option C (q2_c.png)',
              'Option D (q2_d.png)',
            ],
            correctIndex: 1,
            explanation:
                'Anti-Markovnikov addition occurs in the presence of peroxide.',
            imageHint: 'q2.png + q2_a..d.png',
          ),
          _DraftQuestion(
            subject: 'Maths',
            text: 'Evaluate the shaded area shown in curve diagram q3.png.',
            options: [
              '4/3 sq. units',
              '8/3 sq. units',
              '16/3 sq. units',
              '2 sq. units',
            ],
            correctIndex: 1,
            explanation:
                'Integrating parabola y = x² from 0 to 2 gives 8/3 sq. units.',
            imageHint: 'q3.png (ZIP photo)',
          ),
        ]);
      _tab = 1;
    });
  }

  void _loadSampleCsv() {
    setState(() {
      _csvCtrl.text =
          'question,option_a,option_b,option_c,option_d,answer,subject,explanation\n'
          '"What is the SI unit of electric charge?",Volt,Coulomb,Ohm,Watt,B,Physics,"Charge is measured in Coulombs (C)."\n'
          '"Which gas is evolved when zinc reacts with HCl?",Oxygen,Nitrogen,Hydrogen,Chlorine,C,Chemistry,"Zn + 2HCl -> ZnCl2 + H2."\n'
          '"Derivative of sin(x) with respect to x is:",-cos(x),cos(x),tan(x),-sin(x),B,Maths,"d/dx(sin x) = cos x."';
    });
  }

  bool _publishing = false;

  Future<void> _publishTest() async {
    if (_publishing) return;
    if (_drafts.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Add or import at least 1 question before publishing.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    final app = AppStateScope.of(context);
    final parsedDuration = int.tryParse(_durCtrl.text.trim());
    final duration = (parsedDuration == null || parsedDuration <= 0)
        ? 15
        : parsedDuration;
    final questions = List.generate(_drafts.length, (i) {
      final d = _drafts[i];
      return Question(
        id: 'adm-${DateTime.now().millisecondsSinceEpoch}-$i',
        subject: d.subject,
        text: d.imageHint != null ? '[${d.imageHint}] ${d.text}' : d.text,
        options: d.options,
        correctIndex: d.correctIndex,
        explanation: d.explanation,
        marks: 4,
        negativeMarks: 1,
      );
    });

    final test = MockTest(
      id: 'custom-${DateTime.now().millisecondsSinceEpoch}',
      title: _titleCtrl.text.trim().isEmpty
          ? 'Admin Uploaded Mock'
          : _titleCtrl.text.trim(),
      examId: _examId,
      subExam: _subExamCtrl.text.trim(),
      tier: _tierCtrl.text.trim(),
      seriesTitle: _seriesCtrl.text.trim(),
      description: _descriptionCtrl.text.trim(),
      yearTag: _yearCtrl.text.trim(),
      shiftTag: _shiftCtrl.text.trim(),
      isPro: _isPro,
      category: _category,
      durationMinutes: duration.clamp(1, 240),
      totalMarks: questions.length * 4,
      difficulty: _difficulty,
      attemptsLabel: 'New test',
      syllabusTag: [
        if (_subExamCtrl.text.trim().isNotEmpty) _subExamCtrl.text.trim(),
        if (_tierCtrl.text.trim().isNotEmpty) _tierCtrl.text.trim(),
        '${questions.length} Qs',
      ].join(' · '),
      questions: questions,
      isCustom: true,
    );

    final messenger = ScaffoldMessenger.of(context);
    setState(() => _publishing = true);
    try {
      final synced = await app.publishAdminTest(
        test,
        adminPin: widget.pin,
        confirmQuestion: (i, q) async {
          if (!mounted) return false;
          final valid = q.correctIndex >= 0 && q.correctIndex < q.options.length;
          return await showDialog<bool>(
            context: context,
            builder: (ctx) => AlertDialog(
              title: Text('Verify question ${i + 1} of ${questions.length}'),
              content: SingleChildScrollView(
                child: Text([
                  q.text,
                  for (var j = 0; j < q.options.length; j++)
                    '${String.fromCharCode(65 + j)}. ${q.options[j]}',
                  valid ? 'Answer key · ${String.fromCharCode(65 + q.correctIndex)}' : 'Missing answer key',
                  q.explanation,
                ].join('\n\n')),
              ),
              actions: [
                TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Back to draft')),
                TextButton(
                  onPressed: valid ? () => Navigator.pop(ctx, true) : null,
                  child: Text(i + 1 == questions.length ? 'Approve & publish' : 'Approve & next'),
                ),
              ],
            ),
          ) ?? false;
        },
      );
      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(
          content: Text(synced
              ? 'Published "${test.title}" live to server & Test Series!'
              : 'Not published. Draft retained. Check approvals and connection.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      if (synced) {
        setState(() {
          _drafts.clear();
          _tab = 2;
        });
      }
    } finally {
      if (mounted) setState(() => _publishing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final query = _manageQuery.trim().toLowerCase();
    final managedTests = app.allTests.where((test) {
      return query.isEmpty ||
          test.title.toLowerCase().contains(query) ||
          test.description.toLowerCase().contains(query) ||
          test.examId.toLowerCase().contains(query) ||
          test.seriesTitle.toLowerCase().contains(query) ||
          test.category.name.toLowerCase().contains(query);
    }).toList();

    Widget buildNavItem(int idx, IconData icon, String label, {String? badge}) {
      final active = _tab == idx;
      return Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: SoftTap(
          selected: active,
          borderRadius: 16,
          elevation: active ? 0.2 : 0.0,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          onTap: () {
            app.triggerHaptic('select');
            setState(() => _tab = idx);
          },
          child: Row(
            children: [
              Icon(icon, size: 18, color: active ? p.accent : p.textMuted),
              const SizedBox(width: 11),
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                    color: active ? p.accent : p.textSecondary,
                  ),
                ),
              ),
              if (badge != null)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: p.accent,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    badge,
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      color: p.onAccent,
                    ),
                  ),
                ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: p.background,
      body: AbsorbPointer(
        absorbing: _publishing,
        child: SafeArea(
          child: LayoutBuilder(
          builder: (context, constraints) {
            final isDesktop = constraints.maxWidth >= 900;
            final workspace = Center(
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: isDesktop ? 1140 : 520),
                child: ListView(
                  padding: EdgeInsets.fromLTRB(
                    isDesktop ? 32 : 20,
                    isDesktop ? 24 : 14,
                    isDesktop ? 32 : 20,
                    32,
                  ),
                  children: [
                    if (!isDesktop) ...[
                      Row(
                        children: [
                          if (Navigator.canPop(context)) ...[
                            SoftTap(
                              width: 42,
                              height: 42,
                              isCircle: true,
                              elevation: 0.55,
                              onTap: () => Navigator.maybePop(context),
                              child: Icon(
                                Icons.arrow_back_rounded,
                                size: 19,
                                color: p.textPrimary,
                              ),
                            ),
                            const SizedBox(width: 12),
                          ],
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'PaperAdmin',
                                  style: Theme.of(context).textTheme.titleLarge,
                                ),
                                Text(
                                  'Bulk import ZIP photos or Excel/CSV tests',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    color: p.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          SoftThemeToggle(
                            isDark: app.isDark,
                            onChanged: (d) => app.toggleTheme(d),
                            width: 50,
                            height: 26,
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),
                    ] else ...[
                      Text(
                        _tab == 0
                            ? 'Bulk Import Studio'
                            : (_tab == 1
                                  ? 'Review & Answer Key'
                                  : 'Published Test Catalog'),
                        style: Theme.of(context).textTheme.headlineMedium,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Educator workspace',
                        style: TextStyle(fontSize: 13, color: p.textMuted),
                      ),
                      const SizedBox(height: 20),
                    ],

                    SoftTap(
                      borderRadius:20,
                      padding:const EdgeInsets.symmetric(horizontal:16,vertical:14),
                      onTap:(){
                        app.pdfs.refreshAdmin(widget.pin);
                        Navigator.push(context,MaterialPageRoute<void>(builder:(_)=>AdminPdfScreen(pin:widget.pin)));
                      },
                      child:Row(children:[
                        const Icon(Icons.upload_file_rounded),
                        const SizedBox(width:12),
                        Expanded(child:Text('Batch PDFs',style:Theme.of(context).textTheme.titleMedium)),
                        const Icon(Icons.chevron_right_rounded),
                      ]),
                    ),
                    const SizedBox(height:16),
                    // Stats strip
                    Row(
                      children: [
                        Expanded(
                          child: SoftSurface(
                            borderRadius: 22,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            child: Column(
                              children: [
                                Text(
                                  '${app.allTests.length}',
                                  style: TextStyle(
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    color: p.textPrimary,
                                  ),
                                ),
                                Text(
                                  'Total Tests',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: SoftSurface(
                            borderRadius: 22,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            child: Column(
                              children: [
                                Text(
                                  '${app.customTests.length}',
                                  style: TextStyle(
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    color: p.accent,
                                  ),
                                ),
                                Text(
                                  'Admin Published',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: SoftSurface(
                            borderRadius: 22,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            child: Column(
                              children: [
                                Text(
                                  '${_drafts.length}',
                                  style: TextStyle(
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    color: p.success,
                                  ),
                                ),
                                Text(
                                  'In Draft',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),

                    if (!isDesktop) ...[
                      SoftSegmentedControl(
                        labels: [
                          'Import',
                          'Review (${_drafts.length})',
                          'Manage',
                        ],
                        selectedIndex: _tab,
                        fontSize: 12.5,
                        onChanged: (i) {
                          app.triggerHaptic('select');
                          setState(() => _tab = i);
                        },
                      ),
                      const SizedBox(height: 18),
                    ],

                    if (_tab == 0) ...[
                      SoftSurface(
                        borderRadius: 28,
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                SoftRecessed(
                                  width: 44,
                                  height: 44,
                                  isCircle: true,
                                  depth: 0.6,
                                  child: Icon(
                                    Icons.folder_zip_outlined,
                                    color: p.accent,
                                    size: 21,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'ZIP Photo Package',
                                        style: Theme.of(
                                          context,
                                        ).textTheme.titleMedium,
                                      ),
                                      Text(
                                        'q1.png, q1_a.png..q1_d.png + optional answers.csv',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          color: p.textMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 14),
                            SoftRecessed(
                              borderRadius: 20,
                              depth: 0.55,
                              padding: const EdgeInsets.all(14),
                              child: Text(
                                'Supported filenames:\n• q1.png / q2.jpg (question images)\n• q1_a.png .. q1_d.png (option images)\n• answers.csv / key.txt (auto-select answers)\n\nTip: Use the web preview artifact to pick real .ZIP / .XLSX / .CSV files directly from your device right now!',
                                style: TextStyle(
                                  fontSize: 12,
                                  height: 1.45,
                                  color: p.textSecondary,
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            SoftTap(
                              borderRadius: 99,
                              elevation: 0.6,
                              padding: const EdgeInsets.symmetric(vertical: 13),
                              onTap: _loadSampleZipDemo,
                              child: Center(
                                child: Text(
                                  'Load Sample Photo ZIP (Demo) →',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: p.accent,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),

                      SoftSurface(
                        borderRadius: 28,
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    'Paste Excel / CSV Rows',
                                    style: Theme.of(
                                      context,
                                    ).textTheme.titleMedium,
                                  ),
                                ),
                                GestureDetector(
                                  onTap: _loadSampleCsv,
                                  child: Text(
                                    'Load sample',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: p.accent,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            SoftRecessed(
                              borderRadius: 20,
                              depth: 0.65,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 10,
                              ),
                              child: TextField(
                                controller: _csvCtrl,
                                maxLines: 5,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: p.textPrimary,
                                ),
                                decoration: InputDecoration(
                                  border: InputBorder.none,
                                  hintText:
                                      'question,opt_a,opt_b,opt_c,opt_d,answer,subject,explanation',
                                  hintStyle: TextStyle(
                                    fontSize: 11.5,
                                    color: p.textMuted,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            SoftTap(
                              borderRadius: 99,
                              elevation: 0.6,
                              padding: const EdgeInsets.symmetric(vertical: 13),
                              onTap: _parseCsv,
                              child: Center(
                                child: Text(
                                  'Parse & Review Questions →',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: p.textPrimary,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ] else if (_tab == 1) ...[
                      SoftSurface(
                        borderRadius: 28,
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SoftPillInput(
                              label: 'Test Title',
                              icon: Icons.edit_outlined,
                              controller: _titleCtrl,
                            ),
                            const SizedBox(height: 12),
                            SoftRecessed(
                              borderRadius: 19,
                              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                              child: TextField(
                                controller: _descriptionCtrl,
                                minLines: 3,
                                maxLines: 8,
                                maxLength: 2000,
                                decoration: const InputDecoration(
                                  labelText: 'Student description',
                                  hintText: 'Topics, instructions and what to revise',
                                  border: InputBorder.none,
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: SoftPillInput(
                                    label: 'Minutes',
                                    icon: Icons.timer_outlined,
                                    controller: _durCtrl,
                                    keyboardType: TextInputType.number,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: SoftChip(
                                    label: 'Exam: ${_examId.toUpperCase()}',
                                    isActive: true,
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 16,
                                    ),
                                    onTap: () {
                                      final ids = app.availableExams
                                          .map((e) => e.id)
                                          .toList();
                                      final next =
                                          (ids.indexOf(_examId) + 1) %
                                          ids.length;
                                      setState(() => _examId = ids[next]);
                                    },
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Expanded(
                                  child: SoftPillInput(
                                    label: 'Sub-Exam (CGL/CHSL)',
                                    icon: Icons.account_tree_outlined,
                                    controller: _subExamCtrl,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: SoftPillInput(
                                    label: 'Stage (Tier 1/2)',
                                    icon: Icons.layers_outlined,
                                    controller: _tierCtrl,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            SoftPillInput(
                              label: 'Test Series Folder',
                              icon: Icons.folder_outlined,
                              controller: _seriesCtrl,
                              hintText: 'e.g. SSC CGL 2027 Foundation Series',
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Expanded(
                                  child: SoftPillInput(
                                    label: 'Year',
                                    icon: Icons.calendar_today_outlined,
                                    controller: _yearCtrl,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: SoftPillInput(
                                    label: 'Shift / Tag',
                                    icon: Icons.label_outline_rounded,
                                    controller: _shiftCtrl,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final lvl in const [
                                  'Easy',
                                  'Moderate',
                                  'Hard',
                                ])
                                  SoftChip(
                                    label: lvl,
                                    isActive: _difficulty == lvl,
                                    onTap: () =>
                                        setState(() => _difficulty = lvl),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                  ),
                                SoftChip(
                                  label: _isPro ? 'Pass Pro Only' : 'Free Test',
                                  isActive: _isPro,
                                  accent: _isPro,
                                  onTap: () => setState(() => _isPro = !_isPro),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 5,
                                  ),
                                ),
                                SoftChip(
                                  label: '+ Add Exam Family',
                                  icon: Icons.add_rounded,
                                  onTap: () =>
                                      _openAddExamDialog(context, app, p),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 5,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final entry in const [
                                  (TestCategory.fullMock, 'Full Mock'),
                                  (TestCategory.live, 'Live'),
                                  (TestCategory.sectional, 'Drill'),
                                  (TestCategory.pyq, 'PYQ'),
                                ])
                                  SoftChip(
                                    label: entry.$2,
                                    isActive: _category == entry.$1,
                                    accent: _category == entry.$1,
                                    onTap: () {
                                      app.triggerHaptic('select');
                                      setState(() => _category = entry.$1);
                                    },
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 11,
                                      vertical: 6,
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 14),
                            SoftTap(
                              borderRadius: 99,
                              elevation: 0.65,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              onTap: _publishTest,
                              child: Center(
                                child: Text(
                                  'Publish ${_drafts.length} Qs to Test Series →',
                                  style: TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.accent,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (_drafts.isEmpty)
                        SoftSurface(
                          borderRadius: 24,
                          padding: const EdgeInsets.all(24),
                          child: Center(
                            child: Text(
                              'No drafted questions yet.\nImport a CSV or load the sample ZIP.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 13,
                                color: p.textMuted,
                              ),
                            ),
                          ),
                        )
                      else
                        ...List.generate(_drafts.length, (i) {
                          final d = _drafts[i];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 14),
                            child: SoftSurface(
                              borderRadius: 26,
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        'Q${i + 1} · ${d.subject}',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w800,
                                          color: p.accent,
                                        ),
                                      ),
                                      const Spacer(),
                                      if (d.imageHint != null)
                                        SoftChip(
                                          label: d.imageHint!,
                                          icon: Icons.image_outlined,
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 8,
                                            vertical: 3,
                                          ),
                                        ),
                                      const SizedBox(width: 6),
                                      GestureDetector(
                                        onTap: () => _confirmRemoveDraft(i),
                                        child: Icon(
                                          Icons.delete_outline_rounded,
                                          size: 18,
                                          color: p.textMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    d.text,
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w700,
                                      color: p.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Text(
                                    'Tap to select correct answer:',
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: p.textMuted,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Wrap(
                                    spacing: 8,
                                    runSpacing: 8,
                                    children: List.generate(4, (optIdx) {
                                      final sel = d.correctIndex == optIdx;
                                      final letter = String.fromCharCode(
                                        65 + optIdx,
                                      );
                                      return SoftChip(
                                        label: '$letter: ${d.options[optIdx]}',
                                        isActive: sel,
                                        accent: sel,
                                        onTap: () => setState(
                                          () => d.correctIndex = optIdx,
                                        ),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 10,
                                          vertical: 6,
                                        ),
                                      );
                                    }),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }),
                    ] else ...[
                      SoftRecessed(
                        borderRadius: 24,
                        depth: 0.55,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 3,
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.search_rounded,
                              color: p.textMuted,
                              size: 20,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: TextField(
                                controller: _manageCtrl,
                                onChanged: (value) =>
                                    setState(() => _manageQuery = value),
                                decoration: InputDecoration(
                                  border: InputBorder.none,
                                  hintText: 'Search test title, exam or series',
                                  hintStyle: TextStyle(
                                    color: p.textMuted,
                                    fontSize: 12.5,
                                  ),
                                ),
                                style: TextStyle(
                                  color: p.textPrimary,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            if (_manageQuery.isNotEmpty)
                              IconButton(
                                tooltip: 'Clear search',
                                onPressed: () {
                                  _manageCtrl.clear();
                                  setState(() => _manageQuery = '');
                                },
                                icon: Icon(
                                  Icons.close_rounded,
                                  size: 17,
                                  color: p.textMuted,
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 13),
                      if (managedTests.isEmpty)
                        SoftSurface(
                          borderRadius: 22,
                          padding: const EdgeInsets.all(22),
                          child: Text(
                            query.isEmpty
                                ? 'No tests are available yet.'
                                : 'No tests match “${_manageQuery.trim()}”.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: p.textMuted, fontSize: 13),
                          ),
                        )
                      else
                        ...managedTests.map((t) {
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: SoftSurface(
                              borderRadius: 24,
                              padding: const EdgeInsets.all(15),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            if (t.isCustom) ...[
                                              SoftChip(
                                                label: 'ADMIN',
                                                accent: true,
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 8,
                                                      vertical: 2,
                                                    ),
                                              ),
                                              const SizedBox(width: 6),
                                            ],
                                            Text(
                                              '${t.examId.toUpperCase()} · ${t.questions.length} Qs',
                                              style: TextStyle(
                                                fontSize: 11,
                                                color: p.textMuted,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          t.title,
                                          style: Theme.of(context)
                                              .textTheme
                                              .titleMedium
                                              ?.copyWith(fontSize: 14),
                                        ),
                                      ],
                                    ),
                                  ),
                                  SoftTap(
                                    width: 36,
                                    height: 36,
                                    isCircle: true,
                                    elevation: 0.4,
                                    onTap: () => Navigator.push(
                                      context,
                                      MaterialPageRoute<void>(
                                        builder: (_) => MockTestScreen(test: t),
                                      ),
                                    ),
                                    child: Icon(
                                      Icons.play_arrow_rounded,
                                      size: 18,
                                      color: p.accent,
                                    ),
                                  ),
                                  if (t.isCustom) ...[
                                    const SizedBox(width: 8),
                                    SoftTap(
                                      width: 36,
                                      height: 36,
                                      isCircle: true,
                                      elevation: 0.4,
                                      onTap: () => _confirmDeleteTest(app, t),
                                      child: Icon(
                                        Icons.delete_outline_rounded,
                                        size: 17,
                                        color: p.textMuted,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          );
                        }),
                    ],
                  ],
                ),
              ),
            );
            if (!isDesktop) return workspace;
            return Row(
              children: [
                Container(
                  width: 252,
                  decoration: BoxDecoration(
                    color: p.surface,
                    border: Border(
                      right: BorderSide(
                        color: p.divider.withValues(alpha: 0.6),
                      ),
                    ),
                  ),
                  padding: const EdgeInsets.fromLTRB(18, 22, 18, 20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const PaperOneMark(size: 40),
                          const SizedBox(width: 11),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'PaperAdmin',
                                  style: TextStyle(
                                    fontSize: 15.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.textPrimary,
                                  ),
                                ),
                                Text(
                                  'PaperAdmin',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: p.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 26),
                      buildNavItem(0, Icons.upload_file_rounded, 'Import Bulk'),
                      buildNavItem(
                        1,
                        Icons.rate_review_outlined,
                        'Review Drafts',
                        badge: _drafts.isNotEmpty ? '${_drafts.length}' : null,
                      ),
                      buildNavItem(
                        2,
                        Icons.library_books_outlined,
                        'Published Tests',
                      ),
                      const Spacer(),
                      SoftSegmentedControl(
                        labels: const ['Auto', 'Light', 'Dark'],
                        selectedIndex: app.themeMode == ThemeMode.system
                            ? 0
                            : (app.themeMode == ThemeMode.light ? 1 : 2),
                        fontSize: 11,
                        height: 36,
                        onChanged: (i) => app.setThemeMode(
                          i == 0
                              ? ThemeMode.system
                              : (i == 1 ? ThemeMode.light : ThemeMode.dark),
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(child: workspace),
              ],
            );
          },
          ),
        ),
      ),
    );
  }
}

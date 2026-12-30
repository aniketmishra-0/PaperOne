import 'batch_checkout.dart';
import 'tests_screen.dart';
import '../widgets/batch_pdf_shelf.dart';
import 'pdf_reader_screen.dart';
import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../data/mock_data.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/study_catalog.dart';

class BatchDetailScreen extends StatefulWidget {
  const BatchDetailScreen({super.key, required this.batch, this.showDpp = false});

  final bool showDpp;

  final BatchCourse batch;

  @override
  State<BatchDetailScreen> createState() => _BatchDetailScreenState();
}

class _BatchDetailScreenState extends State<BatchDetailScreen> {
  late int _tab = widget.showDpp ? 1 : 0;
  String? _subject;
  String _chapter = '';

  static const _jeePractice = <({String id, String title, String topic, int qs})>[
    (id: 'dpp-1', title: 'DPP #01 · Electrostatics Core', topic: 'Physics · Gauss Law', qs: 10),
    (id: 'dpp-2', title: 'DPP #02 · Electric Dipole Traps', topic: 'Physics · Potential', qs: 12),
    (id: 'dpp-3', title: 'DPP #03 · Reaction Mechanisms', topic: 'Chemistry · Organic', qs: 10),
    (id: 'dpp-4', title: 'DPP #04 · Definite Integrals PYQ', topic: 'Maths · Calculus', qs: 8),
  ];

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    final batch = widget.batch;
    final subjects = batch.lectures.map((lesson) => lesson.subject).toSet();
    final subjectLessons = batch.lectures.where(
      (lesson) => _subject == null || lesson.subject == _subject,
    );
    final chapters = subjectLessons.map((lesson) => lesson.chapter).toSet();
    final lessons = subjectLessons.where(
      (lesson) => _chapter.isEmpty || lesson.chapter == _chapter,
    );
    final papers = app.batchPapers(batch.examId);
    final notes = MockData.notes.where((n) => batch.subjects.contains(n.subject));
    final practice = batch.homework.isNotEmpty
        ? [
            for (final hw in batch.homework)
              (
                id: hw['id']?.toString() ?? 'hw',
                title: hw['topic']?.toString() ?? 'DPP',
                topic: '${hw['subject'] ?? ''} · ${hw['type'] ?? 'DPP'}${hw['submissionDate']?.toString().isNotEmpty == true ? ' · Due ${hw['submissionDate']}' : ''}',
                qs: 0,
              ),
          ]
        : batch.id == 'lakshya-jee'
            ? _jeePractice
            : [
                for (final lesson in batch.lectures.where((l) => l.hasDpp))
                  (id: 'dpp-${lesson.id}', title: lesson.title, topic: lesson.chapter, qs: 0),
              ];
    final hi = app.isHindi;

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
                        button: true,
                        label: 'Back',
                        child: SoftTap(
                          width: 44,
                          height: 44,
                          isCircle: true,
                          elevation: 0.55,
                          onTap: () => Navigator.pop(context),
                          child: Icon(Icons.arrow_back_rounded, size: 20, color: p.textPrimary),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Text(
                          hi ? 'बैच की जानकारी' : 'Batch details',
                          style: Theme.of(context).textTheme.titleLarge,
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
                    padding: const EdgeInsets.fromLTRB(18, 12, 18, 30),
                    children: [
                      BatchOverview(
                        batch,
                        detail: true,
                        onTap: () {
                          if(!batch.isFree){
                            openCheckout(context,batch.id);
                            return;
                          }
                          app.toggleEnroll(batch.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                hi ? '${batch.title} से जुड़े' : 'Enrolled in ${batch.title}',
                              ),
                              behavior: SnackBarBehavior.floating,
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 20),
                      SoftSegmentedControl(
                        labels: hi
                            ? const ['क्लास', 'DPPs', 'नोट्स', 'टेस्ट', 'जानकारी']
                            : const ['Classes', 'DPPs', 'Notes', 'Tests', 'Info'],
                        selectedIndex: _tab,
                        fontSize: 11,
                        onChanged: (i) {
                          app.triggerHaptic('select');
                          if(i==2) app.pdfs.refresh();
                          setState(() => _tab = i);
                        },
                      ),
                      const SizedBox(height: 18),

                      if (_tab == 0) ...[
                        if (subjects.length > 1)
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                for (final subject in <String?>[null, ...subjects])
                                  Padding(
                                    padding: const EdgeInsets.only(right: 8, bottom: 16),
                                    child: SoftChip(
                                      label: subject ?? (hi ? 'सभी विषय' : 'All subjects'),
                                      isActive: _subject == subject,
                                      onTap: () => setState(() {
                                        _subject = subject;
                                        _chapter = '';
                                      }),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        if (chapters.length > 1)
                          DropdownButton<String>(
                            value: _chapter,
                            isExpanded: true,
                            dropdownColor: p.surfaceElevated,
                            items: [
                              DropdownMenuItem(
                                value: '',
                                child: Text(hi ? 'सभी अध्याय' : 'All chapters'),
                              ),
                              for (final chapter in chapters)
                                DropdownMenuItem(value: chapter, child: Text(chapter)),
                            ],
                            onChanged: (value) => setState(() => _chapter = value ?? ''),
                          ),
                        _LectureProgress(lessons: lessons.toList()),
                      ],
                      if (_tab == 3) ...[
                        Text(
                          '${batch.examId.toUpperCase()} · ${hi ? "टेस्ट सीरीज़" : "Test series"}',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        if (papers.isEmpty)
                          Text(hi ? 'अभी कोई टेस्ट नहीं है।' : 'No tests published for this exam yet.'),
                        for (final paper in papers)
                          Padding(
                            padding: const EdgeInsets.only(top: 16),
                            child: ExamPaperCard(test: paper),
                          ),
                      ] else if (_tab==1 && !batch.isFree && !app.isEnrolled(batch.id))
                        TextButton.icon(onPressed:()=>openCheckout(context,batch.id),icon:const Icon(Icons.lock_outline),label:const Text('Unlock batch practice'))
                      else if (_tab == 0)
                        ...lessons.map((lec) {
                          final done = app.isLectureCompleted(lec.id);
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: SoftTap(
                              borderRadius: 24,
                              elevation: 0.75,
                              padding: const EdgeInsets.all(15),
                              onTap: () => Navigator.push(
                                context,
                                MaterialPageRoute<void>(
                                  builder: (_) => LecturePlayerScreen(batch: batch, lecture: lec),
                                ),
                              ),
                              child: Row(
                                children: [
                                  SoftRecessed(
                                    width: 44,
                                    height: 44,
                                    isCircle: true,
                                    depth: 0.65,
                                    child: Center(
                                      child: Icon(
                                        !batch.isFree&&!app.isEnrolled(batch.id)?Icons.lock_outline_rounded:done ? Icons.check_rounded : Icons.play_arrow_rounded,
                                        size: 20,
                                        color: done ? p.success : p.accent,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            if (lec.isLive) ...[
                                              Text(
                                                'UPCOMING · ',
                                                style: TextStyle(
                                                  fontSize: 10.5,
                                                  fontWeight: FontWeight.w800,
                                                  color: p.accent,
                                                ),
                                              ),
                                            ],
                                            Expanded(
                                              child: Text(
                                                '${lec.subject} · ${lec.chapter}',
                                                style: TextStyle(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.w600,
                                                  color: p.textMuted,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          lec.title,
                                          style: Theme.of(
                                            context,
                                          ).textTheme.titleMedium?.copyWith(fontSize: 14),
                                        ),
                                        const SizedBox(height: 3),
                                        Text(
                                          '${lec.faculty} · ${lec.duration}',
                                          style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  GestureDetector(
                                    onTap: () => app.toggleLectureCompleted(lec.id),
                                    child: Icon(
                                      done ? Icons.check_circle_rounded : Icons.circle_outlined,
                                      color: done ? p.success : p.textMuted,
                                      size: 22,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        })
                      else if (_tab == 1) ...[
                        SoftSurface(
                          borderRadius: 24,
                          elevation: 0.75,
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Text(
                                    'DPP Progress',
                                    style: Theme.of(context).textTheme.titleMedium,
                                  ),
                                  const Spacer(),
                                  Text(
                                    '${practice.where((d) => app.isDppSolved(d.id)).length}/${practice.length} solved',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: p.accent,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              SoftProgressBar(
                                value: practice.isEmpty
                                    ? 0
                                    : practice.where((d) => app.isDppSolved(d.id)).length /
                                          practice.length,
                                height: 7,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        ...practice.map((dpp) {
                          final solved = app.isDppSolved(dpp.id);
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: SoftTap(
                              selected: solved,
                              borderRadius: 22,
                              elevation: solved ? 0.25 : 0.65,
                              padding: const EdgeInsets.all(15),
                              onTap: () => app.toggleDppSolved(dpp.id),
                              child: Row(
                                children: [
                                  SoftRecessed(
                                    width: 42,
                                    height: 42,
                                    isCircle: true,
                                    depth: 0.55,
                                    child: Icon(
                                      solved ? Icons.check_circle_rounded : Icons.bolt_rounded,
                                      color: solved ? p.success : p.accent,
                                      size: 20,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          dpp.title,
                                          style: Theme.of(
                                            context,
                                          ).textTheme.titleMedium?.copyWith(fontSize: 13.8),
                                        ),
                                        Text(
                                          dpp.qs > 0
                                              ? '${dpp.topic} · ${dpp.qs} questions · +35 XP'
                                              : '${dpp.topic} · ${solved ? "Solved" : "Mark solved"} · +35 XP',
                                          style: TextStyle(fontSize: 11.5, color: p.textMuted),
                                        ),
                                      ],
                                    ),
                                  ),
                                  SoftChip(
                                    label: solved ? 'Solved' : 'Solve',
                                    accent: !solved,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }),
                      ] else if (_tab == 2) ...[
                        BatchPdfShelf(batchId:batch.id),
                        if(notes.isNotEmpty) Padding(padding:const EdgeInsets.symmetric(vertical:12),child:Text(hi?'रिविज़न नोट्स':'Revision notes',style:Theme.of(context).textTheme.titleMedium)),
                        ...notes.map((note) {
                          final saved = app.isNoteSaved(note.id);
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: SoftTap(
                              key: ValueKey('open-pdf-${note.id}'),
                              onTap: () => openStudyPdf(context, note),
                              borderRadius: 24,
                              elevation: 0.7,
                              padding: const EdgeInsets.all(15),
                              child: Row(
                                children: [
                                  SoftRecessed(
                                    width: 44,
                                    height: 44,
                                    borderRadius: 14,
                                    depth: 0.6,
                                    child: Icon(
                                      Icons.description_outlined,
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
                                          note.title,
                                          style: Theme.of(
                                            context,
                                          ).textTheme.titleMedium?.copyWith(fontSize: 14),
                                        ),
                                        const SizedBox(height: 3),
                                        Text(
                                          '${note.subject} · ${note.pages} pages · ${note.sizeLabel}',
                                          style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                                        ),
                                      ],
                                    ),
                                  ),
                                  SoftTap(
                                    width: 38,
                                    height: 38,
                                    isCircle: true,
                                    elevation: 0.4,
                                    onTap: () {
                                      app.toggleNoteSaved(note.id);
                                      ScaffoldMessenger.of(context).showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            saved
                                                ? 'Removed from saved PDFs'
                                                : 'Saved "${note.title}" offline',
                                          ),
                                          behavior: SnackBarBehavior.floating,
                                        ),
                                      );
                                    },
                                    child: Icon(
                                      saved
                                          ? Icons.bookmark_rounded
                                          : Icons.bookmark_outline_rounded,
                                      size: 18,
                                      color: saved ? p.accent : p.textMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }),
                      ] else ...[
                        SoftSurface(
                          borderRadius: 24,
                          elevation: 0.78,
                          padding: const EdgeInsets.all(18),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(Icons.campaign_outlined, size: 19, color: p.accent),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Batch Announcements',
                                      style: Theme.of(context).textTheme.titleMedium,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              if (batch.announcements.isNotEmpty)
                                for (final ann in batch.announcements)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 10),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          ann['title']?.toString() ?? 'Update',
                                          style: TextStyle(
                                            fontSize: 13.5,
                                            fontWeight: FontWeight.w700,
                                            color: p.textPrimary,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          ann['body']?.toString() ?? '',
                                          style: TextStyle(
                                            fontSize: 12.5,
                                            color: p.textSecondary,
                                            height: 1.45,
                                          ),
                                        ),
                                      ],
                                    ),
                                  )
                              else
                                Text(
                                  '• Interactive live classes are coming soon.\n• Recorded lectures & handwritten PDFs are available 24×7.\n• Every Sunday 10:00 AM: All-India Rank Test.\n• Doubt Engine & OneAI respond anytime.',
                                  style: TextStyle(
                                    fontSize: 12.8,
                                    height: 1.55,
                                    color: p.textSecondary,
                                  ),
                                ),
                              if (batch.plans.isNotEmpty) ...[
                                const SizedBox(height: 12),
                                Text(
                                  hi ? 'उपलब्ध प्लान' : 'Plans & Validity',
                                  style: Theme.of(context).textTheme.titleSmall,
                                ),
                                const SizedBox(height: 8),
                                for (final pl in batch.plans)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 6),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            '${pl['title'] ?? 'Plan'} · ${pl['duration'] ?? 12} ${pl['durationType'] ?? 'Month'}',
                                            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: p.textPrimary),
                                          ),
                                        ),
                                        Text(
                                          pl['type'] == 'FREE' || (pl['price'] ?? 0) == 0
                                              ? 'FREE'
                                              : '₹${((pl['price'] as num).toDouble() * (1 - ((pl['discountPercent'] as num?)?.toDouble() ?? 0) / 100)).round()}',
                                          style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: p.accent),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                              if (batch.highlights.isNotEmpty) ...[
                                const SizedBox(height: 12),
                                Text(
                                  hi ? 'मुख्य विशेषताएँ' : 'Highlights',
                                  style: Theme.of(context).textTheme.titleSmall,
                                ),
                                const SizedBox(height: 6),
                                for (final h in batch.highlights)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 4),
                                    child: Text('✓ $h', style: TextStyle(fontSize: 12.5, color: p.textSecondary)),
                                  ),
                              ],
                              if (batch.faqs.isNotEmpty) ...[
                                const SizedBox(height: 12),
                                Text(
                                  'FAQs',
                                  style: Theme.of(context).textTheme.titleSmall,
                                ),
                                const SizedBox(height: 6),
                                for (final fq in batch.faqs)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 8),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text('Q: ${fq['q'] ?? ''}', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: p.textPrimary)),
                                        Text('A: ${fq['a'] ?? ''}', style: TextStyle(fontSize: 12, color: p.textSecondary)),
                                      ],
                                    ),
                                  ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        SoftSurface(
                          borderRadius: 24,
                          elevation: 0.78,
                          padding: const EdgeInsets.all(18),
                          child: Row(
                            children: [
                              SoftRecessed(
                                width: 50,
                                height: 50,
                                isCircle: true,
                                depth: 0.65,
                                child: Center(
                                  child: Text(
                                    batch.facultyInitials,
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                      color: p.accent,
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      batch.facultyName,
                                      style: Theme.of(context).textTheme.titleMedium,
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      'Lead Faculty · ${batch.language} · Starts ${batch.startDate}',
                                      style: TextStyle(fontSize: 12, color: p.textSecondary),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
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

class LecturePlayerScreen extends StatefulWidget {
  const LecturePlayerScreen({super.key, required this.batch, required this.lecture});

  final BatchCourse batch;
  final Lecture lecture;

  @override
  State<LecturePlayerScreen> createState() => _LecturePlayerScreenState();
}

class _LecturePlayerScreenState extends State<LecturePlayerScreen> {
  bool _playing = true;
  double _progress = 0;
  late final AppState _app;
  double _speed = 1.0;
  int _tab = 0;
  int? _pollPick;
  final _chatCtrl = TextEditingController();
  final List<(String, String)> _chatMsgs = [
    ('Riya', 'Sir Gauss law symmetry trick op 🔥'),
    ('Kabir', 'Option B matches 2kq/a²!'),
  ];
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _app = context.getInheritedWidgetOfExactType<AppStateScope>()!.notifier!;
    final saved = _app.lecturePosition(widget.lecture.id);
    _progress = saved < 1 ? saved : 0;
    _timer = Timer.periodic(const Duration(milliseconds: 500), (timer) {
      if (_playing && mounted && (widget.batch.isFree || _app.isEnrolled(widget.batch.id))) {
        if (timer.tick.isEven) _app.logStudyTime(1);
        setState(() {
          _progress += 0.5 * _speed / (_durationMinutes * 60);
          if (_progress >= 1.0) {
            _progress = 1.0;
            _playing = false;
          }
        });
        if (timer.tick % 20 == 0 || !_playing) _savePosition();
      }
    });
  }

  void _savePosition() {
    _app.saveLecturePosition(widget.batch.examId, widget.lecture.id, _progress);
  }

  int get _durationMinutes {
    final raw = widget.lecture.duration.toLowerCase();
    final hMatch = RegExp(r'(\d+)\s*h').firstMatch(raw);
    final mMatch = RegExp(r'(\d+)\s*m').firstMatch(raw);
    final hours = int.tryParse(hMatch?.group(1) ?? '') ?? 0;
    final mins = int.tryParse(mMatch?.group(1) ?? '') ?? 0;
    final total = hours * 60 + mins;
    if (total > 0) return total;
    final colon = RegExp(r'^(\d+):(\d+)').firstMatch(raw);
    if (colon != null) {
      return (int.tryParse(colon.group(1) ?? '') ?? 0) +
          ((int.tryParse(colon.group(2) ?? '') ?? 0) >= 30 ? 1 : 0);
    }
    return 60;
  }

  void _sendChat(AppState app) {
    final msg = _chatCtrl.text.trim();
    if (msg.isEmpty) return;
    app.triggerHaptic('light');
    setState(() {
      _chatMsgs.add((app.userName.split(' ').first, msg));
      _chatCtrl.clear();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _chatCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    if(!widget.batch.isFree&&!app.isEnrolled(widget.batch.id)){
      return Scaffold(appBar:AppBar(title:Text(widget.batch.title)),body:Center(
        child:FilledButton.icon(icon:const Icon(Icons.lock_outline_rounded),label:const Text('Unlock this lecture'),onPressed:()=>openCheckout(context,widget.batch.id))));
    }
    final done = app.isLectureCompleted(widget.lecture.id);

    return PopScope(
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) _savePosition();
      },
      child: Scaffold(
        backgroundColor: p.background,
        body: SafeArea(
          child: Column(
            children: [
              SoftGlass(
                borderRadius: 0,
                blurSigma: 22,
                elevation: 0,
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
                border: Border(bottom: BorderSide(color: p.glassBorder, width: 0.7)),
                child: Row(
                  children: [
                    SoftTap(
                      width: 40,
                      height: 40,
                      isCircle: true,
                      elevation: 0.4,
                      onTap: () => Navigator.pop(context),
                      child: Icon(Icons.arrow_back_ios_new_rounded, size: 16, color: p.textPrimary),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        widget.lecture.chapter,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                    ),
                    SoftChip(
                      label: '${_speed}x',
                      onTap: () => setState(() {
                        _speed = _speed == 1.0 ? 1.5 : (_speed == 1.5 ? 2.0 : 1.0);
                      }),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                  children: [
                    // Soft recessed video stage
                    SoftSurface(
                      borderRadius: 30,
                      elevation: 1.0,
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        children: [
                          SoftRecessed(
                            height: 196,
                            borderRadius: 22,
                            depth: 0.9,
                            color: p.isDark ? const Color(0xFF101114) : const Color(0xFF23252A),
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                Positioned(
                                  left: 14,
                                  top: 14,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 4,
                                    ),
                                    decoration: BoxDecoration(
                                      color: widget.lecture.isLive ? p.accent : Colors.white24,
                                      borderRadius: BorderRadius.circular(99),
                                    ),
                                    child: Text(
                                      widget.lecture.isLive
                                          ? 'UPCOMING · LIVE'
                                          : 'RECORDED · 1080P',
                                      style: TextStyle(
                                        color: widget.lecture.isLive ? p.onAccent : Colors.white,
                                        fontSize: 10,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                ),
                                Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    GestureDetector(
                                      onTap: () => setState(() => _playing = !_playing),
                                      child: Container(
                                        width: 62,
                                        height: 62,
                                        decoration: BoxDecoration(
                                          color: Colors.white.withValues(alpha: 0.14),
                                          shape: BoxShape.circle,
                                          border: Border.all(color: p.accent, width: 2),
                                        ),
                                        child: Icon(
                                          _playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
                                          size: 30,
                                          color: Colors.white,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    Padding(
                                      padding: const EdgeInsets.symmetric(horizontal: 20),
                                      child: Text(
                                        widget.lecture.title,
                                        textAlign: TextAlign.center,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          color: Colors.white70,
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          SliderTheme(
                            data: SliderThemeData(
                              activeTrackColor: p.accent,
                              inactiveTrackColor: p.divider,
                              thumbColor: p.accent,
                              trackHeight: 4,
                              overlayColor: p.accentSoft,
                              thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
                            ),
                            child: Slider(
                              value: _progress,
                              onChanged: (v) => setState(() => _progress = v),
                              onChangeEnd: (_) => _savePosition(),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            child: Row(
                              children: [
                                Text(
                                  '${(_progress * _durationMinutes).round()}m',
                                  style: TextStyle(fontSize: 11.5, color: p.textSecondary),
                                ),
                                const Spacer(),
                                Text(
                                  widget.lecture.duration,
                                  style: TextStyle(fontSize: 11.5, color: p.textMuted),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    Text(widget.lecture.title, style: Theme.of(context).textTheme.titleLarge),
                    const SizedBox(height: 4),
                    Text(
                      '${widget.lecture.faculty} · ${widget.batch.title}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 14),

                    Row(
                      children: [
                        Expanded(
                          child: SoftTap(
                            selected: done,
                            borderRadius: 99,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            onTap: () => app.toggleLectureCompleted(widget.lecture.id),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  done
                                      ? Icons.check_circle_rounded
                                      : Icons.check_circle_outline_rounded,
                                  size: 17,
                                  color: done ? p.success : p.textPrimary,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  done ? 'Completed' : 'Mark Complete',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w700,
                                    color: done ? p.success : p.textPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        SoftTap(
                          borderRadius: 99,
                          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                          onTap: () {
                            app.openPractice(2);
                            Navigator.popUntil(context, (r) => r.isFirst);
                          },
                          child: Row(
                            children: [
                              Icon(Icons.forum_outlined, size: 17, color: p.accent),
                              const SizedBox(width: 6),
                              Text(
                                'Ask Doubt',
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                  color: p.accent,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),

                    SoftSegmentedControl(
                      labels: const ['Summary', 'Live Poll', 'Live Chat'],
                      selectedIndex: _tab,
                      fontSize: 12,
                      onChanged: (i) => setState(() => _tab = i),
                    ),
                    const SizedBox(height: 14),

                    if (_tab == 0)
                      SoftSurface(
                        borderRadius: 24,
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              widget.lecture.summary,
                              style: Theme.of(context).textTheme.bodyMedium?.copyWith(height: 1.5),
                            ),
                            const SizedBox(height: 12),
                            const _TimestampRow(
                              time: '00:00',
                              title: 'Concept Warm-Up & Formula Recap',
                            ),
                            const _TimestampRow(
                              time: '14:20',
                              title: 'Core Derivation & Visual Intuition',
                            ),
                            const _TimestampRow(time: '38:45', title: 'High-Yield Exam Traps'),
                          ],
                        ),
                      )
                    else if (_tab == 1)
                      SoftSurface(
                        borderRadius: 24,
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SoftChip(
                              label: 'COMING SOON · POLL PREVIEW',
                              accent: true,
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              'Inside a hollow conducting sphere, electric field E is:',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 12),
                            ...List.generate(4, (i) {
                              const opts = ['Maximum', 'Zero', 'Constant > 0', 'Infinite'];
                              const pcts = [0.08, 0.74, 0.13, 0.05];
                              final picked = _pollPick == i;
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: SoftTap(
                                  selected: picked,
                                  borderRadius: 18,
                                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                                  onTap: () {
                                    app.triggerHaptic('select');
                                    setState(() => _pollPick = i);
                                  },
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Text(
                                            '${String.fromCharCode(65 + i)}. ${opts[i]}',
                                            style: TextStyle(
                                              fontSize: 13,
                                              fontWeight: FontWeight.w700,
                                              color: p.textPrimary,
                                            ),
                                          ),
                                          const Spacer(),
                                          if (_pollPick != null)
                                            Text(
                                              '${(pcts[i] * 100).round()}%',
                                              style: TextStyle(
                                                fontSize: 12,
                                                fontWeight: FontWeight.w800,
                                                color: i == 1 ? p.success : p.textMuted,
                                              ),
                                            ),
                                        ],
                                      ),
                                      if (_pollPick != null) ...[
                                        const SizedBox(height: 6),
                                        SoftProgressBar(
                                          value: pcts[i],
                                          height: 5,
                                          color: i == 1 ? p.success : p.accent,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              );
                            }),
                          ],
                        ),
                      )
                    else
                      SoftSurface(
                        borderRadius: 24,
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          children: [
                            ..._chatMsgs.map(
                              (m) => Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Row(
                                  children: [
                                    Text(
                                      '${m.$1}: ',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w800,
                                        color: p.accent,
                                      ),
                                    ),
                                    Expanded(
                                      child: Text(
                                        m.$2,
                                        style: TextStyle(fontSize: 12.5, color: p.textPrimary),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(
                                  child: SoftRecessed(
                                    borderRadius: 99,
                                    depth: 0.55,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                      vertical: 8,
                                    ),
                                    child: TextField(
                                      controller: _chatCtrl,
                                      textInputAction: TextInputAction.send,
                                      onSubmitted: (_) => _sendChat(app),
                                      style: TextStyle(fontSize: 12.5, color: p.textPrimary),
                                      decoration: InputDecoration(
                                        isDense: true,
                                        border: InputBorder.none,
                                        hintText: 'Say something in class...',
                                        hintStyle: TextStyle(fontSize: 12, color: p.textMuted),
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                SoftCircleButton(
                                  size: 40,
                                  icon: Icons.send_rounded,
                                  iconColor: p.accent,
                                  onTap: () => _sendChat(app),
                                ),
                              ],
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

class _TimestampRow extends StatelessWidget {
  const _TimestampRow({required this.time, required this.title});
  final String time;
  final String title;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          SoftChip(
            label: time,
            accent: true,
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              title,
              style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: p.textPrimary),
            ),
          ),
        ],
      ),
    );
  }
}


class _LectureProgress extends StatelessWidget {
  const _LectureProgress({required this.lessons});

  final List<Lecture> lessons;

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final p = SoftPalette.of(context);
    final done = lessons.where((l) => app.isLectureCompleted(l.id)).length;
    final chapters = lessons.map((l) => l.chapter).toSet();
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  chapters.length == 1
                      ? chapters.first
                      : app.isHindi
                          ? '${chapters.length} अध्याय'
                          : '${chapters.length} chapters',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              Text('$done/${lessons.length} ${app.isHindi ? "क्लास पूरी" : "classes complete"}'),
            ],
          ),
          const SizedBox(height: 10),
          LinearProgressIndicator(
            value: lessons.isEmpty ? 0 : done / lessons.length,
            backgroundColor: p.recessed,
            color: p.accent,
            borderRadius: BorderRadius.circular(6),
          ),
        ],
      ),
    );
  }
}

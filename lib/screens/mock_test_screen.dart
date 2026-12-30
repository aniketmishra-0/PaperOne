import '../widgets/reading_surface.dart';
import '../widgets/math_content.dart';
import '../widgets/one_ai_mark.dart';
import '../models/score_outlook.dart';
import '../services/paper_media.dart';
import 'dart:async';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/study_catalog.dart';
import 'test_briefing_screen.dart';

part 'test_result_screen.dart';
part 'exam_navigation.dart';
part 'exam_tools.dart';

class MockTestScreen extends StatefulWidget {
  const MockTestScreen({
    super.key,
    required this.test,
    this.resumeSession,
    this.practice = false,
    this.timed = true,
    this.negative = true,
    this.sectionTimers = true,
  });
  final bool practice, timed, negative, sectionTimers;

  final MockTest test;
  final Map<String, dynamic>? resumeSession;

  @override
  State<MockTestScreen> createState() => _MockTestScreenState();
}

class _MockTestScreenState extends State<MockTestScreen>
    with WidgetsBindingObserver {
  bool get _practice => _settings['practice'] ?? widget.practice;
  bool get _timed => !_practice || (_settings['timed'] ?? widget.timed);
  bool get _negative =>
      !_practice || (_settings['negative'] ?? widget.negative);
  bool get _sectionTimers =>
      _timed && (!_practice || (_settings['sections'] ?? widget.sectionTimers));
  late final Map _settings = widget.resumeSession?['settings'] as Map? ?? {};
  bool? _hindi;
  bool get _manual => !_practice && !widget.test.omr;
  Map<String, dynamic>? _prior;
  void _beginEdit() {
    if (!_manual) return;
    _prior ??= {
      'index': _index,
      'choice': _answers[_index],
      'multi': _multiAnswers[_index]?.toList(),
      'number': _numericAnswers[_index],
    };
  }

  void _discardEdit() {
    final prior = _prior;
    if (prior == null) return;
    final i = prior['index'] as int;
    _answers.remove(i);
    _multiAnswers.remove(i);
    _numericAnswers.remove(i);
    if (prior['choice'] != null) _answers[i] = prior['choice'];
    if (prior['multi'] != null) {
      _multiAnswers[i] = (prior['multi'] as List).cast<int>().toSet();
    }
    if (prior['number'] != null) _numericAnswers[i] = prior['number'];
    _numCtrls[i]?.text = _numericAnswers[i] ?? '';
    _prior = null;
  }

  Future<bool> _resolveDraft() async {
    if (_prior == null) return true;
    final i = _index;
    final save = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Save changes to Q${i + 1}?'),
        content: const Text('Only saved responses will be graded.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Discard changes'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Save response'),
          ),
        ],
      ),
    );
    if (!mounted || save == null || _submitted || i != _index) return false;
    _change(() {
      if (save) {
        _prior = null;
      } else {
        _discardEdit();
      }
    });
    return true;
  }

  void _advance(int? next, {bool review = false}) {
    _change(() {
      _prior = null;
      if (review) {
        _marked.add(_index);
      } else if (_manual) {
        _marked.remove(_index);
      }
    });
    if (next != null) {
      _jump(next);
    } else if (_sequential &&
        _sectionRemaining.values.where((s) => s > 0).length > 1) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Saved. Review this section until the next one unlocks.',
          ),
        ),
      );
    } else if (!review) {
      _confirmSubmit();
    }
  }

  double _font = 17;
  final _ink = <int, List<List<Offset>>>{};
  DateTime _lastTick = DateTime.now();
  int _elapsed = 0;
  final _bubbleChanges = ValueNotifier<int>(0);
  void _change(VoidCallback fn) {
    setState(fn);
    _persistProgress();
  }

  String _bubbleLabel(int j) => widget.test.examId.toLowerCase() == 'neet'
      ? '${j + 1}'
      : String.fromCharCode(65 + j);
  Future<void> _bubble(int i, int j, bool hi) async {
    if (_submitted || _locked(i)) return;
    if (!_practice) {
      if (_answers.containsKey(i)) return;
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(
            hi
                ? 'प्रश्न ${i + 1} · विकल्प ${_bubbleLabel(j)}'
                : 'Question ${i + 1} · Option ${_bubbleLabel(j)}',
          ),
          content: Text(
            hi
                ? 'गोला भरने के बाद उत्तर बदला नहीं जा सकता।'
                : 'Once filled, this OMR answer cannot be changed.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(hi ? 'वापस' : 'Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(hi ? 'गोला भरें' : 'Fill bubble'),
            ),
          ],
        ),
      );
      if (!mounted ||
          confirmed != true ||
          _submitted ||
          _locked(i) ||
          _answers.containsKey(i)) {
        return;
      }
    }
    _change(() {
      _visited.add(i);
      if (_answers[i] == j) {
        _answers.remove(i);
      } else {
        _answers[i] = j;
      }
    });
    _bubbleChanges.value++;
  }

  int _index = 0;
  final Map<int, int> _answers = {};
  final Map<int, Set<int>> _multiAnswers = {};
  final Map<int, String> _numericAnswers = {};
  final Map<int, TextEditingController> _numCtrls = {};
  final Set<int> _marked = {};
  final Set<int> _visited = {};
  late final Map<String, List<int>> _sections;
  final _strip = ScrollController();
  static const _numberWidth = 46.0;
  final Map<int, int> _qSeconds = {};
  final _clock = ValueNotifier<int>(0);
  int get _remainingSeconds => _clock.value;
  set _remainingSeconds(int seconds) => _clock.value = seconds;
  bool _paused = false;
  bool _shieldVisible = false;
  bool _submitted = false;
  int _violations = 0;
  static const int _maxViolations = 3;
  Timer? _timer;
  List<String> _sectionOrder = const [];
  final Map<String, int> _sectionRemaining = {};
  String get _activeSection => widget.test.questions[_index].subject;
  bool get _sequential =>
      !_practice &&
      (widget.test.banking || widget.test.examId == 'ssc') &&
      _sectionRemaining.isNotEmpty &&
      _sectionRemaining.length == _sections.length;
  bool _locked(int index) {
    final subject = widget.test.questions[index].subject;
    if (_sectionRemaining[subject] == 0) return true;
    if (!_sequential) return false;
    return _sectionOrder.firstWhere(
          (s) => _sectionRemaining[s]! > 0,
          orElse: () => '',
        ) !=
        subject;
  }

  _QuestionStatus _status(int i) {
    final prior = _prior;
    final answered = prior != null && prior['index'] == i
        ? prior['choice'] != null
        : _isQuestionAnswered(i);
    if (_marked.contains(i)) {
      return answered ? _QuestionStatus.both : _QuestionStatus.review;
    }
    if (answered) return _QuestionStatus.answered;
    return _visited.contains(i)
        ? _QuestionStatus.skipped
        : _QuestionStatus.unseen;
  }

  void _revealCurrent() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_strip.hasClients) return;
      final position = _strip.position;
      final middle = (_index + .5) * _numberWidth;
      _strip.jumpTo(
        (middle - position.viewportDimension / 2)
            .clamp(0.0, position.maxScrollExtent)
            .toDouble(),
      );
    });
  }

  int? _step(int direction) {
    for (
      int i = _index + direction;
      i >= 0 && i < widget.test.questions.length;
      i += direction
    ) {
      if (!_locked(i)) return i;
    }
    return null;
  }

  Future<void> _jump(int index) async {
    if (_locked(index) || _submitted) return;
    if (_prior != null && !await _resolveDraft()) return;
    if (!mounted || _submitted || _locked(index)) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _index = index;
      _visited.add(index);
    });
    _revealCurrent();
    _persistProgress();
  }

  void _tick([Timer? timer]) {
    if (!mounted || _submitted) return;
    final now = DateTime.now();
    if (_paused) {
      _lastTick = now;
      return;
    }
    var delta = now.difference(_lastTick).inSeconds;
    if (delta < 1) return;
    _lastTick = _lastTick.add(Duration(seconds: delta));
    while (delta > 0) {
      final section = _activeSection;
      final left = _sectionRemaining[section];
      final used = delta
          .clamp(0, left ?? delta)
          .clamp(0, _timed ? _remainingSeconds : delta);
      _elapsed += used;
      if (_timed) _remainingSeconds -= used;
      _qSeconds[_index] = (_qSeconds[_index] ?? 0) + used;
      delta -= used;
      if (left != null) _sectionRemaining[section] = left - used;
      if (_timed && _remainingSeconds <= 0) {
        _submitTest();
        return;
      }
      if (left == null || left > used) break;
      final next = _step(1) ?? _step(-1);
      if (next == null) {
        _submitTest();
        return;
      }
      final route = ModalRoute.of(context);
      if (route != null && !route.isCurrent) {
        Navigator.of(context).popUntil((r) => r == route);
      }
      _discardEdit();
      _jump(next);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$section time ended · $_activeSection')),
      );
    }
    setState(() {});
    if (_elapsed % 5 == 0) _persistProgress();
  }

  String get _timeLabel => _fmt(_timed ? _remainingSeconds : _elapsed);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    _remainingSeconds = widget.test.durationMinutes * 60;
    _sections = {};
    for (final (i, q) in widget.test.questions.indexed) {
      (_sections[q.subject] ??= []).add(i);
    }
    final secMins = widget.test.timers(practice: _practice);
    if (_sectionTimers && secMins != null && secMins.isNotEmpty) {
      final seen = <String>[];
      for (final q in widget.test.questions) {
        if (secMins.containsKey(q.subject) && !seen.contains(q.subject)) {
          seen.add(q.subject);
        }
      }
      if (seen.length > 1) {
        _sectionOrder = seen;
        for (final s in seen) {
          _sectionRemaining[s] = (secMins[s] ?? 5) * 60;
        }
      }
    }
    final resume = widget.resumeSession;
    if (resume != null &&
        resume['testId']?.toString() == widget.test.id &&
        widget.test.questions.isNotEmpty) {
      _elapsed =
          (_settings['elapsed'] as int?) ??
          (widget.test.durationMinutes * 60 -
              (resume['remainingSeconds'] as int? ??
                  widget.test.durationMinutes * 60));
      if (!_practice) {
        _lastTick =
            DateTime.tryParse(resume['savedAt']?.toString() ?? '') ?? _lastTick;
      }
      if (_settings['prior'] is Map) {
        _prior = Map<String, dynamic>.from(_settings['prior']);
      }
      _hindi = _settings['hindi'] as bool?;
      _font = (_settings['font'] as num?)?.toDouble() ?? 17;
      final idx = (resume['index'] as num?)?.toInt() ?? 0;
      _index = idx.clamp(0, widget.test.questions.length - 1);
      final rem = (resume['remainingSeconds'] as num?)?.toInt();
      if (rem != null && rem > 0) {
        _remainingSeconds = rem.clamp(1, widget.test.durationMinutes * 60);
      }
      if (resume['answers'] is Map) {
        (resume['answers'] as Map).forEach((k, v) {
          final ki = int.tryParse(k.toString());
          final vi = int.tryParse(v.toString());
          if (ki != null && vi != null) _answers[ki] = vi;
        });
      }
      if (resume['marked'] is List) {
        for (final item in resume['marked'] as List) {
          final mi = int.tryParse(item.toString());
          if (mi != null) _marked.add(mi);
        }
      }
      if (resume['visited'] is List) {
        _visited.addAll((resume['visited'] as List).whereType<int>());
      }
      if (resume['numericAnswers'] is Map) {
        (resume['numericAnswers'] as Map).forEach((k, v) {
          final ki = int.tryParse(k.toString());
          if (ki != null) _numericAnswers[ki] = v.toString();
        });
      }
      if (resume['multiAnswers'] is Map) {
        (resume['multiAnswers'] as Map).forEach((k, v) {
          final ki = int.tryParse(k.toString());
          if (ki != null && v is List) {
            final s = v
                .map((e) => int.tryParse(e.toString()))
                .whereType<int>()
                .toSet();
            if (s.isNotEmpty) _multiAnswers[ki] = s;
          }
        });
      }
      _violations = (resume['violations'] as int?) ?? 0;
      if (resume['questionSeconds'] is Map) {
        (resume['questionSeconds'] as Map).forEach((key, value) {
          final index = int.tryParse('$key');
          if (index != null && value is int) _qSeconds[index] = value;
        });
      }
      if (resume['sectionSeconds'] is Map) {
        for (final sec in _sectionOrder) {
          final left = resume['sectionSeconds'][sec];
          if (left is int) {
            _sectionRemaining[sec] = left.clamp(0, _sectionRemaining[sec]!);
          }
        }
        if (_locked(_index)) _index = _step(1) ?? _step(-1) ?? _index;
      }
    }
    if (widget.test.questions.isNotEmpty) {
      _visited
        ..addAll(_qSeconds.keys)
        ..addAll(_answers.keys)
        ..addAll(_marked)
        ..add(_index);
      _revealCurrent();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _tick();
        _persistProgress();
      });
      _timer = Timer.periodic(const Duration(seconds: 1), _tick);
    }
  }

  void _persistProgress({bool refresh = false}) {
    if (!mounted || _submitted || widget.test.questions.isEmpty) return;
    AppStateScope.of(context).saveTestProgress(
      testId: widget.test.id,
      index: _index,
      remainingSeconds: _remainingSeconds,
      answers: _answers,
      marked: _marked,
      visited: _visited,
      settings: {
        'prior': _prior,
        'practice': _practice,
        'timed': _timed,
        'negative': _negative,
        'sections': _sectionTimers,
        'elapsed': _elapsed,
        'font': _font,
        'hindi': _hindi,
      },
      numericAnswers: _numericAnswers,
      multiAnswers: _multiAnswers,
      questionSeconds: _qSeconds,
      sectionSeconds: _sectionRemaining,
      violations: _violations,
      refresh: refresh,
    );
  }

  bool _isQuestionAnswered(int i) {
    final q = widget.test.questions[i];
    if (q.type == QuestionType.multiCorrect) {
      return (_multiAnswers[i]?.isNotEmpty ?? false);
    }
    if (q.type == QuestionType.numeric) {
      return (_numericAnswers[i]?.trim().isNotEmpty ?? false);
    }
    return _answers.containsKey(i);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_submitted) return;
    if (state == AppLifecycleState.resumed && !_practice) _tick();
    if (_paused || _shieldVisible || _submitted || _practice) return;
    if (state == AppLifecycleState.inactive ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden) {
      _registerViolation();
    }
  }

  void _registerViolation() {
    if (!mounted) return;
    final route = ModalRoute.of(context);
    if (route != null && !route.isCurrent) {
      Navigator.of(context).popUntil((r) => r == route);
    }
    _violations++;
    if (_violations >= _maxViolations) {
      _submitTest();
      return;
    }
    setState(() => _shieldVisible = true);
    _persistProgress();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    _timer?.cancel();
    _strip.dispose();
    _clock.dispose();
    _bubbleChanges.dispose();
    for (final c in _numCtrls.values) {
      c.dispose();
    }
    super.dispose();
  }

  TextEditingController _numericControllerFor(int idx) {
    return _numCtrls.putIfAbsent(
      idx,
      () => TextEditingController(text: _numericAnswers[idx] ?? ''),
    );
  }

  String _fmt(int secs) {
    final h = (secs ~/ 3600).toString().padLeft(2, '0');
    final m = (secs ~/ 60 % 60).toString().padLeft(2, '0');
    final s = (secs % 60).toString().padLeft(2, '0');
    return secs >= 3600 ? '$h:$m:$s' : '$m:$s';
  }

  void _togglePause() {
    setState(() => _paused = true);
    _persistProgress();
    final p = SoftPalette.of(context);
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: SoftGlass(
          borderRadius: 30,
          blurSigma: 28,
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SoftRecessed(
                width: 62,
                height: 62,
                isCircle: true,
                depth: 0.7,
                child: Icon(Icons.pause_rounded, size: 28, color: p.accent),
              ),
              const SizedBox(height: 14),
              Text('Test Paused', style: Theme.of(ctx).textTheme.titleLarge),
              const SizedBox(height: 6),
              Text(
                '${_answers.length} of ${widget.test.questions.length} answered · $_timeLabel',
                style: Theme.of(ctx).textTheme.bodySmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              SoftTap(
                borderRadius: 99,
                elevation: 0.65,
                padding: const EdgeInsets.symmetric(vertical: 13),
                onTap: () {
                  Navigator.pop(ctx);
                  if (mounted) setState(() => _paused = false);
                },
                child: Center(
                  child: Text(
                    'Resume Test',
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: p.accent,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              GestureDetector(
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() => _paused = false);
                  _confirmSubmit();
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Text(
                    'Submit Test Now',
                    style: TextStyle(
                      fontSize: 12.5,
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
    ).whenComplete(() {
      if (mounted && _paused) setState(() => _paused = false);
    });
  }

  void _confirmExit() {
    if (!_practice) {
      _confirmSubmit();
      return;
    }
    final p = SoftPalette.of(context);
    final canResume = AppStateScope.of(
      context,
    ).allTests.any((test) => test.id == widget.test.id);
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        child: SoftGlass(
          borderRadius: 28,
          blurSigma: 28,
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Exit Test?', style: Theme.of(ctx).textTheme.titleLarge),
              const SizedBox(height: 8),
              Text(
                'You have answered ${_answers.length} of ${widget.test.questions.length} questions.',
                textAlign: TextAlign.center,
                style: Theme.of(ctx).textTheme.bodySmall,
              ),
              const SizedBox(height: 18),
              SoftTap(
                borderRadius: 99,
                elevation: 0.6,
                padding: const EdgeInsets.symmetric(vertical: 12),
                onTap: () => Navigator.pop(ctx),
                child: Center(
                  child: Text(
                    'Stay in Exam',
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: p.accent,
                    ),
                  ),
                ),
              ),
              if (canResume)
                TextButton(
                  onPressed: () {
                    _timer?.cancel();
                    _persistProgress(refresh: true);
                    Navigator.pop(ctx);
                    Navigator.pop(context);
                  },
                  child: const Text('Save & exit'),
                ),
              const SizedBox(height: 8),
              GestureDetector(
                onTap: () {
                  _timer?.cancel();
                  AppStateScope.of(context).clearSavedTestProgress();
                  Navigator.pop(ctx);
                  Navigator.pop(context);
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Text(
                    'Discard & Exit',
                    style: TextStyle(
                      fontSize: 12.5,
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

  Future<void> _confirmSubmit() async {
    if (_submitted) return;
    FocusScope.of(context).unfocus();
    final hi = _hindi ?? AppStateScope.of(context).isHindi;
    final total = widget.test.questions.length;
    final indices = List.generate(total, (i) => i);
    final unanswered = indices.where((i) => !_isQuestionAnswered(i)).toList();
    final marked = indices.where(_marked.contains).toList();
    final notSeen = indices.where((i) => !_visited.contains(i)).length;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) {
        Widget revisit(String label, List<int> list) {
          final available = list.where((i) => !_locked(i));
          return ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(label),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '${list.length}',
                  style: Theme.of(ctx).textTheme.titleMedium,
                ),
                if (available.isNotEmpty)
                  const Icon(Icons.chevron_right_rounded),
              ],
            ),
            onTap: available.isEmpty
                ? null
                : () {
                    Navigator.pop(ctx, false);
                    _jump(available.first);
                  },
          );
        }

        return AlertDialog(
          scrollable: true,
          backgroundColor: SoftPalette.of(ctx).surface,
          title: Text(
            hi ? 'जमा करने से पहले जाँचें' : 'Review before submitting',
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                hi
                    ? '$total में से ${total - unanswered.length} के उत्तर दिए'
                    : '${total - unanswered.length} of $total answered',
              ),
              if (_prior != null)
                Text(
                  hi
                      ? 'जमा करने पर वर्तमान उत्तर भी सहेजा जाएगा।'
                      : 'Confirming also saves the current response.',
                ),
              revisit(hi ? 'बिना उत्तर वाले प्रश्न' : 'Unanswered', unanswered),
              revisit(hi ? 'समीक्षा के लिए' : 'Marked for review', marked),
              if (notSeen > 0)
                Text(
                  hi
                      ? '$notSeen प्रश्न अभी नहीं देखे गए।'
                      : '$notSeen questions not visited.',
                ),
              if (marked.isNotEmpty)
                Text(
                  hi
                      ? 'समीक्षा वाले उत्तर भी गिने जाएंगे।'
                      : 'Marked answers will be scored.',
                ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(hi ? 'वापस जाएँ' : 'Keep working'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(hi ? 'जमा करें' : 'Confirm submission'),
            ),
          ],
        );
      },
    );
    if (mounted && confirmed == true) {
      _prior = null;
      _submitTest();
    }
  }

  void _submitTest() {
    if (_submitted) return;
    _submitted = true;
    _discardEdit();
    _timer?.cancel();
    // Expiry can occur while the palette or the confirmation dialog is open.
    final route = ModalRoute.of(context);
    if (route != null && !route.isCurrent) {
      Navigator.of(context).popUntil((r) => r == route);
    }
    double score = 0;
    int correct = 0;
    int incorrect = 0;
    int unanswered = 0;
    for (final (i, q) in widget.test.questions.indexed) {
      final grade = q.grade(
        choice: _answers[i],
        numeric: _numericAnswers[i],
        multiple: _multiAnswers[i],
      );
      if (_negative || grade.marks > 0) score += grade.marks;
      if (grade.credited) {
        correct++;
      } else if (grade.status == AnswerStatus.wrong) {
        incorrect++;
      } else {
        unanswered++;
      }
    }

    final app = AppStateScope.of(context);
    app.triggerHaptic('medium');
    app.clearSavedTestProgress();
    final attempt = TestAttempt(
      testId: widget.test.id,
      testTitle: widget.test.title,
      completedAt: DateTime.now(),
      score: score.clamp(
        -widget.test.totalMarks.toDouble(),
        widget.test.totalMarks.toDouble(),
      ),
      totalMarks: widget.test.totalMarks.toDouble(),
      correct: correct,
      incorrect: incorrect,
      unanswered: unanswered,
      timeTakenSeconds: _elapsed,
      mode: _practice ? 'practice' : 'exam',
      negative: _negative,
      timed: _timed,
      sectionTimers: _sectionTimers,
      accountId: app.localProfile,
      answers: Map<int, int>.from(_answers),
      numericAnswers: Map.of(_numericAnswers),
      multiAnswers: _multiAnswers.map((i, picks) => MapEntry(i, Set.of(picks))),
      violations: _violations,
      questionSeconds: Map.of(_qSeconds),
      marked: Set.of(_marked),
    );

    app.recordMistakes(widget.test, attempt, _qSeconds);
    app.addAttempt(attempt);
    Navigator.pushReplacement(
      context,
      MaterialPageRoute<void>(
        builder: (_) => TestResultScreen(test: widget.test, attempt: attempt),
      ),
    );
  }

  Widget _palette(bool hi, {VoidCallback? close}) => _ExamPalette(
    sections: _sections,
    subject: _activeSection,
    current: _index,
    status: _status,
    locked: _locked,
    hindi: hi,
    close: close,
    clock: close == null || !_timed
        ? null
        : ValueListenableBuilder<int>(
            valueListenable: _clock,
            builder: (_, value, _) => Text(
              _fmt(value),
              style: const TextStyle(
                fontWeight: FontWeight.w700,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ),
    onSelect: (i) {
      close?.call();
      _jump(i);
    },
  );

  void _openPalette() {
    FocusScope.of(context).unfocus();
    final hi = _hindi ?? AppStateScope.of(context).isHindi;
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
      transitionDuration: const Duration(milliseconds: 210),
      transitionBuilder: (_, animation, _, child) => SlideTransition(
        position: Tween(
          begin: const Offset(1, 0),
          end: Offset.zero,
        ).chain(CurveTween(curve: Curves.easeOutCubic)).animate(animation),
        child: child,
      ),
      pageBuilder: (ctx, _, _) => Align(
        alignment: Alignment.centerRight,
        child: SizedBox(
          width: (MediaQuery.sizeOf(ctx).width * .9)
              .clamp(0.0, 392.0)
              .toDouble(),
          child: Material(
            color: SoftPalette.of(ctx).surface,
            child: SafeArea(
              child: _palette(hi, close: () => Navigator.pop(ctx)),
            ),
          ),
        ),
      ),
    );
  }

  void _clearResponse() {
    _beginEdit();
    setState(() {
      _answers.remove(_index);
      _numericAnswers.remove(_index);
      _multiAnswers.remove(_index);
      _numCtrls[_index]?.clear();
    });
    _persistProgress();
  }

  void _select(int i) {
    _beginEdit();
    AppStateScope.of(context).triggerHaptic('select');
    setState(() {
      if (widget.test.questions[_index].type == QuestionType.multiCorrect) {
        final picks = _multiAnswers.putIfAbsent(_index, () => {});
        if (!picks.remove(i)) picks.add(i);
        if (picks.isEmpty) {
          _multiAnswers.remove(_index);
          _answers.remove(_index);
        } else {
          _answers[_index] = picks.first;
        }
      } else if (_answers[_index] == i) {
        _answers.remove(_index);
      } else {
        _answers[_index] = i;
      }
    });
    _persistProgress();
  }

  Widget _choice(Question q, int i, bool hi) {
    final p = SoftPalette.of(context);
    final multiple = q.type == QuestionType.multiCorrect;
    final picked = multiple
        ? (_multiAnswers[_index]?.contains(i) ?? false)
        : _answers[_index] == i;
    final label = _optionText(q, i, hi).trim();
    final letter = String.fromCharCode(65 + i);
    final hasImage =
        (i < (q.optionImages?.length ?? 0) && q.optionImages![i] != null) ||
        (i < (q.optionImageUrls?.length ?? 0) &&
            (q.optionImageUrls![i]?.isNotEmpty ?? false));
    final icon = multiple
        ? (picked
              ? Icons.check_box_rounded
              : Icons.check_box_outline_blank_rounded)
        : (picked
              ? Icons.radio_button_checked_rounded
              : Icons.radio_button_unchecked_rounded);
    return Semantics(
      checked: picked,
      inMutuallyExclusiveGroup: !multiple,
      child: SoftTap(
        selected: picked,
        onTap: () => _select(i),
        elevation: .24,
        borderRadius: 9,
        color: picked ? p.recessed : (p.isDark ? p.surface : Colors.white),
        child: Container(
          constraints: const BoxConstraints(minHeight: 50),
          decoration: BoxDecoration(
            border: Border.all(
              color: picked ? p.accent : p.divider,
              width: picked ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(9),
          ),
          padding: const EdgeInsets.fromLTRB(0, 8, 13, 8),
          child: Row(
            children: [
              SizedBox(
                width: 42,
                child: Text(
                  '${i + 1}',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    color: p.textSecondary,
                    fontSize: 14,
                  ),
                ),
              ),
              Container(width: 1, height: 23, color: p.divider),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (hasImage) _optionPicture(context, q, i),
                    if (!hasImage || (label.isNotEmpty && label != letter))
                      (q.optionBlocks != null &&
                              i < q.optionBlocks!.length &&
                              q.optionBlocks![i].isNotEmpty)
                          ? MathContentBlocks(
                              blocks: q.optionBlocks![i],
                              style: TextStyle(
                                fontSize: _font - 1,
                                height: 1.4,
                                color: p.textPrimary,
                                fontWeight: picked
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                              ),
                            )
                          : MathText(
                              label.isEmpty ? letter : label,
                              style: TextStyle(
                                fontSize: _font - 1,
                                height: 1.4,
                                color: p.textPrimary,
                                fontWeight: picked
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                              ),
                            ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(icon, size: 21, color: picked ? p.accent : p.textSecondary),
            ],
          ),
        ),
      ),
    );
  }

  void _keypad() {
    final ctrl = _numericControllerFor(_index);
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ValueListenableBuilder<TextEditingValue>(
                valueListenable: ctrl,
                builder: (_, v, _) => Text(
                  v.text.isEmpty ? 'Enter number' : v.text,
                  style: Theme.of(ctx).textTheme.titleLarge,
                ),
              ),
              for (final row in [
                ['7', '8', '9', '⌫'],
                ['4', '5', '6', '±'],
                ['1', '2', '3', '.'],
                ['Clear', '0', 'Done'],
              ])
                Row(
                  children: [
                    for (final key in row)
                      Expanded(
                        child: TextButton(
                          onPressed: () {
                            var v = ctrl.text;
                            if (key == 'Done') {
                              Navigator.pop(ctx);
                              return;
                            }
                            if (key == 'Clear') {
                              v = '';
                            } else if (key == '⌫') {
                              if (v.isNotEmpty) {
                                v = v.substring(0, v.length - 1);
                              }
                            } else if (key == '±') {
                              v = v.startsWith('-') ? v.substring(1) : '-$v';
                            } else if (key != '.' || !v.contains('.')) {
                              v += key;
                            }
                            ctrl.text = v;
                            _numberChanged(v);
                          },
                          child: Text(
                            key,
                            style: const TextStyle(fontSize: 18),
                          ),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }

  void _numberChanged(String v) {
    _beginEdit();
    _change(() {
      if (double.tryParse(v.trim())?.isFinite != true) {
        _numericAnswers.remove(_index);
        _answers.remove(_index);
      } else {
        _numericAnswers[_index] = v.trim();
        _answers[_index] = -1;
      }
    });
  }

  Widget _numberField(bool hi) {
    return SoftRecessed(
      depth: .42,
      borderRadius: 9,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      child: TextField(
        readOnly: widget.test.examId == 'jee',
        onTap: widget.test.examId == 'jee' ? _keypad : null,
        controller: _numericControllerFor(_index),
        keyboardType: const TextInputType.numberWithOptions(
          decimal: true,
          signed: true,
        ),
        decoration: InputDecoration(
          hintText: hi ? 'अपना उत्तर लिखें' : 'Enter your answer',
          border: InputBorder.none,
        ),
        onChanged: _numberChanged,
      ),
    );
  }

  Widget _action(
    String label,
    VoidCallback? onTap, {
    bool primary = false,
    bool small = false,
  }) {
    final p = SoftPalette.of(context);
    return Semantics(
      button: true,
      enabled: onTap != null,
      child: SoftTap(
        onTap: onTap,
        height: small ? 40 : 46,
        borderRadius: 9,
        elevation: onTap == null ? 0 : .38,
        color: primary ? p.accent : p.surface,
        padding: EdgeInsets.symmetric(horizontal: small ? 14 : 10),
        child: Center(
          widthFactor: 1,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: small ? 13 : 14,
                color: primary
                    ? p.onAccent
                    : onTap == null
                    ? p.textMuted
                    : p.textPrimary,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _header(bool hi, bool wide) {
    final p = SoftPalette.of(context);
    final questions = widget.test.questions;
    return Column(
      children: [
        Row(
          children: [
            Icon(Icons.timer_outlined, size: 21, color: p.textPrimary),
            const SizedBox(width: 7),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    label: _timed ? (hi ? 'शेष समय' : 'Time left') : 'Elapsed',
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        _timeLabel,
                        style: TextStyle(
                          color: p.textPrimary,
                          fontSize: 18,
                          height: 1.15,
                          fontWeight: FontWeight.w800,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ),
                  ),
                  Text(
                    _activeSection,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: p.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            if (_practice)
              IconButton(
                tooltip: hi ? 'विराम' : 'Pause',
                onPressed: _togglePause,
                icon: Icon(Icons.pause_rounded, size: 21, color: p.textPrimary),
              ),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 112),
              child: _action(
                hi ? 'जमा करें' : 'Submit test',
                _confirmSubmit,
                primary: true,
                small: true,
              ),
            ),
            IconButton(
              tooltip: hi ? 'विकल्प' : 'Reading & tools',
              onPressed: () => _tools(hi),
              icon: Icon(Icons.more_vert_rounded, color: p.textPrimary),
            ),
          ],
        ),
        if (_sections.length > 1)
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  for (final section in _sections.entries)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: SoftChip(
                        label: _sectionRemaining.containsKey(section.key)
                            ? '${section.key}  ${_fmt(_sectionRemaining[section.key]!)}'
                            : section.key,
                        icon: _locked(section.value.first)
                            ? Icons.lock_outline_rounded
                            : null,
                        isActive: _activeSection == section.key,
                        onTap:
                            _locked(section.value.first) ||
                                _activeSection == section.key
                            ? null
                            : () => _jump(section.value.first),
                      ),
                    ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 4),
        SizedBox(
          height: 48,
          child: Row(
            children: [
              Expanded(
                child: ListView.builder(
                  controller: _strip,
                  itemExtent: _numberWidth,
                  scrollDirection: Axis.horizontal,
                  itemCount: questions.length,
                  itemBuilder: (_, i) => _QuestionNumber(
                    index: i,
                    status: _status(i),
                    current: _index == i,
                    locked: _locked(i),
                    hindi: hi,
                    onTap: () => _jump(i),
                  ),
                ),
              ),
              if (widget.test.omr)
                TextButton(onPressed: () => _omr(hi), child: const Text('OMR')),
              if (!wide) ...[
                const SizedBox(width: 4),
                Container(height: 26, width: 1, color: p.divider),
                IconButton(
                  tooltip: hi ? 'प्रश्न सूची' : 'Question palette',
                  onPressed: _openPalette,
                  icon: Icon(Icons.grid_view_rounded, color: p.textPrimary),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 6),
        Divider(height: 1, color: p.divider),
      ],
    );
  }

  Widget _paper(bool hi, bool wide) {
    final p = SoftPalette.of(context);
    final q = widget.test.questions[_index];
    final total = widget.test.questions.length;
    final previous = _step(-1);
    final next = _step(1);
    final marked = _marked.contains(_index);
    final hasImage = q.imageBytes != null || (q.imageUrl?.isNotEmpty ?? false);
    final prompt = _prompt(q, hi).trim();
    final type = switch (q.type) {
      QuestionType.numeric => hi ? 'संख्यात्मक' : 'Numerical',
      QuestionType.multiCorrect =>
        hi ? 'एक या अधिक चुनें' : 'MULTI-CORRECT · Select one or more',
      QuestionType.mcq => hi ? 'एक चुनें' : 'Single choice',
    };
    final penalty = !_negative || q.negativeMarks == 0
        ? '0'
        : '−${formatMarks(q.negativeMarks)}';
    final metaStyle = TextStyle(
      fontSize: 12,
      fontWeight: FontWeight.w600,
      color: p.textSecondary,
    );
    final smallHeight =
        MediaQuery.sizeOf(context).height -
            MediaQuery.viewInsetsOf(context).bottom <
        430;
    final header = _header(hi, wide);
    return Padding(
      padding: EdgeInsets.fromLTRB(wide ? 24 : 14, 6, wide ? 24 : 14, 8),
      child: Column(
        children: [
          if (!smallHeight) header,
          Expanded(
            child: GestureDetector(
              onHorizontalDragEnd: !_practice
                  ? null
                  : (details) {
                      final speed = details.primaryVelocity ?? 0;
                      if (speed.abs() < 240) return;
                      final to = speed < 0 ? next : previous;
                      if (to != null) _jump(to);
                    },
              child: ListView(
                key: ValueKey(_index),
                primary: false,
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                padding: const EdgeInsets.only(bottom: 14),
                children: [
                  if (smallHeight) header,
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          hi
                              ? 'प्रश्न ${_index + 1} / $total'
                              : 'Question ${_index + 1} of $total',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: p.textPrimary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Icon(
                        Icons.schedule_rounded,
                        size: 14,
                        color: p.textSecondary,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _fmt(_qSeconds[_index] ?? 0),
                        style: metaStyle.copyWith(
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 12,
                    runSpacing: 5,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(type, style: metaStyle),
                      Text(
                        '${hi ? "अंक" : "Marks"}  +${formatMarks(q.marks)}  /  $penalty',
                        style: metaStyle,
                      ),
                      if (hasImage)
                        Text(
                          hi
                              ? 'चित्र पर टैप करके बड़ा करें'
                              : 'Tap image to zoom',
                          style: metaStyle,
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (q.passageText != null && q.passageText!.trim().isNotEmpty)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: p.recessed,
                        border: Border(
                          left: BorderSide(color: p.accent, width: 3),
                        ),
                      ),
                      child: MathText(
                        q.passageText!,
                        style: TextStyle(
                          fontSize: _font - 1.5,
                          height: 1.5,
                          color: p.textPrimary,
                        ),
                      ),
                    ),
                  if (q.contentBlocks != null && q.contentBlocks!.isNotEmpty)
                    MathContentBlocks(
                      blocks: q.contentBlocks!,
                      style: TextStyle(
                        fontSize: _font,
                        height: 1.48,
                        color: p.textPrimary,
                        fontWeight: FontWeight.w500,
                      ),
                      imageBuilder: (ctx, url, _) =>
                          _picture(ctx, null, url, zoomable: true),
                    )
                  else ...[
                    if (hasImage)
                      _picture(
                        context,
                        q.imageBytes,
                        q.imageUrl,
                        zoomable: true,
                      ),
                    if (prompt.isNotEmpty)
                      MathText(
                        prompt,
                        style: TextStyle(
                          fontSize: _font,
                          height: 1.48,
                          color: p.textPrimary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                  ],
                  const SizedBox(height: 4),
                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      if (_manual)
                        TextButton.icon(
                          onPressed: () => _advance(next, review: true),
                          icon: Icon(
                            marked ? Icons.flag : Icons.outlined_flag,
                            size: 18,
                          ),
                          label: Text(
                            hi
                                ? 'समीक्षा और आगे'
                                : next == null
                                ? 'Save & mark'
                                : 'Mark for Review & Next',
                            style: const TextStyle(fontSize: 12),
                          ),
                        )
                      else
                        Semantics(
                          checked: marked,
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () {
                              AppStateScope.of(context).triggerHaptic('select');
                              setState(() {
                                if (!_marked.remove(_index)) {
                                  _marked.add(_index);
                                }
                              });
                              _persistProgress();
                            },
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(minHeight: 46),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    marked
                                        ? Icons.check_box_rounded
                                        : Icons.check_box_outline_blank_rounded,
                                    size: 20,
                                    color: marked ? p.accent : p.textSecondary,
                                  ),
                                  const SizedBox(width: 7),
                                  Flexible(
                                    child: Text(
                                      hi
                                          ? 'समीक्षा के लिए रखें'
                                          : 'Mark for Review',
                                      style: metaStyle.copyWith(
                                        fontSize: 13,
                                        color: p.textPrimary,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      if (!widget.test.omr || _practice)
                        TextButton(
                          onPressed: _isQuestionAnswered(_index)
                              ? _clearResponse
                              : null,
                          style: TextButton.styleFrom(
                            foregroundColor: p.textPrimary,
                            disabledForegroundColor: p.textMuted,
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                          ),
                          child: Text(
                            hi ? 'उत्तर हटाएँ' : 'Clear Response',
                            style: const TextStyle(fontSize: 12),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 5),
                  if (_prior != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(
                        hi ? 'अभी सहेजा नहीं गया' : 'Unsaved response',
                        style: metaStyle,
                      ),
                    ),
                  if (widget.test.omr)
                    _omrRow(_index, hi)
                  else if (q.type == QuestionType.numeric)
                    _numberField(hi)
                  else
                    for (var i = 0; i < q.options.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 9),
                        child: _choice(q, i, hi),
                      ),
                  if (_practice)
                    Wrap(
                      alignment: WrapAlignment.spaceEvenly,
                      children: [
                        TextButton.icon(
                          onPressed: () => _hint(q, hi),
                          icon: const Icon(Icons.lightbulb_outline, size: 18),
                          label: Text(hi ? 'OneAI संकेत' : 'OneAI hint'),
                        ),
                        TextButton.icon(
                          onPressed: () => _solution(q, hi),
                          icon: const Icon(Icons.menu_book_outlined, size: 18),
                          label: Text(hi ? 'हल' : 'Solution'),
                        ),
                      ],
                    ),
                ],
              ),
            ),
          ),
          Divider(height: 1, color: p.divider),
          const SizedBox(height: 9),
          Row(
            children: [
              Expanded(
                flex: 4,
                child: _action(
                  hi ? 'पिछला' : 'Previous',
                  previous == null ? null : () => _jump(previous),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                flex: 6,
                child: _action(
                  next == null
                      ? (_sequential &&
                                _sectionRemaining.values
                                        .where((s) => s > 0)
                                        .length >
                                    1
                            ? (hi ? 'सहेजें' : 'Save response')
                            : (hi ? 'सहेजें और जाँचें' : 'Save & Review'))
                      : (hi ? 'सहेजें और आगे बढ़ें' : 'Save & Next'),
                  () => _advance(next),
                  primary: true,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final app = AppStateScope.of(context);
    if (widget.test.questions.isEmpty) {
      return Scaffold(
        backgroundColor: p.background,
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: SoftSurface(
                borderRadius: 28,
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.assignment_late_outlined,
                      size: 40,
                      color: p.accent,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'No questions in this test',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 16),
                    SoftTap(
                      borderRadius: 99,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 20,
                        vertical: 11,
                      ),
                      onTap: () => Navigator.pop(context),
                      child: Text(
                        'Go Back',
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          color: p.accent,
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
    final text = Theme.of(context).textTheme;
    final hi = _hindi ?? app.isHindi;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_shieldVisible) _confirmExit();
      },
      child: Scaffold(
        backgroundColor: p.isDark ? p.background : Colors.white,
        body: Stack(
          children: [
            SafeArea(
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 1200),
                  child: LayoutBuilder(
                    builder: (_, constraints) {
                      final wide = constraints.maxWidth >= 900;
                      return Row(
                        children: [
                          Expanded(child: _paper(hi, wide)),
                          if (wide)
                            Container(
                              width: 328,
                              color: p.surface,
                              child: _palette(hi),
                            ),
                        ],
                      );
                    },
                  ),
                ),
              ),
            ),
            Positioned.fill(
              child: IgnorePointer(
                child: Opacity(
                  opacity: .012,
                  child: Transform.rotate(
                    angle: -.42,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: List.generate(
                        4,
                        (_) => Text(
                          '${app.userEmail}  ·  PAPERONE PROCTORED',
                          maxLines: 1,
                          overflow: TextOverflow.visible,
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            color: p.textPrimary,
                            letterSpacing: 1.1,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            if (_shieldVisible)
              Positioned.fill(
                child: ColoredBox(
                  color: p.background,
                  child: Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(24),
                      child: SoftSurface(
                        borderRadius: 28,
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.shield_outlined,
                              size: 38,
                              color: p.textPrimary,
                            ),
                            const SizedBox(height: 14),
                            Text('Proctoring alert', style: text.titleLarge),
                            const SizedBox(height: 10),
                            Text(
                              'Warning $_violations of $_maxViolations. Stay in the exam to avoid automatic submission.',
                              textAlign: TextAlign.center,
                            ),
                            const SizedBox(height: 18),
                            CatalogAction(
                              'Return to exam',
                              onTap: () {
                                SystemChrome.setEnabledSystemUIMode(
                                  SystemUiMode.immersiveSticky,
                                );
                                setState(() => _shieldVisible = false);
                              },
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _RoundAction extends StatelessWidget {
  const _RoundAction(this.label, this.icon, this.onTap, {this.size = 42});
  final String label;
  final IconData icon;
  final VoidCallback? onTap;
  final double size;
  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    return Semantics(
      label: label,
      button: true,
      enabled: onTap != null,
      child: SoftTap(
        onTap: onTap,
        elevation: onTap == null ? 0 : .6,
        width: size,
        height: size,
        isCircle: true,
        child: Icon(
          icon,
          size: 20,
          color: onTap == null ? p.textMuted : p.textPrimary,
        ),
      ),
    );
  }
}

String _prompt(Question q, bool hi) =>
    hi && q.textHi?.isNotEmpty == true ? q.textHi! : q.text;
String _optionText(Question q, int i, bool hi) {
  if (hi && i < (q.optionsHi?.length ?? 0) && q.optionsHi![i].isNotEmpty) {
    return q.optionsHi![i];
  }
  return q.options[i];
}

Widget _optionPicture(BuildContext context, Question q, int i) => _picture(
  context,
  i < (q.optionImages?.length ?? 0) ? q.optionImages![i] : null,
  i < (q.optionImageUrls?.length ?? 0) ? q.optionImageUrls![i] : null,
  zoomable: true,
);
Widget revisionImage(
  BuildContext context,
  Question q, {
  bool solution = false,
}) => _picture(
  context,
  solution ? q.explanationImageBytes : q.imageBytes,
  solution ? q.explanationImageUrl : q.imageUrl,
  zoomable: true,
);

Widget _picture(
  BuildContext context,
  Uint8List? bytes,
  String? url, {
  bool zoomable = false,
}) {
  if (bytes == null && (url == null || url.isEmpty)) {
    return const SizedBox.shrink();
  }
  final imageUrl = url ?? '';
  final file = bytes == null && !imageUrl.startsWith('asset://')
      ? PaperMedia.local(imageUrl)
      : null;
  final ImageProvider source = bytes != null
      ? MemoryImage(bytes)
      : imageUrl.startsWith('asset://')
      ? AssetImage(imageUrl.substring('asset://'.length))
      : file != null
      ? FileImage(file)
      : NetworkImage(imageUrl);
  final picture = PaperImage(
    source: source,
    dark: SoftPalette.of(context).isDark,
  );
  if (!zoomable) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxHeight: 180),
        child: picture,
      ),
    );
  }
  return Semantics(
    button: true,
    label: AppStateScope.of(context).isHindi ? 'चित्र बड़ा करें' : 'Zoom image',
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _showZoomableImage(context, source),
      child: picture,
    ),
  );
}

Future<void> _showZoomableImage(
  BuildContext context,
  ImageProvider source,
) async {
  final palette = SoftPalette.of(context);
  final hi = AppStateScope.of(context).isHindi;
  var original = false;
  await showDialog<void>(
    context: context,
    barrierColor: Colors.black.withValues(alpha: .88),
    builder: (dialogContext) => StatefulBuilder(
      builder: (_, refresh) {
        final dark = palette.isDark && !original;
        return Dialog(
          backgroundColor: dark ? palette.background : Colors.white,
          insetPadding: const EdgeInsets.all(12),
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
          child: SizedBox(
            width: double.infinity,
            height: MediaQuery.sizeOf(dialogContext).height * .85,
            child: Column(
              children: [
                ColoredBox(
                  color: palette.surface,
                  child: Row(
                    children: [
                      const SizedBox(width: 15),
                      Expanded(
                        child: Text(
                          hi
                              ? 'ज़ूम के लिए दो बार टैप करें'
                              : 'Double-tap to zoom',
                          style: TextStyle(
                            color: palette.textSecondary,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      if (palette.isDark)
                        TextButton.icon(
                          icon: Icon(
                            original
                                ? Icons.dark_mode_outlined
                                : Icons.image_outlined,
                            size: 16,
                          ),
                          label: Text(
                            original
                                ? (hi ? 'डार्क मोड' : 'Dark mode')
                                : (hi ? 'मूल चित्र' : 'Original'),
                          ),
                          onPressed: () => refresh(() => original = !original),
                        ),
                      IconButton(
                        tooltip: MaterialLocalizations.of(
                          dialogContext,
                        ).closeButtonTooltip,
                        onPressed: () => Navigator.pop(dialogContext),
                        icon: Icon(
                          Icons.close_rounded,
                          color: palette.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: ClipRect(
                    child: _ZoomSurface(
                      child: SizedBox.expand(
                        child: PaperImage(
                          source: source,
                          dark: dark,
                          expanded: true,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

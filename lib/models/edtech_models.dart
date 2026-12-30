import 'dart:typed_data';

class ExamTarget {
  const ExamTarget({
    required this.id,
    required this.name,
    required this.shortName,
    required this.subtitle,
    this.subExams = const [],
    this.stages = const [],
    this.daysLeft = 90,
    this.learners = '',
  });

  final String id;
  final String name;
  final String shortName;
  final String subtitle;
  final List<String> subExams;
  final List<String> stages;
  final int daysLeft;
  final String learners;
}

class Lecture {
  const Lecture({
    required this.id,
    required this.title,
    required this.duration,
    required this.subject,
    required this.chapter,
    required this.faculty,
    required this.hasDpp,
    required this.hasNotes,
    required this.summary,
    this.isLive = false,
  });

  final String id;
  final String title;
  final String duration;
  final String subject;
  final String chapter;
  final String faculty;
  final bool hasDpp;
  final bool hasNotes;
  final String summary;
  final bool isLive;
}

class BatchCourse {
  const BatchCourse({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.examId,
    required this.subjects,
    required this.facultyName,
    required this.facultyInitials,
    required this.price,
    required this.originalPrice,
    required this.isFree,
    required this.rating,
    required this.studentsLabel,
    required this.dppCount,
    required this.testCount,
    required this.language,
    required this.startDate,
    required this.lectures,
    this.isLiveNow = false,
    this.batchCode = '',
    this.batchType = 'REGULAR',
    this.batchMode = 'ONLINE',
    this.thumbnailUrl = '',
    this.highlights = const [],
    this.attachedTestIds = const [],
    this.plans = const [],
    this.homework = const [],
    this.announcements = const [],
    this.faqs = const [],
  });

  final String id;
  final String title;
  final String subtitle;
  final String examId;
  final List<String> subjects;
  final String facultyName;
  final String facultyInitials;
  final int price;
  final int originalPrice;
  final bool isFree;
  final double rating;
  final String studentsLabel;
  final int dppCount;
  final int testCount;
  final String language;
  final String startDate;
  final List<Lecture> lectures;
  final bool isLiveNow;
  final String batchCode;
  final String batchType;
  final String batchMode;
  final String thumbnailUrl;
  final List<String> highlights;
  final List<String> attachedTestIds;
  final List<Map<String, dynamic>> plans;
  final List<Map<String, dynamic>> homework;
  final List<Map<String, dynamic>> announcements;
  final List<Map<String, dynamic>> faqs;
}

class LiveClassItem {
  const LiveClassItem({
    required this.id,
    required this.batchId,
    required this.title,
    required this.subject,
    required this.faculty,
    required this.facultyInitials,
    required this.timeLabel,
    required this.watchingCount,
    required this.isLiveNow,
  });

  final String id;
  final String batchId;
  final String title;
  final String subject;
  final String faculty;
  final String facultyInitials;
  final String timeLabel;
  final String watchingCount;
  final bool isLiveNow;
}

enum QuestionType { mcq, numeric, multiCorrect }

enum AnswerStatus { skipped, wrong, partial, correct, unavailable }

String formatMarks(double value) =>
    value.toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');

class QuestionGrade {
  const QuestionGrade(this.status, this.marks, this.response);

  final AnswerStatus status;
  final double marks;
  final String response;

  // The existing scoring policy credits a valid subset on multi-answer items.
  bool get credited =>
      status == AnswerStatus.correct || status == AnswerStatus.partial;

  String get label => switch (status) {
    AnswerStatus.skipped => 'Skipped',
    AnswerStatus.wrong => 'Wrong −${formatMarks(marks.abs())}',
    AnswerStatus.partial => 'Partial +${formatMarks(marks)}',
    AnswerStatus.correct => 'Correct +${formatMarks(marks)}',
    AnswerStatus.unavailable => 'Answer unavailable',
  };
}

class Question {
  const Question({
    required this.id,
    required this.subject,
    required this.text,
    required this.options,
    required this.correctIndex,
    required this.explanation,
    required this.marks,
    required this.negativeMarks,
    this.type = QuestionType.mcq,
    this.textHi,
    this.optionsHi,
    this.numericAnswer,
    this.correctIndices,
    this.topperSeconds = 24,
    this.chapter = '',
    this.difficulty = '',
    this.imageBytes,
    this.optionImages,
    this.explanationImageBytes,
    this.imageUrl,
    this.optionImageUrls,
    this.explanationImageUrl,
    this.sourceImageUrl,
    this.passageText,
    this.passageImageUrl,
    this.contentBlocks,
    this.optionBlocks,
    this.solutionBlocks,
    this.verificationStatus,
  });

  final String id;
  final String subject;
  final String text;
  final List<String> options;
  final int correctIndex;
  final String explanation;
  final double marks;
  final double negativeMarks;
  final QuestionType type;
  final String? textHi;
  final List<String>? optionsHi;
  final double? numericAnswer;
  final List<int>? correctIndices;
  final int topperSeconds;
  final String chapter, difficulty;
  final Uint8List? imageBytes;
  final List<Uint8List?>? optionImages;
  final Uint8List? explanationImageBytes;
  final String? imageUrl;
  final List<String?>? optionImageUrls;
  final String? explanationImageUrl;
  final String? sourceImageUrl;
  final String? passageText;
  final String? passageImageUrl;
  final List<Map<String, dynamic>>? contentBlocks;
  final List<List<Map<String, dynamic>>>? optionBlocks;
  final List<Map<String, dynamic>>? solutionBlocks;
  final String? verificationStatus;

  Set<int> get expectedIndices => correctIndices?.isNotEmpty == true
      ? correctIndices!.toSet()
      : {correctIndex};

  String _labels(Iterable<int> indices) => (indices.toList()..sort())
      .map((i) => i >= 0 && i < options.length ? options[i] : 'Unavailable')
      .join(', ');

  String get correctLabel {
    if (type == QuestionType.numeric) {
      return numericAnswer?.toString().replaceFirst(RegExp(r'\.0$'), '') ??
          'Unavailable';
    }
    return _labels(expectedIndices);
  }

  QuestionGrade grade({int? choice, String? numeric, Set<int>? multiple}) {
    const skipped = QuestionGrade(AnswerStatus.skipped, 0, 'Not attempted');
    const unknown = QuestionGrade(AnswerStatus.unavailable, 0, 'Unavailable');
    if (type == QuestionType.numeric) {
      final text = numeric?.trim() ?? '';
      // Older attempts only saved a sentinel (-1), never the actual number.
      if (text.isEmpty) return choice == null ? skipped : unknown;
      if (numericAnswer == null) return unknown;
      final value = double.tryParse(text);
      final ok = value != null && (value - numericAnswer!).abs() <= 0.01;
      return ok
          ? QuestionGrade(AnswerStatus.correct, marks, text)
          : QuestionGrade(AnswerStatus.wrong, -negativeMarks, text);
    }
    if (type == QuestionType.multiCorrect) {
      if (multiple == null) return choice == null ? skipped : unknown;
      if (multiple.isEmpty) return skipped;
      final text = _labels(multiple);
      final expected = expectedIndices;
      if (!expected.containsAll(multiple)) {
        return QuestionGrade(AnswerStatus.wrong, -negativeMarks, text);
      }
      if (multiple.length < expected.length) {
        return QuestionGrade(
          AnswerStatus.partial,
          marks * multiple.length / expected.length,
          text,
        );
      }
      return QuestionGrade(AnswerStatus.correct, marks, text);
    }
    if (choice == null) return skipped;
    if (choice < 0 || choice >= options.length) return unknown;
    return choice == correctIndex
        ? QuestionGrade(AnswerStatus.correct, marks, options[choice])
        : QuestionGrade(AnswerStatus.wrong, -negativeMarks, options[choice]);
  }
}

class MistakeEntry {
  const MistakeEntry({
    required this.question,
    required this.testTitle,
    required this.tag,
    required this.userAnswerLabel,
    required this.loggedAt,
    this.stage = 0,
    this.examId = '',
    this.reviewAt,
  });

  final Question question;
  final String testTitle;
  final String tag; // Silly Mistake | Concept Gap | Skipped
  final String userAnswerLabel;
  final DateTime loggedAt;
  final String examId;
  final int stage;
  final DateTime? reviewAt;
  static const intervals = [1, 3, 7, 15, 30];
  DateTime get due => reviewAt ?? loggedAt.add(const Duration(days: 1));
  bool get ready => !due.isAfter(DateTime.now());
  MistakeEntry update({String? reason, int? level}) => MistakeEntry(
    question: question,
    testTitle: testTitle,
    tag: reason ?? tag,
    userAnswerLabel: userAnswerLabel,
    loggedAt: loggedAt,
    examId: examId,
    stage: level ?? stage,
    reviewAt: level == null
        ? due
        : DateTime.now().add(Duration(days: intervals[level])),
  );
}

enum TestCategory { live, fullMock, sectional, pyq }

class MockTest {
  final String description;

  const MockTest({
    this.description = '',
    required this.id,
    required this.title,
    required this.examId,
    required this.category,
    required this.durationMinutes,
    required this.totalMarks,
    required this.difficulty,
    required this.attemptsLabel,
    required this.syllabusTag,
    required this.questions,
    this.isCustom = false,
    this.subExam = '',
    this.tier = '',
    this.seriesTitle = '',
    this.yearTag = '',
    this.shiftTag = '',
    this.isPro = false,
    this.unlockAt,
    this.sectionalMinutes,
    this.subjectCutoffs,
    this.categorySection = '',
    this.template = '',
    this.mode = '',
    this.language = '',
    this.syllabus = '',
    this.displayOrder = 0,
    this.optionalSections = const [],
  });

  final String id;
  final String title;
  final String examId;
  final TestCategory category;
  final int durationMinutes;
  final int totalMarks;
  final String difficulty;
  final String attemptsLabel;
  final String syllabusTag;
  final List<Question> questions;
  final bool isCustom;
  final String subExam;
  final String tier;
  final String seriesTitle;
  final String yearTag;
  final String shiftTag;
  final bool isPro;
  final DateTime? unlockAt;
  final Map<String, int>? sectionalMinutes;
  final Map<String, double>? subjectCutoffs;
  final String categorySection;
  final String template;
  final String mode;
  final String language;
  final String syllabus;
  final int displayOrder;
  final List<String> optionalSections;

  // Standard-duration reference only. Preserve custom timings for shorter
  // drills, accommodations and papers that specify a different schedule.
  ({String name, int count, int minutes, int? perSection})? get pattern {
    final sub = subExam.trim().toLowerCase();
    final stage = tier.trim().toLowerCase().replaceAll(' ', '');
    final id = examId.toLowerCase();
    if (id == 'jee' && sub == 'main' && {'', 'paper1'}.contains(stage)) {
      return (
        name: 'JEE Main Paper 1',
        count: 75,
        minutes: 180,
        perSection: null,
      );
    }
    if (id == 'ssc' &&
        sub == 'cgl' &&
        {'tier1', 'tieri'}.contains(stage) &&
        (yearTag.isEmpty || yearTag.contains('2026'))) {
      return (
        name: 'SSC CGL Tier I 2026',
        count: 100,
        minutes: 60,
        perSection: 15,
      );
    }
    if (banking &&
        sub == 'ibps po' &&
        (stage.isEmpty || stage.startsWith('pre'))) {
      return (name: 'IBPS PO Prelims', count: 100, minutes: 60, perSection: 20);
    }
    if (id == 'neet' && sub == 'ug' && omr) {
      return (name: 'NEET UG', count: 180, minutes: 180, perSection: null);
    }
    if (id == 'upsc' && sub == 'cse' && stage.startsWith('prelim') && omr) {
      final csat =
          stage.contains('csat') ||
          stage.endsWith('gsii') ||
          stage.endsWith('gs2');
      return (
        name: csat ? 'UPSC CSAT' : 'UPSC GS I',
        count: csat ? 80 : 100,
        minutes: 120,
        perSection: null,
      );
    }
    if ({'rrb', 'railway', 'railways'}.contains(id) &&
        sub == 'ntpc' &&
        {'', 'cbt1', 'cbti'}.contains(stage)) {
      return (
        name: 'RRB NTPC CBT 1',
        count: 100,
        minutes: 90,
        perSection: null,
      );
    }
    return null;
  }

  Map<String, int>? timers({required bool practice}) {
    final reference = pattern;
    if (practice ||
        reference == null ||
        sectionalMinutes != null ||
        reference.count != questions.length ||
        reference.minutes != durationMinutes ||
        reference.perSection == null) {
      return sectionalMinutes;
    }
    final counts = <String, int>{};
    for (final q in questions) {
      counts.update(q.subject, (n) => n + 1, ifAbsent: () => 1);
    }
    final sizes = counts.values.toList()..sort();
    if (sizes.join(',') != (banking ? '30,35,35' : '25,25,25,25')) return null;
    return {for (final s in counts.keys) s: reference.perSection!};
  }

  bool get omr =>
      const {'neet', 'upsc'}.contains(examId.toLowerCase()) &&
      questions.every((q) => q.type == QuestionType.mcq);
  bool get banking =>
      examId.toLowerCase().contains('bank') ||
      examId.toLowerCase().startsWith('ibps');
  String get simulator => omr
      ? 'OMR'
      : banking
      ? 'Sectional CBT'
      : examId == 'jee'
      ? 'JEE CBT'
      : examId == 'ssc'
      ? 'SSC CBT'
      : const {'railway', 'rrb', 'railways'}.contains(examId)
      ? 'Railway CBT'
      : 'CBT';
  bool get isLocked => unlockAt != null && unlockAt!.isAfter(DateTime.now());
  String get effectiveSeriesTitle {
    if (categorySection.trim().isNotEmpty) return categorySection.trim();
    if (seriesTitle.trim().isNotEmpty) return seriesTitle.trim();
    final parts = [
      examId.toUpperCase(),
      if (subExam.isNotEmpty) subExam,
      'Series',
    ];
    return parts.join(' ');
  }
}

class TestAttempt {
  const TestAttempt({
    required this.testId,
    required this.testTitle,
    required this.completedAt,
    required this.score,
    required this.totalMarks,
    required this.correct,
    required this.incorrect,
    required this.unanswered,
    required this.timeTakenSeconds,
    required this.answers,
    this.numericAnswers = const {},
    this.multiAnswers = const {},
    this.violations = 0,
    this.mode = 'legacy',
    this.negative = true,
    this.timed = true,
    this.sectionTimers = true,
    this.accountId,
    this.questionSeconds = const {},
    this.marked = const {},
  });

  final String testId;
  final String testTitle;
  final DateTime completedAt;
  final double score;
  final double totalMarks;
  final int correct;
  final int incorrect;
  final int unanswered;
  final int timeTakenSeconds;
  final Map<int, int> answers;
  final Map<int, String> numericAnswers;
  final Map<int, Set<int>> multiAnswers;

  QuestionGrade gradeAt(Question question, int index) {
    final graded = question.grade(
      choice: answers[index],
      numeric: numericAnswers[index],
      multiple: multiAnswers[index],
    );
    return negative || graded.marks >= 0
        ? graded
        : QuestionGrade(graded.status, 0, graded.response);
  }

  final int violations;
  final String mode;
  final bool negative;
  final bool timed, sectionTimers;
  final String? accountId;
  final Map<int, int> questionSeconds;
  final Set<int> marked;

  double get accuracy {
    final attempted = correct + incorrect;
    if (attempted == 0) return 0;
    return correct / attempted;
  }

  double get percent => totalMarks <= 0 ? 0 : (score / totalMarks).clamp(0, 1);
}

class Flashcard {
  const Flashcard({
    required this.id,
    required this.subject,
    required this.topic,
    required this.front,
    required this.back,
    required this.formula,
  });

  final String id;
  final String subject;
  final String topic;
  final String front;
  final String back;
  final String formula;
}

class DoubtItem {
  const DoubtItem({
    required this.id,
    required this.author,
    required this.authorInitials,
    required this.subject,
    required this.question,
    required this.answer,
    required this.answeredBy,
    required this.timeAgo,
    required this.upvotes,
    this.isResolved = true,
  });

  final String id;
  final String author;
  final String authorInitials;
  final String subject;
  final String question;
  final String answer;
  final String answeredBy;
  final String timeAgo;
  final int upvotes;
  final bool isResolved;

  DoubtItem copyWith({int? upvotes}) => DoubtItem(
    id: id,
    author: author,
    authorInitials: authorInitials,
    subject: subject,
    question: question,
    answer: answer,
    answeredBy: answeredBy,
    timeAgo: timeAgo,
    upvotes: upvotes ?? this.upvotes,
    isResolved: isResolved,
  );
}

class StudyNote {
  final String pdfAsset;
  const StudyNote({
    required this.pdfAsset,
    required this.id,
    required this.title,
    required this.subject,
    required this.pages,
    required this.sizeLabel,
    required this.tag,
  });

  final String id;
  final String title;
  final String subject;
  final int pages;
  final String sizeLabel;
  final String tag;
}

class AppNotification {
  const AppNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.category,
    required this.timeAgo,
    required this.targetTab,
    this.isRead = false,
  });

  final String id;
  final String title;
  final String body;
  final String category; // Live | Tests | DPP | Batch
  final String timeAgo;
  final int targetTab;
  final bool isRead;

  AppNotification copyWith({bool? isRead}) => AppNotification(
    id: id,
    title: title,
    body: body,
    category: category,
    timeAgo: timeAgo,
    targetTab: targetTab,
    isRead: isRead ?? this.isRead,
  );
}

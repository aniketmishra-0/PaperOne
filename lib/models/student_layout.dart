import 'edtech_models.dart';

/// Remote presentation only. IDs, access, scoring and student history remain local to their owners.
class StudentLayout {
  static const pages = ['home', 'batches', 'tests', 'practice', 'profile'];
  static const home = [
    'lesson',
    'shortcuts',
    'plan',
    'spotlight',
    'notice',
    'upcoming',
    'batches',
  ];
  static const quick = ['mocks', 'dpp', 'doubts', 'library'];
  final Map<String, dynamic> json;
  const StudentLayout._(this.json);
  static const fallback = StudentLayout._({});
  static StudentLayout? parse(dynamic raw) {
    if (raw is! Map<String, dynamic> ||
        raw['revision'] is! int ||
        raw['layout'] is! Map<String, dynamic>) {
      return null;
    }
    final data = raw['layout'] as Map<String, dynamic>;
    for (final name in [
      'tabs',
      'sections',
      'shortcuts',
      'batches',
      'cards',
      'papers',
    ]) {
      final list = data[name];
      if (list is! List ||
          list.any(
            (r) =>
                r is! Map<String, dynamic> ||
                r['id'] is! String ||
                r.values.any((v) => v is! String && v is! bool),
          )) {
        return null;
      }
    }
    return StudentLayout._(raw);
  }

  int get revision => json['revision'] ?? -1;
  dynamic _get(String key) => json['layout']?[key];
  double get gap => switch (_get('spacing')) {
    'compact' => 14,
    'airy' => 32,
    _ => 22,
  };
  Iterable<Map<String, dynamic>> rows(String group) =>
      ((_get(group) as List?) ?? const []).cast<Map<String, dynamic>>();
  List<String> order(String group, List<String> ids) => <String>{
    for (final r in rows(group))
      if (ids.contains(r['id'])) r['id'] as String,
    ...ids,
  }.toList();
  Map<String, dynamic> row(String group, String id) =>
      rows(group).where((r) => r['id'] == id).firstOrNull ?? const {};
  static String value(Map r, String key, String original) {
    final s = r[key];
    return s is String && s.trim().isNotEmpty ? s : original;
  }

  String text(
    String group,
    String id,
    String fallback, {
    String key = 'title',
  }) => value(row(group, id), key, fallback);
  bool visible(String section) => row('sections', section)['hidden'] != true;
  Iterable<Map<String, dynamic>> cards(
    String page,
    String before,
    String exam,
  ) => rows('cards').where(
    (r) =>
        r['page'] == page &&
        r['before'] == before &&
        (r['exam'] == '' || r['exam'] == exam),
  );

  List<BatchCourse> catalog(
    List<BatchCourse> courses,
    bool Function(String) enrolled,
  ) {
    final items = {for (final b in courses) b.id: b};
    final result = <BatchCourse>[];
    for (final id in order('batches', items.keys.toList())) {
      final b = items[id]!, r = row('batches', id);
      if (r['hidden'] == true && !enrolled(id)) continue;
      result.add(
        BatchCourse(
          id: id,
          title: value(r, 'title', b.title),
          subtitle: value(r, 'subtitle', b.subtitle),
          examId: b.examId,
          subjects: b.subjects,
          facultyName: value(r, 'faculty', b.facultyName),
          facultyInitials: b.facultyInitials,
          price: b.price,
          originalPrice: b.originalPrice,
          isFree: b.isFree,
          rating: b.rating,
          studentsLabel: b.studentsLabel,
          dppCount: b.dppCount,
          testCount: b.testCount,
          language: b.language,
          startDate: b.startDate,
          lectures: b.lectures,
          isLiveNow: b.isLiveNow,
        ),
      );
    }
    return result;
  }

  List<MockTest> tests(List<MockTest> items, String? resume) {
    final edits = {for (final row in rows('papers')) row['id']: row};
    if (edits.isEmpty) return items;
    final featured = <MockTest>[], others = <MockTest>[];
    for (final t in items) {
      final r = edits[t.id] ?? const {};
      if (r['hidden'] == true && t.id != resume) continue;
      final title = value(r, 'title', t.title);
      (r['featured'] == true ? featured : others).add(
        title == t.title
            ? t
            : MockTest(
                id: t.id,
                title: title,
                description: t.description,
                examId: t.examId,
                category: t.category,
                durationMinutes: t.durationMinutes,
                totalMarks: t.totalMarks,
                difficulty: t.difficulty,
                attemptsLabel: t.attemptsLabel,
                syllabusTag: t.syllabusTag,
                questions: t.questions,
                isCustom: t.isCustom,
                subExam: t.subExam,
                tier: t.tier,
                seriesTitle: t.seriesTitle,
                yearTag: t.yearTag,
                shiftTag: t.shiftTag,
                isPro: t.isPro,
                unlockAt: t.unlockAt,
                sectionalMinutes: t.sectionalMinutes,
                subjectCutoffs: t.subjectCutoffs,
                categorySection: t.categorySection,
                template: t.template,
                mode: t.mode,
                language: t.language,
                syllabus: t.syllabus,
                displayOrder: t.displayOrder,
                optionalSections: t.optionalSections,
              ),
      );
    }
    return [...featured, ...others];
  }
}

import 'dart:typed_data';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/models/edtech_models.dart';
import 'package:softprep/models/score_outlook.dart';
import 'package:softprep/screens/mock_test_screen.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

Question question(String subject, {Uint8List? image}) => Question(
  id: 'id',
  text: 'Which one?',
  options: const ['One', 'Two', 'Three', 'Four'],
  subject: subject,
  correctIndex: 0,
  explanation: 'First',
  marks: 4,
  negativeMarks: 1,
  imageBytes: image,
  explanationImageBytes: image,
  optionImages: image == null ? null : [null, image, null, null],
);
MockTest paper(
  String id,
  List<Question> questions, {
  String sub = '',
  String tier = '',
}) => MockTest(
  id: 'qa-mode',
  title: 'Practice',
  examId: id,
  subExam: sub,
  tier: tier,
  category: TestCategory.fullMock,
  durationMinutes: 60,
  totalMarks: 4 * questions.length,
  difficulty: 'Medium',
  attemptsLabel: 'New',
  syllabusTag: 'Test',
  questions: questions,
);
TestAttempt attempt(
  int day,
  double score, {
  String profile = 'a',
  bool timer = true,
}) => TestAttempt(
  testId: 'paper',
  testTitle: 'Paper',
  completedAt: DateTime(2026, 1, day),
  score: score,
  totalMarks: 100,
  correct: 0,
  incorrect: 0,
  unanswered: 0,
  timeTakenSeconds: 1,
  answers: const {},
  accountId: profile,
  timed: timer,
);

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  test(
    'Score estimate isolates earlier same-profile, same-settings papers',
    () {
      final history = [
        attempt(1, 20),
        attempt(2, 30),
        attempt(3, 40),
        attempt(4, 50),
        attempt(5, 100),
        attempt(1, 99, profile: 'b'),
        attempt(2, 100, timer: false),
      ];
      expect(ScoreOutlook.forAttempt(history, history[1]), isNull);
      final forecast = ScoreOutlook.forAttempt(history, history[3])!;
      expect(forecast.count, 4);
      expect(forecast.trend, 20);
      expect(forecast.error, isNotNull);
      expect(
        forecast.expected,
        inInclusiveRange(forecast.lower, forecast.upper),
      );
    },
  );
  test('Only matching full papers receive standard section timers', () {
    final ssc = paper(
      'ssc',
      [
        for (final name in ['Reasoning', 'GK', 'Maths', 'English'])
          ...List.filled(25, question(name)),
      ],
      sub: 'CGL',
      tier: 'Tier 1',
    );
    expect(ssc.timers(practice: false)!.values, everyElement(15));
    expect(ssc.timers(practice: true), isNull);
    final bank = paper('banking', [
      ...List.filled(30, question('English')),
      ...List.filled(35, question('Quant')),
      ...List.filled(35, question('Reasoning')),
    ], sub: 'IBPS PO');
    expect(bank.timers(practice: false)!.values, everyElement(20));
    expect(
      paper('banking', [
        question('English'),
      ], sub: 'IBPS PO').timers(practice: false),
      isNull,
    );
  });
  test('Inline question, option and solution survive restart', () async {
    final original = paper('jee', [
      question('Physics', image: Uint8List.fromList([1, 2, 3])),
    ]);
    final state = AppState();
    await Future<void>.delayed(Duration.zero);
    state.keepOffline(original);
    final restored = AppState();
    await Future<void>.delayed(Duration.zero);
    expect(restored.downloaded(original), isTrue);
    expect(restored.batchPapers('jee').map((test) => test.id), contains(original.id));
    final q = restored.allTests
        .firstWhere((p) => p.id == original.id)
        .questions
        .first;
    expect(q.imageBytes, [1, 2, 3]);
    expect(q.optionImages![1], [1, 2, 3]);
    expect(q.explanationImageBytes, [1, 2, 3]);
  });
  for (final practice in [true, false]) {
    testWidgets('NEET OMR — practice=$practice', (tester) async {
      final state = AppState();
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: MockTestScreen(
                test: paper('neet', [question('Biology')], sub: 'UG'),
                practice: practice,
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final bubble = find.byTooltip('Q1 · 1');
      await tester.ensureVisible(bubble);
      await tester.tap(bubble);
      await tester.pumpAndSettle();
      if (!practice) {
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();
        await tester.tap(bubble);
        await tester.pumpAndSettle();
        await tester.tap(find.text('Fill bubble'));
        await tester.pumpAndSettle();
        expect(find.text('Clear Response'), findsNothing);
        expect(
          tester
              .widget<IconButton>(
                find.byWidgetPredicate(
                  (w) => w is IconButton && w.tooltip == 'Q1 · 2',
                ),
              )
              .onPressed,
          isNull,
        );
      } else {
        await tester.tap(bubble);
        await tester.pumpAndSettle();
      }
      expect(state.savedTestSession!['answers'], practice ? {} : {'0': 0});
      await tester.pumpWidget(const SizedBox());
    });
  }
}

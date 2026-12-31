import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/data/mock_data.dart';
import 'package:softprep/models/edtech_models.dart';
import 'package:softprep/screens/batch_detail_screen.dart';
import 'package:softprep/screens/batches_screen.dart';
import 'package:softprep/screens/mock_test_screen.dart';
import 'package:softprep/screens/test_briefing_screen.dart';
import 'package:softprep/screens/tests_screen.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  Future<void> render(
    WidgetTester tester,
    AppState state,
    Widget screen,
  ) async {
    await tester.pumpWidget(
      AppStateScope(
        state: state,
        child: SoftPaletteScope(
          palette: SoftPalette.light,
          child: MaterialApp(
            theme: buildSoftTheme(SoftPalette.light),
            home: Scaffold(body: screen),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('Batch filters update progress and Tests shows the listed exam papers', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 4000));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final state = AppState()..selectExam('jee');
    final batch = MockData.batches.firstWhere((b) => b.id == 'jee-core-2027');
    final papers = state.catalogTests.where((t) => t.examId == batch.examId).toList();
    final drill = MockTest(
      id: 'gen-12345',
      title: 'My drill',
      examId: batch.examId,
      category: TestCategory.sectional,
      durationMinutes: 5,
      totalMarks: 4,
      difficulty: 'Custom',
      attemptsLabel: '',
      syllabusTag: '',
      questions: [papers.first.questions.first],
      isCustom: true,
    );
    state.keepOffline(drill);
    expect(state.batchPapers(batch.examId).map((t) => t.id), isNot(contains(drill.id)));
    state.addCustomTest(drill);
    await render(tester, state, BatchDetailScreen(batch: batch));
    await tester.ensureVisible(find.text('Physics'));
    await tester.tap(find.text('Physics'));
    await tester.pumpAndSettle();
    expect(find.text('0/2 classes complete'), findsOneWidget);
    expect(find.text('Electrostatics'), findsOneWidget);
    final tests = find.text('Tests').last;
    await tester.ensureVisible(tests);
    await tester.tap(tests);
    await tester.pumpAndSettle();
    expect(find.text('My drill'), findsNothing);
    expect(papers, isNotEmpty);
    expect(find.byType(ExamPaperCard), findsNWidgets(papers.length));
    expect(find.text('${papers.length}'), findsWidgets);
  });

  testWidgets('Paid batches require verification after search and cannot self-enroll', (
    tester,
  ) async {
    final state = AppState()..selectExam('ssc');
    await render(tester, state, const BatchesScreen());
    await tester.enterText(find.byType(TextField), 'missing');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Show all batches'));
    await tester.pumpAndSettle();
    final batch = MockData.batches.firstWhere((b) => b.examId == 'ssc');
    await tester.tap(find.text(batch.title));
    await tester.pumpAndSettle();
    expect(find.text('Batch details'), findsOneWidget);
    await tester.ensureVisible(find.text('Buy batch · ₹${batch.price}'));
    await tester.tap(find.text('Buy batch · ₹${batch.price}'));
    await tester.pumpAndSettle();
    expect(find.text('Restore purchase'), findsOneWidget);
    await tester.tap(find.text('Have an institute code?'));
    await tester.pumpAndSettle();
    expect(find.text('Batch code'), findsOneWidget);
    await tester.tap(find.text('Verify'));
    await tester.pumpAndSettle();
    state.toggleEnroll(batch.id);
    expect(state.isEnrolled(batch.id), isFalse);
    expect(find.text('Batch progress'), findsNothing);
  });

  testWidgets('Filter by stage and open exam details from the test title', (
    tester,
  ) async {
    final state = AppState()..selectExam('ssc');
    await render(tester, state, const TestsScreen());
    await tester.tap(find.byIcon(Icons.filter_list_rounded));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tier 1'));
    await tester.tap(find.text('Apply filters'));
    await tester.pumpAndSettle();
    final test = MockData.mockTests.firstWhere(
      (t) => t.examId == 'ssc' && t.tier == 'Tier 1',
    );
    final title = find.text(test.title);
    await Scrollable.ensureVisible(tester.element(title), alignment: 0.5);
    await tester.pumpAndSettle();
    await tester.tap(title);
    await tester.pumpAndSettle();
    expect(find.text('Exam details'), findsOneWidget);
    await tester.dragUntilVisible(
      find.text('Quant'),
      find.byType(ListView).first,
      const Offset(0, -220),
    );
    await tester.pumpAndSettle();
    expect(find.text('Quant'), findsOneWidget);
    expect(find.text('4 min · Cutoff 4'), findsOneWidget);
    expect(find.byType(MockTestScreen), findsNothing);
  });

  testWidgets('Exam rules gate launch and the marking follows the questions', (
    tester,
  ) async {
    const paper = MockTest(
      id: 'marks',
      title: 'Short drill',
      description: 'Review algebra.\nबिना कैलकुलेटर हल करें।',
      examId: 'jee',
      category: TestCategory.sectional,
      durationMinutes: 10,
      totalMarks: 2,
      difficulty: 'Easy',
      attemptsLabel: 'New',
      syllabusTag: 'Maths',
      questions: [
        Question(
          id: 'q1',
          text: '2 + 3',
          subject: 'Maths',
          options: ['4', '5'],
          correctIndex: 1,
          explanation: '5',
          marks: 2,
          negativeMarks: 0.5,
        ),
      ],
    );
    await render(tester, AppState(), const TestBriefingScreen(test: paper));
    expect(find.text(paper.description), findsOneWidget);
    await tester.dragUntilVisible(
      find.text('Marking scheme'),
      find.byType(ListView).first,
      const Offset(0, -200),
    );
    await tester.pumpAndSettle();
    expect(find.text('+2'), findsOneWidget);
    expect(find.text('−0.5'), findsOneWidget);
    await tester.tap(find.text('Start exam'));
    await tester.pumpAndSettle();
    expect(find.byType(MockTestScreen), findsNothing);
    await tester.tap(find.text('I agree to the exam rules'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Start exam'));
    await tester.pumpAndSettle();
    expect(find.byType(MockTestScreen), findsOneWidget);
    expect(find.text('Marks  +2  /  −0.5'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
}

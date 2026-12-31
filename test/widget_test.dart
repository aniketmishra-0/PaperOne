import 'package:softprep/services/student_session.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/data/mock_data.dart';
import 'package:softprep/main.dart';
import 'package:softprep/models/edtech_models.dart';
import 'package:softprep/screens/mock_test_screen.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('Reject blank credentials and restore a signed-in student', (
    tester,
  ) async {
    await tester.pumpWidget(const PaperOneApp());

    // First-time Cohort Onboarding step
    expect(find.text('Choose Your Cohort'), findsOneWidget);
    expect(find.text('PaperOne'), findsOneWidget);
    expect(
      find.image(const AssetImage('assets/brand/paperone.png')),
      findsOneWidget,
    );
    await tester.tap(find.text('SSC Exams'));
    await tester.pump(const Duration(milliseconds: 120));
    await tester.tap(find.text('JEE Main & Adv'));
    await tester.pump(const Duration(milliseconds: 120));
    await tester.tap(find.text('Continue →'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    // Initial Sign In screen
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.text('Join'), findsOneWidget);
    expect(find.text('Phone or email'), findsOneWidget);
    expect(find.text('Continue with Google'), findsNothing);
    expect(find.text('Forgot password?'), findsNothing);

    // Switch to Join tab
    await tester.tap(find.text('Join'));
    await tester.pump(const Duration(milliseconds: 350));
    expect(find.text('Create account'), findsOneWidget);
    expect(find.text('Full name'), findsOneWidget);

    // Switch back to Sign in
    await tester.tap(find.text('Sign in'));
    await tester.pump(const Duration(milliseconds: 350));
    expect(find.text('Welcome back'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.arrow_forward_rounded));
    await tester.pump();
    expect(find.text('Enter a valid phone number or email address'), findsOneWidget);
    await tester.enterText(find.byType(TextField).last, 'student@example.com');
    await tester.tap(find.byIcon(Icons.arrow_forward_rounded));
    await tester.pump(const Duration(milliseconds: 350));
    expect(find.text('Password'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.arrow_forward_rounded));
    await tester.pump();
    expect(
      find.text('Use 10–128 characters for your password'),
      findsOneWidget,
    );
    expect(find.text("You're in"), findsNothing);
    await tester.tap(find.byIcon(Icons.wb_sunny_outlined));
    await tester.pump(const Duration(milliseconds: 350));
    expect(find.byIcon(Icons.dark_mode_outlined), findsOneWidget);
    await tester.pumpWidget(
      const PaperOneApp(
        key: ValueKey('signed-in'),
        session: StudentSession(
          id: 'fixture',
          email: 'student@example.com',
          name: 'Test Student',
          server: 'https://punepcmc-vp.hf.space',
          token: 'fixture',
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('CONTINUE LEARNING'), findsOneWidget);
    expect(find.text('Batches'), findsOneWidget);
    expect(find.text('Tests'), findsOneWidget);
    expect(find.text('Practice'), findsOneWidget);
    expect(find.text('Profile'), findsOneWidget);

    // Open Liquid Glass side menu drawer from Home top-right control button
    await tester.tap(find.byIcon(Icons.tune_rounded).first);
    await tester.pumpAndSettle();
    expect(find.text('PaperOne Menu'), findsOneWidget);
    expect(find.text('TARGET COHORT'), findsOneWidget);
    expect(find.text('APPEARANCE'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle();

    // Navigate to Tests tab & verify it is cleanly locked to selected cohort (JEE)
    await tester.tap(find.text('Tests'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('JEE Readiness'), findsOneWidget);
    expect(find.text('Showing 4 tests'), findsOneWidget);
    expect(find.text('Drill'), findsOneWidget);

    // Open and close PaperOne Pass sheet cleanly (controller disposal check)
    await tester.tap(find.text('Pass Pro ₹199'));
    await tester.pumpAndSettle();
    expect(find.text('PaperOne Pass'), findsOneWidget);
    expect(find.text('LEVEL 01 · FREE'), findsOneWidget);
    await tester.enterText(find.byType(TextField).last, 'SOFT50');
    await tester.pump();
    expect(find.text('SOFT50 applied · 50% off!'), findsOneWidget);
    final passScroll = find
        .descendant(
          of: find.byType(BottomSheet),
          matching: find.byType(Scrollable),
        )
        .first;
    await tester.scrollUntilVisible(
      find.text('Get Pass Pro →'),
      250,
      scrollable: passScroll,
    );
    await tester.pumpAndSettle();
    expect(find.text('LEVEL 02 · PASS PRO'), findsOneWidget);
    await tester.tap(find.text('Get Pass Pro →'));
    await tester.pumpAndSettle();
    ScaffoldMessenger.of(
      tester.element(find.text('Pass Pro Active')),
    ).clearSnackBars();
    await tester.pumpAndSettle();

    // Switch cohort ONLY via Settings Menu Drawer -> SSC, and verify Tests switches cleanly
    await tester.tap(find.byIcon(Icons.tune_rounded).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('SSC').first);
    await tester.pumpAndSettle();
    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle();
    expect(find.text('SSC Readiness'), findsOneWidget);
    expect(find.text('CGL'), findsWidgets);
    expect(find.text('CHSL'), findsWidgets);
    expect(find.text('MTS'), findsWidgets);

    // Switch back to JEE via Menu Drawer to check PYQ Analysis
    await tester.tap(find.byIcon(Icons.tune_rounded).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('JEE').first);
    await tester.pumpAndSettle();
    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle();
    expect(find.text('JEE Readiness'), findsOneWidget);
    expect(find.text('Showing 4 tests'), findsOneWidget);

    final app = AppStateScope.of(tester.element(find.text('JEE Readiness')));
    final paper = MockData.mockTests.firstWhere(
      (t) => t.examId == 'jee' && t.category == TestCategory.pyq,
    );
    app.addAttempt(
      TestAttempt(
        testId: paper.id,
        testTitle: paper.title,
        completedAt: DateTime.now(),
        score: 0,
        totalMarks: paper.totalMarks.toDouble(),
        correct: 0,
        incorrect: 0,
        unanswered: paper.questions.length,
        timeTakenSeconds: 15,
        answers: const {},
      ),
    );
    await tester.pumpAndSettle();
    // Open analysis of the actual saved attempt.
    final analysisBtn = find.text('Analysis');
    await tester.dragUntilVisible(
      analysisBtn,
      find.byType(ListView).first,
      const Offset(0, -180),
    );
    await tester.pump(const Duration(milliseconds: 200));
    await tester.tap(analysisBtn);
    await tester.pumpAndSettle();
    expect(find.text('Test Analysis'), findsOneWidget);
    expect(find.text('Proctored Clean ✓'), findsOneWidget);
    await tester.dragUntilVisible(
      find.text('Subject Breakdown & Cutoffs'),
      find.byType(ListView).first,
      const Offset(0, -180),
    );
    expect(find.text('Subject Breakdown & Cutoffs'), findsOneWidget);

    // Go back and check Practice bottom sheets & Profile dynamic stats
    Navigator.of(
      tester.element(find.text('Subject Breakdown & Cutoffs')),
    ).pop();
    await tester.pumpAndSettle();
    final expandNav = find.bySemanticsLabel(RegExp(r'^Expand navigation'));
    if (expandNav.evaluate().isNotEmpty) {
      await tester.tap(expandNav);
      await tester.pumpAndSettle();
    }
    await tester.tap(find.text('Practice'));
    await tester.pump(const Duration(milliseconds: 300));
    await tester.tap(find.text('Doubts'));
    await tester.pump(const Duration(milliseconds: 250));
    await tester.tap(find.text('✦ Ask OneAI'));
    await tester.pumpAndSettle();
    expect(find.text('OneAI'), findsOneWidget);
    expect(find.text('What are we studying?'), findsOneWidget);
    Navigator.of(tester.element(find.text('OneAI'))).pop();
    await tester.pumpAndSettle();

    await tester.tap(find.text('Profile'));
    await tester.pump(const Duration(milliseconds: 300));
    final expectedLectures =
        '${MockData.batches.expand((b) => b.lectures).map((l) => l.id).toSet().length}';
    final profileList = find.byType(ListView).first;
    await tester.dragUntilVisible(
      find.text('0/$expectedLectures'),
      profileList,
      const Offset(0, -180),
    );
    expect(find.text('0/$expectedLectures'), findsOneWidget);
    expect(find.textContaining('0 proctoring alerts.'), findsOneWidget);
  });

  testWidgets(
    'MockTest shows exit confirmation and preserves empty test guard',
    (tester) async {
      final state = AppState();
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: MockTestScreen(
                test: MockData.mockTests.first,
                practice: true,
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.byIcon(Icons.more_vert_rounded));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Exit practice'));
      await tester.pumpAndSettle();
      expect(find.text('Exit Test?'), findsOneWidget);
      await tester.tap(find.text('Stay in Exam'));
      await tester.pumpAndSettle();
      expect(
        find.text('Question 1 of ${MockData.mockTests.first.questions.length}'),
        findsOneWidget,
      );

      // Empty questions guard
      final emptyTest = const MockTest(
        id: 'empty',
        title: 'Empty Test',
        examId: 'jee',
        category: TestCategory.sectional,
        durationMinutes: 5,
        totalMarks: 0,
        difficulty: 'Easy',
        attemptsLabel: '0',
        syllabusTag: 'None',
        questions: [],
      );
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: MockTestScreen(test: emptyTest),
            ),
          ),
        ),
      );
      expect(find.text('No questions in this test'), findsOneWidget);
    },
  );

  test('AppState streak freeze guard returns false once depleted', () {
    final state = AppState();
    expect(state.streakFreezes, 2);
    expect(state.useStreakFreeze(), isTrue);
    expect(state.useStreakFreeze(), isTrue);
    expect(state.streakFreezes, 0);
    expect(state.useStreakFreeze(), isFalse);
    expect(state.streakFreezes, 0);
  });

  test('AppState notifications, XP, DPPs and daily goal update accurately', () {
    final state = AppState();
    expect(state.unreadNotificationCount, 3);
    final initialXp = state.totalXp;
    state.toggleDppSolved('dpp-2');
    expect(state.totalXp, initialXp + 35);
    state.setDailyGoal(180);
    expect(state.dailyGoalMinutes, 180);
    state.markAllNotificationsRead();
    expect(state.unreadNotificationCount, 0);
  });

  test(
    'Live classes are marked upcoming and Profile analytics are dynamic',
    () {
      for (final lc in MockData.liveClasses) {
        expect(lc.isLiveNow, isFalse);
      }
      for (final b in MockData.batches) {
        expect(b.isLiveNow, isFalse);
      }
      final state = AppState();
      expect(state.totalChaptersCount, greaterThan(0));
      expect(state.attendancePercent, 0);
      expect(state.totalWatchMinutes, 0);
      final before = state.completedLecturesCount;
      state.toggleLectureCompleted('lec-1');
      expect(state.completedLecturesCount, before + 1);
      expect(state.totalWatchMinutes, greaterThan(0));
    },
  );

  test(
    'AppState saves/clears test resume session and exposes allFlashcards',
    () {
      final state = AppState();
      expect(state.savedTestSession, isNull);
      state.saveTestProgress(
        testId: 'jee-full-1',
        index: 2,
        remainingSeconds: 420,
        answers: {0: 1, 1: 3},
        marked: {2},
        numericAnswers: {},
        multiAnswers: {
          1: {0, 2},
        },
      );
      expect(state.savedTestSession, isNotNull);
      expect(state.savedTestSession!['testId'], 'jee-full-1');
      expect(state.savedTestSession!['index'], 2);
      expect(state.savedTestSession!['multiAnswers'], {
        '1': [0, 2],
      });
      state.clearSavedTestProgress();
      expect(state.savedTestSession, isNull);
      expect(state.allFlashcards.length, MockData.flashcards.length);
    },
  );

  testWidgets(
    'MockTest supports multiCorrect selection, partial grading and Scorecard',
    (tester) async {
      final state = AppState();
      final multiTest = const MockTest(
        id: 'multi-1',
        title: 'Multi-Correct Check',
        examId: 'jee',
        category: TestCategory.sectional,
        durationMinutes: 10,
        totalMarks: 4,
        difficulty: 'Hard',
        attemptsLabel: '1',
        syllabusTag: 'Physics',
        questions: [
          Question(
            id: 'mq-1',
            subject: 'Physics',
            text: 'Select all true statements',
            options: ['Option A', 'Option B', 'Option C', 'Option D'],
            correctIndex: 0,
            correctIndices: [0, 2],
            type: QuestionType.multiCorrect,
            explanation: 'A and C are correct.',
            marks: 4,
            negativeMarks: 1,
          ),
        ],
      );
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: MockTestScreen(test: multiTest),
            ),
          ),
        ),
      );

      expect(find.text('MULTI-CORRECT · Select one or more'), findsOneWidget);
      await tester.tap(find.text('Option A'));
      await tester.pump();
      await tester.tap(find.text('Option C'));
      await tester.pump();
      await tester.tap(find.text('Submit test'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Confirm submission'));
      await tester.pumpAndSettle();

      expect(find.text('TEST SUBMITTED'), findsOneWidget);
      expect(find.text('4'), findsWidgets);
      await Scrollable.ensureVisible(
        tester.element(find.text('Share Scorecard')),
        alignment: 0.5,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Share Scorecard'));
      await tester.pumpAndSettle();
      expect(find.text('PAPERONE SCORECARD'), findsOneWidget);
      expect(find.text('Copy Report'), findsOneWidget);
    },
  );

  test(
    'Home keeps daily tasks and lecture progress separate for each exam',
    () async {
      final state = AppState();
      await Future<void>.delayed(Duration.zero);
      state.selectExam('ssc');
      state.saveLecturePosition('ssc', 's1', 0.4);
      state.toggleDailyMission(1);
      state.selectExam('jee');
      expect(state.lastLectureId, isNull);
      expect(state.dailyMissions[1].done, isFalse);
      state.saveLecturePosition('jee', 'l1', 0.8);
      state.selectExam('ssc');
      expect(state.lastLectureId, 's1');
      expect(state.lecturePosition('s1'), 0.4);
      expect(state.dailyMissions[1].done, isTrue);
    },
  );

  testWidgets(
    'Question 100 is reachable and numeric credit survives a restart',
    (tester) async {
      final state = AppState();
      final numericTest = MockTest(
        id: 'numeric-100',
        title: 'Numerical practice',
        examId: 'ssc',
        category: TestCategory.sectional,
        durationMinutes: 90,
        totalMarks: 400,
        difficulty: 'Easy',
        attemptsLabel: '1',
        syllabusTag: 'Maths',
        questions: List.generate(
          100,
          (i) => Question(
            id: 'numeric-$i',
            subject: 'Maths',
            text: '2 + 3 = ?',
            type: QuestionType.numeric,
            options: const [],
            correctIndex: 0,
            numericAnswer: 5,
            explanation: '2 + 3 = 5',
            marks: 4,
            negativeMarks: 1,
          ),
        ),
      );
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: MockTestScreen(test: numericTest),
            ),
          ),
        ),
      );
      await tester.tap(find.byIcon(Icons.grid_view_rounded));
      await tester.pumpAndSettle();
      final last = find.byKey(const ValueKey('question-99'));
      await tester.scrollUntilVisible(
        last,
        260,
        scrollable: find
            .descendant(
              of: find.byType(GridView),
              matching: find.byType(Scrollable),
            )
            .first,
      );
      await tester.pumpAndSettle();
      await tester.tap(last);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), '5');
      await tester.pump();
      await tester.tap(find.text('Submit test'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Confirm submission'));
      await tester.pumpAndSettle();
      final attempt = state.attempts.first;
      expect(attempt.score, 4);
      expect(attempt.unanswered, 99);
      expect(attempt.numericAnswers[99], '5');
      final restored = AppState();
      await tester.pumpAndSettle();
      expect(restored.attempts.first.testId, numericTest.id);
      final grade = restored.attempts.first.gradeAt(
        numericTest.questions.last,
        99,
      );
      expect(grade.status, AnswerStatus.correct);
      expect(grade.marks, 4);
    },
  );

  test(
    'AppState supports SSC multi-level sub-exams, stages and pinned series',
    () {
      final state = AppState();
      final sscSubs = state.subExamsFor('ssc');
      expect(
        sscSubs,
        containsAll(['CGL', 'CHSL', 'MTS', 'CPO', 'GD', 'Steno']),
      );
      final sscStages = state.stagesFor('ssc');
      expect(sscStages, containsAll(['Tier 1', 'Tier 2']));
      expect(state.isSeriesPinned('SSC CGL 2027 Foundation Series'), isFalse);
      state.togglePinSeries('SSC CGL 2027 Foundation Series');
      expect(state.isSeriesPinned('SSC CGL 2027 Foundation Series'), isTrue);
    },
  );
}

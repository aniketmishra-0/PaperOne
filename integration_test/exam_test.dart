import 'dart:io';
import 'package:flutter/services.dart' show rootBundle;
import 'package:softprep/services/ranking_account.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/data/milestone_test_02.dart';
import 'package:softprep/models/edtech_models.dart';
import 'package:softprep/screens/mock_test_screen.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';
import 'package:softprep/services/paper_media.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('Offline media and portable ranking identity', (tester) async {
    await tester.pumpWidget(const SizedBox());
    await PaperMedia.init();
    final data = await rootBundle.load('assets/milestone_test_02/q01.png');
    debugPrint('Starting offline fixture');
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    final url = 'http://127.0.0.1:${server.port}/q01.png';
    server.listen((request) async {
      request.response.headers.contentType = ContentType('image', 'png');
      request.response.add(
        data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
      );
      await request.response.close();
    });
    try {
      await PaperMedia.fetch(url).timeout(const Duration(seconds: 15));
      debugPrint('Saved');
    } finally {
      await server.close(force: true).timeout(const Duration(seconds: 5));
    }
    expect(
      await PaperMedia.dataUri(null, url),
      await PaperMedia.dataUri(
        null,
        'asset://assets/milestone_test_02/q01.png',
      ),
    );
    debugPrint('Offline read verified');
    final a = RankingAccount('local-qa-source'),
        b = RankingAccount('local-qa-restore');
    expect(await b.restore('invalid'), isFalse);
    expect(
      await b
          .restore(await a.code.timeout(const Duration(seconds: 8)))
          .timeout(const Duration(seconds: 8)),
      isTrue,
    );
    debugPrint('Restore verified');
    expect(
      (await a.signed({}))['participant'],
      (await b.signed({}))['participant'],
    );
  });
  testWidgets('Image exam: zoom, answer, review, palette and grade', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    await PaperMedia.init();
    final state = AppState();
    const original = MilestoneTest02.test;
    final paper = MockTest(
      id: 'gen-qa',
      title: 'Milestone Test - 02',
      examId: 'jee',
      category: TestCategory.fullMock,
      durationMinutes: 20,
      totalMarks: 20,
      difficulty: 'Moderate',
      attemptsLabel: 'QA',
      syllabusTag: 'Maths',
      questions: original.questions,
    );
    await tester.pumpWidget(
      AppStateScope(
        state: state,
        child: SoftPaletteScope(
          palette: SoftPalette.light,
          child: MaterialApp(
            debugShowCheckedModeBanner: false,
            theme: buildSoftTheme(SoftPalette.light),
            home: MockTestScreen(test: paper),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    Future<void> tap(Finder target) async {
      await tester.ensureVisible(target);
      await tester.pumpAndSettle();
      await tester.tap(target);
      await tester.pumpAndSettle();
    }

    expect(find.text('Question 1 of 20'), findsOneWidget);
    if (const bool.fromEnvironment('CAPTURE_PREVIEW')) {
      await tester.pump(const Duration(seconds: 1));
      debugPrint('Exam ready for screenshot');
      await Future<void>.delayed(const Duration(seconds: 5));
    }
    await tap(find.byType(Image).first);
    expect(find.byType(InteractiveViewer), findsOneWidget);
    await tap(find.byIcon(Icons.close_rounded));
    await tap(find.text('A'));
    expect(find.text('Unsaved response'), findsOneWidget);
    await tap(find.text('Save & Next'));
    expect(find.text('Question 2 of 20'), findsOneWidget);
    await tap(find.text('Mark for Review & Next'));
    await tap(find.byIcon(Icons.grid_view_rounded));
    await tap(find.byKey(const ValueKey('question-0')).last);
    expect(find.byIcon(Icons.radio_button_checked_rounded), findsOneWidget);
    await tap(find.text('Submit test'));
    await tap(find.text('Confirm submission'));
    expect(find.text('TEST SUBMITTED'), findsOneWidget);
    final attempt = state.attempts.first;
    expect(attempt.score, 1);
    expect(attempt.marked, contains(1));
    expect(attempt.unanswered, 19);
  });
}

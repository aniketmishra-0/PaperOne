import 'package:softprep/services/student_session.dart';
import 'package:softprep/main.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:softprep/data/mock_data.dart';
import 'package:softprep/models/student_layout.dart';

void main() {
  testWidgets(
    'cached layout reorders tabs and opens the correct screen offline',
    (tester) async {
      SharedPreferences.setMockInitialValues({
        'paperone.student.fixture': jsonEncode({
          'hasChosenCohort': true,
          'selectedExamId': 'jee',
          'serverUrl': 'https://punepcmc-vp.hf.space',
          'presentation': {
            'revision': 4,
            'layout': {
              'tabs': [
                {
                  'id': 'tests',
                  'label': 'Papers',
                  'title': 'Custom exam centre',
                },
              ],
              'sections': [
                {'id': 'lesson', 'hidden': true},
              ],
              'shortcuts': [],
              'batches': [],
              'papers': [],
              'cards': [
                {
                  'id': '1',
                  'page': 'home',
                  'before': 'lesson',
                  'exam': 'jee',
                  'title': 'Ready for JEE?',
                  'action': 'tests',
                  'button': 'Start',
                },
                {
                  'id': '2',
                  'page': 'home',
                  'before': 'lesson',
                  'exam': 'neet',
                  'title': 'Ready for NEET?',
                },
              ],
            },
          },
        }),
      });
      await tester.pumpWidget(
        const PaperOneApp(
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
      expect(find.text('Ready for JEE?'), findsOneWidget);
      expect(find.text('Ready for NEET?'), findsNothing);
      expect(find.text('CONTINUE LEARNING'), findsNothing);
      expect(
        tester.getCenter(find.text('Papers')).dx,
        lessThan(tester.getCenter(find.text('Home')).dx),
      );
      await tester.tap(find.text('Start').first);
      await tester.pump();
      expect(find.text('Custom exam centre'), findsOneWidget);
    },
  );

  test(
    'layout overrides are scoped and do not change paid access or test rules',
    () {
      final batch = MockData.batches.first, paper = MockData.mockTests.first;
      final config = StudentLayout.parse(
        jsonDecode(
          jsonEncode({
            'revision': 7,
            'layout': {
              'spacing': 'compact',
              'tabs': [
                {'id': 'practice', 'label': 'Learn'},
              ],
              'sections': [
                {'id': 'plan', 'hidden': true},
              ],
              'shortcuts': [],
              'batches': [
                {
                  'id': batch.id,
                  'hidden': true,
                  'title': 'New name',
                  'isFree': true,
                },
              ],
              'papers': [
                {'id': paper.id, 'title': 'Weekly', 'hidden': true},
              ],
              'cards': [
                {
                  'id': 'welcome',
                  'page': 'tests',
                  'before': 'top',
                  'exam': 'jee',
                },
              ],
            },
          }),
        ),
      )!;
      expect(config.order('tabs', StudentLayout.pages), [
        'practice',
        'home',
        'batches',
        'tests',
        'profile',
      ]);
      expect(config.visible('plan'), isFalse);
      expect(config.cards('tests', 'top', 'jee'), hasLength(1));
      expect(config.cards('tests', 'top', 'neet'), isEmpty);
      expect(config.catalog([batch], (_) => false), isEmpty);
      final unlocked = config.catalog([batch], (_) => true).single;
      expect(unlocked.title, 'New name');
      expect(unlocked.price, batch.price);
      expect(unlocked.isFree, isFalse);
      expect(config.tests([paper], null), isEmpty);
      final resumed = config.tests([paper], paper.id).single;
      expect(resumed.title, 'Weekly');
      expect(resumed.questions, same(paper.questions));
      expect(resumed.durationMinutes, paper.durationMinutes);
      expect(StudentLayout.parse(config.json)?.revision, 7);
      expect(
        StudentLayout.parse({
          'revision': 3,
          'layout': {'tabs': 'oops'},
        }),
        isNull,
      );
      expect(
        StudentLayout.fallback.order('sections', StudentLayout.home),
        StudentLayout.home,
      );
    },
  );
}

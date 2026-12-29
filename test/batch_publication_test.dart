import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/state/app_state.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  Map<String, Object> paper(String id) => {
    'id': id,
    'title': id,
    'examId': 'jee',
    'questions': [
      {
        'text': '1+1?',
        'options': ['1', '2'],
        'correctIndex': 1,
      },
    ],
  };

  test(
    'Offline batch excludes personal mistake drills but keeps study downloads',
    () async {
      SharedPreferences.setMockInitialValues({
        'softprep_state_v1': jsonEncode({
          'downloads': [paper('mistakes-123'), paper('math-paper')],
        }),
      });
      final state = AppState();
      addTearDown(state.dispose);
      await state.ready;
      final ids = state.batchPapers('jee').map((test) => test.id);
      expect(ids, contains('math-paper'));
      expect(ids, isNot(contains('mistakes-123')));
      expect(state.allTests.map((test) => test.id), contains('mistakes-123'));
    },
  );

  test(
    'A refreshed batch excludes a removed paper without losing saved progress',
    () async {
      final original = HttpOverrides.current;
      HttpOverrides.global = null;
      addTearDown(() => HttpOverrides.global = original);
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      var online = true;
      final papers = [paper('withdrawn'), paper('retained')];
      server.listen((request) async {
        if (!online) request.response.statusCode = 503;
        request.response.write(
          jsonEncode(
            request.uri.path == '/api/bootstrap'
                ? {'taxonomy': [], 'tests': papers}
                : {},
          ),
        );
        await request.response.close();
      });
      SharedPreferences.setMockInitialValues({
        'softprep_state_v1': jsonEncode({
          'serverUrl': 'http://127.0.0.1:${server.port}',
        }),
      });
      final state = AppState();
      await state.ready;
      expect(state.remoteTestsCount, 2);
      for (final test
          in state
              .batchPapers('jee')
              .where((t) => t.id == 'withdrawn' || t.id == 'retained')
              .toList()) {
        state.keepOffline(test);
      }
      state.saveTestProgress(
        testId: 'withdrawn',
        index: 0,
        remainingSeconds: 60,
        answers: {0: 1},
        marked: {},
        numericAnswers: {},
      );
      papers.removeAt(0);
      expect(await state.syncFromServer(), isTrue);
      void verify(AppState current) {
        final ids = current.batchPapers('jee').map((test) => test.id);
        expect(ids, contains('retained'));
        expect(ids, isNot(contains('withdrawn')));
        expect(current.savedTestSession?['testId'], 'withdrawn');
        expect(current.allTests.map((test) => test.id), contains('withdrawn'));
      }

      verify(state);
      state.dispose();
      online = false;
      final restored = AppState();
      addTearDown(restored.dispose);
      await restored.ready;
      verify(restored);
    },
  );
}

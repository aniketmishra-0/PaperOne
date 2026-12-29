import 'dart:io';
import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/services/student_session.dart';
import 'package:softprep/state/app_state.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'Account caches isolate local data, retry pending changes and restore sessions',
    () async {
      SharedPreferences.setMockInitialValues({
        'softprep_state_v1': jsonEncode({
          'isAuthenticated': true,
          'userEmail': 'demo@example.test',
          'completedLectureIds': ['legacy'],
        }),
      });
      final original = HttpOverrides.current;
      HttpOverrides.global = null;
      addTearDown(() => HttpOverrides.global = original);
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      final origin = 'http://127.0.0.1:${server.port}';
      final progress = <String, dynamic>{'exam': 'ssc', 'done:lec-f1': true};
      var online = true;
      server.listen((r) async {
        final data = await utf8.decoder.bind(r).join();
        final res = r.response;
        if (r.uri.path == '/api/student/login') {
          expect(r.headers.value('x-paperone'), 'mobile');
          expect(jsonDecode(data)['email'], 'demo@example.test');
          res.write(
            jsonEncode({
              'user': {
                'id': 'fixture',
                'email': 'demo@example.test',
                'name': 'Test',
              },
              'token': 'secret-fixture',
            }),
          );
        } else if (r.uri.path == '/api/student/sync') {
          expect(r.headers.value('authorization'), 'Bearer secret-fixture');
          if (online) {
            progress.addAll(jsonDecode(data)['changes']);
            res.write(
              jsonEncode({
                'user': {'id': 'fixture'},
                'progress': progress,
                'revision': 1,
              }),
            );
          } else {
            res.statusCode = 503;
            res.write('{}');
          }
        } else {
          res.write('{}');
        }
        await res.close();
      });
      final session = await StudentSession.authenticate(
        origin,
        email: 'demo@example.test',
        password: 'fixture-test',
        exam: 'jee',
      );
      final state = AppState(session: session);
      await state.ready;
      await state.syncProgress();
      expect(state.completedLectureIds, {'lec-f1'});
      expect(state.selectedExamId, 'ssc');
      online = false;
      state.toggleLectureCompleted('lec-f1');
      state.toggleNoteSaved('n-2');
      state.saveLecturePosition('ssc', 'lec-s1', .75);
      await state.syncProgress();
      expect(state.syncStatus, contains('pending'));
      state.dispose();
      final disk = await SharedPreferences.getInstance();
      expect(
        disk.getString(session.prefsKey),
        isNot(contains('secret-fixture')),
      );
      online = true;
      final restored = AppState(session: session);
      await restored.ready;
      await restored.syncProgress();
      expect(progress['note:n-2'], true);
      expect(progress['done:lec-f1'], false);
      expect(progress['position:lec-s1'], .75);
      expect(restored.syncStatus, contains('synced'));
      restored.dispose();
    },
  );
}

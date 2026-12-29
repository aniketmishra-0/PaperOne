import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:softprep/services/student_session.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets(
    'Student session survives a secure storage read and logout removes it',
    (tester) async {
      // Never replace a real student's session on a test device.
      if (await StudentSession.restore() != null) {
        fail('Run on a signed-out test device.');
      }
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((r) async {
        await r.drain<void>();
        r.response.write(
          jsonEncode({
            'user': {
              'id': 'simulator',
              'name': 'Student',
              'email': 'student@example.test',
            },
            'token': 'test-only',
          }),
        );
        await r.response.close();
      });
      final session = await StudentSession.authenticate(
        'http://127.0.0.1:${server.port}',
        email: 'student@example.test',
        password: 'test-only-password',
        exam: 'jee',
      );
      try {
        await session.save();
        final restored = await StudentSession.restore();
        expect(restored?.id, session.id);
        expect(restored?.token, session.token);
      } finally {
        await session.forget();
      }
      expect(await StudentSession.restore(), isNull);
    },
  );
}

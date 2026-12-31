import 'package:softprep/services/student_session.dart';
import 'dart:io';
import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/screens/study_sheets.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('Read batch PDF, save, restore without network, remove', (
    tester,
  ) async {
    final bytes = (await rootBundle.load(
      'assets/notes/n-1.pdf',
    )).buffer.asUint8List();
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    const id = '10000000-0000-4000-8000-000000000001';
    final url = 'http://127.0.0.1:${server.port}';
    const key = '12345678901234567890123456789012';
    bool revoked = false;
    bool expired = false;
    server.listen((r) async {
      final valid =
          !revoked &&
          r.headers.value('x-study-access') == key &&
          r.headers.value('x-study-email') == 'student%40example.com';
      final now =
          DateTime.now().millisecondsSinceEpoch - (expired ? 86401000 : 0);
      final res = r.response;
      if (r.uri.path == '/api/materials') {
        res.write(
          jsonEncode({
            'access': [if (valid) 'lakshya-jee'],
            'now': now,
            'offlineUntil': now + 86400000,
            'materials': [
              if (valid)
                {
                  'id': id,
                  'title': 'QA • Mechanics',
                  'batchId': 'lakshya-jee',
                  'subject': 'Physics',
                  'pages': 2,
                  'bytes': bytes.length,
                  'sha256': sha256.convert(bytes).toString(),
                },
            ],
          }),
        );
      } else if (valid && r.uri.path == '/api/materials/$id/file') {
        res.add(bytes);
      } else {
        res.statusCode = 404;
      }
      await res.close();
    });
    Future<AppState> boot() async {
      SharedPreferences.setMockInitialValues({
        'paperone.student.fixture': jsonEncode({
          'serverUrl': url,
          'userEmail': 'student@example.com',
          'enrolledBatchIds': ['lakshya-jee'],
        }),
      });
      final state = AppState(
        session: StudentSession(
          id: 'fixture',
          email: 'student@example.com',
          name: 'Test Student',
          server: url,
          token: 'fixture',
        ),
      );
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.dark,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.dark),
              home: Scaffold(
                body: Builder(
                  builder: (ctx) => Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        TextButton(
                          onPressed: () => showStudyLibrarySheet(ctx),
                          child: const Text('Library'),
                        ),
                        TextButton(
                          onPressed: () => showDownloadsSheet(ctx),
                          child: const Text('Downloads'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await state.pdfs.refresh();
      await tester.pumpAndSettle();
      return state;
    }

    final state = await boot();
    expect(state.isEnrolled('lakshya-jee'), false);
    expect(state.pdfs.published, isEmpty);
    await state.pdfs.activate('lakshya-jee', key);
    expect(state.isEnrolled('lakshya-jee'), true);
    final item = state.pdfs.published.firstWhere((m) => m.id == id);
    if (state.pdfs.has(item)) await state.pdfs.remove(item);
    Future<void> tap(Finder finder) async {
      await tester.tap(finder);
      await tester.pumpAndSettle();
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pumpAndSettle();
    }

    await tap(find.text('Library'));
    await tap(find.text('All batches & notes'));
    await tap(find.text('Lakshya JEE 2027').last);
    expect(find.text('QA • Mechanics'), findsOneWidget);
    await tap(find.text('QA • Mechanics'));
    expect(find.text('Page 1 / 2'), findsOneWidget);
    expect(state.pdfs.has(item), false);
    await tap(find.byTooltip('Save offline'));
    expect(state.pdfs.has(item), true);
    expired = true;
    await state.pdfs.refresh();
    await tester.pumpAndSettle();
    expect(state.pdfs.saved, isEmpty);
    expect(find.text('Reconnect and verify batch access.'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expired = false;
    await state.pdfs.refresh();
    expect(state.pdfs.has(item), true);
    revoked = true;
    await state.pdfs.refresh();
    expect(state.pdfs.saved, isEmpty);
    await expectLater(state.pdfs.obtain(item), throwsFormatException);
    revoked = false;
    await state.pdfs.activate('lakshya-jee', key);
    await server.close(force: true);
    await tester.pumpWidget(const SizedBox());
    final restarted = await boot();
    expect(restarted.pdfs.offline, true);
    await tap(find.text('Downloads'));
    await tap(find.text('QA • Mechanics'));
    expect(find.text('Page 1 / 2'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tap(find.byTooltip('Remove download'));
    await tap(find.text('Remove'));
    expect(restarted.pdfs.saved, isEmpty);
    await tester.pumpWidget(const SizedBox());
  });
}

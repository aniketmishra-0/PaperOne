import 'dart:io';
import 'package:file_selector/file_selector.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/data/milestone_test_02.dart';
import 'package:softprep/data/mock_data.dart';
import 'package:softprep/screens/mock_test_screen.dart';
import 'package:softprep/screens/pw_sheets.dart';
import 'package:softprep/screens/pdf_reader_screen.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  Future<void> preview(WidgetTester tester, String name) async {
    await tester.pumpAndSettle();
    await tester.pump(const Duration(milliseconds: 600));
    if (const bool.fromEnvironment('CAPTURE_PREVIEW')) {
      debugPrint('capture-$name');
      await Future<void>.delayed(const Duration(seconds: 3));
    }
  }

  Future<void> render(WidgetTester tester, Widget home) async {
    SharedPreferences.setMockInitialValues({});
    final app = AppState();
    await tester.pumpWidget(
      AppStateScope(
        state: app,
        child: SoftPaletteScope(
          palette: SoftPalette.dark,
          child: MaterialApp(
            debugShowCheckedModeBanner: false,
            theme: buildSoftTheme(SoftPalette.dark),
            home: home,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('Dark exam and full colour fallback keep the same question', (
    tester,
  ) async {
    await render(tester, const MockTestScreen(test: MilestoneTest02.test));
    await preview(tester, 'question');
    await tester.tap(find.byType(Image).first);
    await tester.pumpAndSettle();
    expect(find.byType(InteractiveViewer), findsOneWidget);
    await tester.tap(find.text('Original'));
    await tester.pumpAndSettle();
    expect(find.text('Dark mode'), findsOneWidget);
    await tester.tap(find.text('Dark mode'));
    await tester.pumpAndSettle();
    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle();
    expect(find.text('Question 1 of 20'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets(
    'Open notes from the library, change page, toggle night mode and return',
    (tester) async {
      await render(
        tester,
        Scaffold(
          body: Builder(
            builder: (ctx) => Center(
              child: TextButton(
                onPressed: () => showStudyLibrarySheet(ctx),
                child: const Text('Library'),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Library'));
      await tester.pumpAndSettle();
      for (final note in MockData.notes) {
        final item = find.byKey(ValueKey('open-pdf-${note.id}'));
        await tester.ensureVisible(item);
        await tester.pumpAndSettle();
        await tester.tap(item);
        await tester.pumpAndSettle();
        expect(find.byType(PdfReaderScreen), findsOneWidget);
        expect(find.text('Page 1 / 2'), findsOneWidget);
        if (note == MockData.notes.first) {
          await preview(tester, 'pdf');
          await tester.tap(find.byTooltip('Remove bookmark'));
          await tester.pumpAndSettle();
          await tester.tap(find.byTooltip('Bookmark'));
          await tester.pumpAndSettle();
        }
        await tester.tap(find.byTooltip('Next page'));
        await tester.pumpAndSettle();
        expect(find.text('Page 2 / 2'), findsOneWidget);
        await tester.tap(find.byTooltip('Original pages'));
        await tester.pumpAndSettle();
        expect(find.text('Page 2 / 2'), findsOneWidget);
        await tester.pageBack();
        await tester.pumpAndSettle();
        expect(find.byType(PdfReaderScreen), findsNothing);
      }
      await tester.tap(find.byKey(const ValueKey('open-pdf-n-1')));
      await tester.pumpAndSettle();
      expect(find.text('Page 2 / 2'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    },
  );
  testWidgets('A local PDF opens in the same reader', (tester) async {
    final file = File('${Directory.systemTemp.path}/paperone-reader-test.pdf');
    final bytes = await rootBundle.load('assets/notes/n-1.pdf');
    await file.writeAsBytes(
      bytes.buffer.asUint8List(bytes.offsetInBytes, bytes.lengthInBytes),
    );
    try {
      await render(tester, PdfReaderScreen.local(file: XFile(file.path)));
      expect(find.text('Page 1 / 2'), findsOneWidget);
      expect(find.text('paperone-reader-test.pdf'), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
    } finally {
      await file.delete();
    }
  });
}

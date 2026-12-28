import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/screens/main_shell.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  for (final dark in [false, true]) {
    testWidgets('OneAI is docked and opens a usable chat (dark=$dark)', (
      tester,
    ) async {
      SharedPreferences.setMockInitialValues({
        'softprep_state_v1': '{"aiOrbX":14,"aiOrbY":121}',
      });
      final state = AppState();
      final palette = dark ? SoftPalette.dark : SoftPalette.light;
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: palette,
            child: MaterialApp(
              debugShowCheckedModeBanner: false,
              theme: buildSoftTheme(palette),
              home: const MainShell(),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final shortcut = find.byKey(const ValueKey('oneai-shortcut'));
      final center = tester.getCenter(shortcut);
      expect(
        center.dx,
        greaterThan(tester.getCenter(find.text('Profile').last).dx),
      );
      expect(
        (center.dy - tester.getCenter(find.text('Profile').last).dy).abs(),
        lessThan(20),
      );
      Future<void> preview(String name) async {
        if (const bool.fromEnvironment('CAPTURE_PREVIEW')) {
          debugPrint('capture-$name');
          await Future<void>.delayed(const Duration(seconds: 3));
        }
      }

      if (!dark) await preview('dock');
      await tester.drag(shortcut, const Offset(-175, -265));
      await tester.pumpAndSettle();
      expect(tester.getCenter(shortcut), center);
      state.setTab(2);
      await tester.pumpAndSettle();
      expect(tester.getCenter(shortcut), center);
      await tester.tap(shortcut);
      await tester.pumpAndSettle();
      expect(find.text('OneAI'), findsOneWidget);
      await preview(dark ? 'dark' : 'light');
      await tester.tap(find.text('Solve a question'));
      await tester.pumpAndSettle();
      expect(
        find.textContaining('Solve this question step by step'),
        findsOneWidget,
      );
      await tester.tap(find.byTooltip('Close OneAI'));
      await tester.pumpAndSettle();
      expect(tester.getCenter(shortcut), center);
      state.toggleFloatingAi(false);
      await tester.pumpAndSettle();
      expect(shortcut, findsNothing);
      await tester.pumpWidget(const SizedBox());
    });
  }
}

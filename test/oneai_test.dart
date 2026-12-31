import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:softprep/widgets/floating_ai_orb.dart';
import 'package:softprep/state/app_state.dart';
import 'package:softprep/theme/soft_theme.dart';

void main() {
  testWidgets(
    'OneAI starts fresh on launch, stays in memory, and keeps controls usable on small screens',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(320, 568);
      addTearDown(tester.view.reset);
      // Old persisted chats on disk must NOT be restored on a fresh app launch.
      SharedPreferences.setMockInitialValues({
        'softprep_state_v1': jsonEncode({
          'aiMessages': [
            {'role': 'user', 'content': 'Explain mass.'},
            {'role': 'assistant', 'content': 'Mass measures inertia.'},
          ],
        }),
      });
      final state = AppState();
      await tester.pumpWidget(
        AppStateScope(
          state: state,
          child: SoftPaletteScope(
            palette: SoftPalette.light,
            child: MaterialApp(
              theme: buildSoftTheme(SoftPalette.light),
              home: const Scaffold(body: Center(child: OneAiShortcut())),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(state.aiMessages, isEmpty);
      await tester.tap(find.byKey(const ValueKey('oneai-shortcut')));
      await tester.pumpAndSettle();
      expect(find.text('What are we studying?'), findsOneWidget);

      await tester.enterText(find.byType(TextField), 'Explain mass.');
      await tester.pump();
      await tester.tap(find.byTooltip('Send message'));
      await tester.pumpAndSettle();
      expect(state.aiMessages, isNotEmpty);

      await tester.tap(find.byTooltip('Clear chat'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(state.aiMessages, isNotEmpty);

      await tester.enterText(
        find.byType(TextField),
        'Can you give me an example?',
      );
      tester.view.viewInsets = const FakeViewPadding(bottom: 290);
      await tester.pumpAndSettle();
      expect(
        tester.getBottomRight(find.byTooltip('Send message')).dy,
        lessThanOrEqualTo(278),
      );
      expect(tester.takeException(), isNull);
      tester.view.resetViewInsets();
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('Clear chat'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Clear chat'));
      await tester.pumpAndSettle();
      expect(state.aiMessages, isEmpty);
      expect(find.text('What are we studying?'), findsOneWidget);
    },
  );
}

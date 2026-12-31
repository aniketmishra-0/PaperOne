import '../screens/batch_detail_screen.dart';
import '../screens/test_briefing_screen.dart';
import '../screens/mock_test_screen.dart';
import 'package:material_ui/material_ui.dart';
import '../models/student_layout.dart';
import '../screens/study_sheets.dart';
import '../state/app_state.dart';
import 'neumorphic.dart';

Iterable<Widget> layoutCards(
  BuildContext context,
  AppState app,
  String page,
  String before,
) sync* {
  final theme = Theme.of(context).textTheme;
  for (final card in app.layout.cards(page, before, app.selectedExamId)) {
    final action = StudentLayout.value(card, 'action', '');
    final target = StudentLayout.value(card, 'target', '');
    final index = StudentLayout.pages.indexOf(action);
    final body = StudentLayout.value(card, 'body', '');
    final enabled = index >= 0 || action == 'library' || action == 'doubts';
    yield Padding(
      key: ValueKey('card-${card["id"]}'),
      padding: EdgeInsets.only(
        top: page == 'home' ? app.layout.gap : 0,
        bottom: page == 'home' ? 0 : 18,
      ),
      child: SoftTap(
        borderRadius: 24,
        padding: const EdgeInsets.all(18),
        onTap: !enabled
            ? null
            : () {
                if (target.isNotEmpty && action == 'batches') {
                  final batch = app.catalogBatches
                      .where((b) => b.id == target)
                      .firstOrNull;
                  if (batch != null) {
                    Navigator.push(
                      context,
                      MaterialPageRoute<void>(
                        builder: (_) => BatchDetailScreen(batch: batch),
                      ),
                    );
                    return;
                  }
                }
                if (target.isNotEmpty && action == 'tests') {
                  final paper = app.catalogTests
                      .where((t) => t.id == target)
                      .firstOrNull;
                  if (paper != null &&
                      !paper.isLocked &&
                      (!paper.isPro || app.hasPassPro) &&
                      paper.questions.isNotEmpty) {
                    final session = app.savedTestSession;
                    Navigator.push(
                      context,
                      MaterialPageRoute<void>(
                        builder: (_) => session?['testId'] == paper.id
                            ? MockTestScreen(
                                test: paper,
                                resumeSession: session,
                              )
                            : TestBriefingScreen(test: paper),
                      ),
                    );
                    return;
                  }
                }
                if (action == 'library') {
                  showStudyLibrarySheet(context);
                } else if (action == 'doubts') {
                  app.openPractice(2);
                } else {
                  app.setTab(index);
                }
              },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              StudentLayout.value(card, 'title', ''),
              style: theme.titleLarge,
            ),
            if (body.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(body, style: theme.bodyMedium),
            ],
            if (enabled) ...[
              const SizedBox(height: 14),
              Row(
                children: [
                  Flexible(
                    child: Text(
                      StudentLayout.value(
                        card,
                        'button',
                        app.isHindi ? 'खोलें' : 'Open',
                      ),
                      style: theme.titleSmall,
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Icon(Icons.arrow_forward_rounded, size: 18),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

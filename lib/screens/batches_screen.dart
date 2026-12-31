import '../widgets/layout_cards.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:material_ui/material_ui.dart';
import '../l10n/strings.dart';
import '../models/edtech_models.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import '../widgets/neumorphic.dart';
import '../widgets/study_catalog.dart';
import 'batch_detail_screen.dart';

class BatchesScreen extends StatefulWidget {
  const BatchesScreen({super.key});

  @override
  State<BatchesScreen> createState() => _BatchesScreenState();
}

class _BatchesScreenState extends State<BatchesScreen> {
  final _searchCtrl = TextEditingController();
  int _filterIndex = 0; // 0 All, 1 Enrolled, 2 Free, 3 Pro
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<BatchCourse> _filtered(AppState app) {
    return app.catalogBatches.where((b) {
      if (b.examId != app.selectedExamId) return false;
      if (_filterIndex == 1 && !app.isEnrolled(b.id)) return false;
      if (_filterIndex == 2 && !b.isFree) return false;
      if (_filterIndex == 3 && b.isFree) return false;
      if (_query.isNotEmpty) {
        final q = _query.toLowerCase();
        return b.title.toLowerCase().contains(q) ||
            b.subtitle.toLowerCase().contains(q) ||
            b.facultyName.toLowerCase().contains(q) ||
            b.subjects.any((s) => s.toLowerCase().contains(q));
      }
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final app = AppStateScope.of(context);
    final hi = app.isHindi;
    final items = _filtered(app);
    final total = app.catalogBatches.where((b) => b.examId == app.selectedExamId);
    final mine = total.where((b) => app.isEnrolled(b.id)).length;
    final text = Theme.of(context).textTheme;
    final count = items.length;
    final insets = MediaQuery.paddingOf(context);
    return RefreshIndicator(
      edgeOffset: insets.top,
      onRefresh: () async {
        await app.syncFromServer();
      },
      child: ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      scrollCacheExtent: const ScrollCacheExtent.pixels(750),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: EdgeInsets.fromLTRB(18, insets.top + 14, 18, insets.bottom + 118),
      children: [
        CatalogHeader(
          app.layout.text('tabs','batches',AppStrings.of(hi).batchesTitle),
          '${app.selectedExam.shortName}  ·  $mine ${hi ? "बैच में शामिल" : "enrolled"}',
        ),
        const SizedBox(height: 20),
        ...layoutCards(context,app,'batches','top'),
        CatalogSearch(
          controller: _searchCtrl,
          hint: hi ? 'बैच, विषय या शिक्षक खोजें' : 'Search batches, subjects or faculty',
          onChanged: (val) => setState(() => _query = val.trim()),
        ),
        const SizedBox(height: 14),
        SoftSegmentedControl(
          labels: hi
              ? const ['सभी', 'मेरे बैच', 'मुफ़्त', 'प्रो']
              : const ['All', 'Enrolled', 'Free', 'Pro'],
          selectedIndex: _filterIndex,
          onChanged: (i) {
            app.triggerHaptic('select');
            setState(() => _filterIndex = i);
          },
        ),
        const SizedBox(height: 22),
        Row(
          children: [
            Expanded(
              child: Text(
                _filterIndex == 1
                    ? (hi ? 'मेरे बैच' : 'My batches')
                    : (hi ? 'उपलब्ध बैच' : 'Explore batches'),
                style: text.titleLarge,
              ),
            ),
            Text(
              hi
                  ? '$count बैच'
                  : count == 1
                  ? '1 batch'
                  : '$count batches',
              style: text.bodySmall,
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (items.isEmpty)
          SoftSurface(
            borderRadius: 26,
            padding: const EdgeInsets.all(22),
            child: Column(
              children: [
                Icon(Icons.school_outlined, size: 30, color: SoftPalette.of(context).textSecondary),
                const SizedBox(height: 10),
                Text(hi ? 'कोई बैच नहीं मिला' : 'No matching batches', style: text.titleMedium),
                const SizedBox(height: 14),
                CatalogAction(
                  total.isEmpty
                      ? (hi ? 'परीक्षा बदलें' : 'Change exam')
                      : (hi ? 'सभी बैच देखें' : 'Show all batches'),
                  onTap: () {
                    if (total.isEmpty) {
                      Scaffold.of(context).openEndDrawer();
                      return;
                    }
                    _searchCtrl.clear();
                    setState(() {
                      _filterIndex = 0;
                      _query = '';
                    });
                  },
                ),
              ],
            ),
          )
        else
          for (final batch in items)
            Padding(
              padding: const EdgeInsets.only(bottom: 20),
              child: BatchOverview(
                batch,
                onTap: () {
                  FocusScope.of(context).unfocus();
                  Navigator.push(
                    context,
                    MaterialPageRoute<void>(builder: (_) => BatchDetailScreen(batch: batch)),
                  );
                },
              ),
            ),
        ...layoutCards(context,app,'batches','end'),
      ],
      ),
    );
  }
}

part of 'mock_test_screen.dart';

enum _QuestionStatus {
  answered('Answered', 'उत्तर दिया', Icons.check_rounded),
  skipped('Not answered', 'उत्तर नहीं दिया', Icons.remove_rounded),
  unseen('Not visited', 'नहीं देखा', null),
  review('Marked for review', 'समीक्षा के लिए', Icons.flag_rounded),
  both('Answered & marked', 'उत्तर और समीक्षा', Icons.flag_rounded);

  const _QuestionStatus(this.en, this.hi, this.icon);
  final String en;
  final String hi;
  final IconData? icon;
  bool get filled => this == answered || this == both;
  String label(bool hindi) => hindi ? hi : en;
}

// The strip and full palette use the same symbols.
class _QuestionNumber extends StatelessWidget {
  const _QuestionNumber({
    super.key,
    required this.index,
    required this.status,
    required this.current,
    required this.locked,
    required this.onTap,
    required this.hindi,
  });

  final int index;
  final _QuestionStatus status;
  final bool current, locked, hindi;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final ink = status.filled ? p.onAccent : p.textPrimary;
    return Semantics(
      label:
          '${hindi ? "प्रश्न" : "Question"} ${index + 1}, ${status.label(hindi)}'
          '${locked ? (hindi ? ", बंद" : ", locked") : ""}',
      button: true,
      enabled: !locked,
      selected: current,
      excludeSemantics: true,
      onTap: locked ? null : onTap,
      child: GestureDetector(
        onTap: locked ? null : onTap,
        behavior: HitTestBehavior.opaque,
        child: Container(
          margin: const EdgeInsets.all(2),
          padding: const EdgeInsets.all(2),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(9),
            border: Border.all(
              width: 1.6,
              color: current ? p.accent : Colors.transparent,
            ),
          ),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: status.filled ? p.accent : p.surfaceElevated,
              border: Border.all(color: status.filled ? p.accent : p.divider),
              borderRadius: BorderRadius.circular(5),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Flexible(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      '${index + 1}',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                        height: 1.1,
                        color: ink,
                      ),
                    ),
                  ),
                ),
                if (status.icon != null || locked)
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      if (status.icon != null)
                        Icon(status.icon, color: ink, size: 12),
                      if (locked)
                        Icon(Icons.lock_outline, color: ink, size: 11),
                    ],
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ExamPalette extends StatefulWidget {
  const _ExamPalette({
    required this.sections,
    required this.subject,
    required this.current,
    required this.status,
    required this.locked,
    required this.onSelect,
    required this.hindi,
    this.close,
    this.clock,
  });

  final Map<String, List<int>> sections;
  final String subject;
  final int current;
  final _QuestionStatus Function(int) status;
  final bool Function(int) locked;
  final ValueChanged<int> onSelect;
  final VoidCallback? close;
  final Widget? clock;
  final bool hindi;

  @override
  State<_ExamPalette> createState() => _ExamPaletteState();
}

class _ExamPaletteState extends State<_ExamPalette> {
  late String subject = widget.subject;
  int filter = 0;

  @override
  void didUpdateWidget(_ExamPalette oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.current != widget.current) subject = widget.subject;
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final hi = widget.hindi;
    final indices = widget.sections[subject]!;
    final counts = <_QuestionStatus, int>{};
    for (final i in indices) {
      counts.update(widget.status(i), (n) => n + 1, ifAbsent: () => 1);
    }
    final filtered = indices.where((i) {
      final state = widget.status(i);
      return filter == 0 ||
          filter == 1 && !state.filled ||
          filter == 2 &&
              (state == _QuestionStatus.both ||
                  state == _QuestionStatus.review);
    }).toList();
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 8),
      child: LayoutBuilder(
        builder: (_, constraints) => Column(
          children: [
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: constraints.maxHeight * .58,
              ),
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            hi ? 'प्रश्न सूची' : 'Question palette',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                        ),
                        if (widget.clock != null) widget.clock!,
                        if (widget.close != null)
                          IconButton(
                            tooltip: hi ? 'बंद करें' : 'Close palette',
                            onPressed: widget.close,
                            icon: const Icon(Icons.close_rounded),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final name in widget.sections.keys)
                          SoftChip(
                            label: name,
                            isActive: subject == name,
                            onTap: () => setState(() => subject = name),
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    for (final state in _QuestionStatus.values)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 3),
                        child: Row(
                          children: [
                            Container(
                              width: 26,
                              height: 23,
                              decoration: BoxDecoration(
                                color: state.filled
                                    ? p.accent
                                    : p.surfaceElevated,
                                border: Border.all(
                                  color: state.filled ? p.accent : p.divider,
                                ),
                                borderRadius: BorderRadius.circular(5),
                              ),
                              child: state.icon == null
                                  ? null
                                  : Icon(
                                      state.icon,
                                      size: 15,
                                      color: state.filled
                                          ? p.onAccent
                                          : p.textPrimary,
                                    ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                state.label(hi),
                                style: TextStyle(
                                  fontSize: 13,
                                  color: p.textPrimary,
                                ),
                              ),
                            ),
                            Text(
                              '${counts[state] ?? 0}',
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                color: p.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 10),
                    Text(
                      hi
                          ? 'समीक्षा के लिए रखे गए उत्तरों के भी अंक गिने जाएंगे।'
                          : 'Answered questions marked for review count towards your score.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            SoftSegmentedControl(
              labels: hi
                  ? ['सभी', 'बाकी', 'समीक्षा']
                  : ['All', 'Unanswered', 'Marked'],
              selectedIndex: filter,
              onChanged: (v) => setState(() => filter = v),
              fontSize: 11,
            ),
            Divider(color: p.divider),
            Expanded(
              child: filtered.isEmpty
                  ? Center(
                      child: Text(
                        hi ? 'कोई प्रश्न नहीं' : 'No matching questions',
                      ),
                    )
                  : GridView.builder(
                      key: ValueKey((subject, filter)),
                      primary: false,
                      gridDelegate:
                          const SliverGridDelegateWithMaxCrossAxisExtent(
                            maxCrossAxisExtent: 56,
                          ),
                      itemCount: filtered.length,
                      itemBuilder: (_, position) {
                        final i = filtered[position];
                        return _QuestionNumber(
                          key: ValueKey('question-$i'),
                          index: i,
                          status: widget.status(i),
                          current: widget.current == i,
                          locked: widget.locked(i),
                          hindi: hi,
                          onTap: () => widget.onSelect(i),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

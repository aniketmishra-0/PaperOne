part of 'mock_test_screen.dart';

extension _ExamTools on _MockTestScreenState {
  void _tools(bool hi) {
    final q = widget.test.questions[_index];
    final translated =
        (q.textHi?.isNotEmpty ?? false) || (q.optionsHi?.isNotEmpty ?? false);
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(18, 0, 18, 18),
          child: StatefulBuilder(
            builder: (_, refresh) => Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '${widget.test.simulator} · ${_practice ? "Practice" : "Real Exam"}',
                  style: Theme.of(ctx).textTheme.titleMedium,
                ),
                Row(
                  children: [
                    Text('Aa', style: TextStyle(fontSize: _font)),
                    Expanded(
                      child: Slider(
                        min: 14,
                        max: 24,
                        divisions: 10,
                        value: _font,
                        label: '${_font.round()}',
                        onChanged: (v) {
                          _change(() => _font = v);
                          refresh(() {});
                        },
                      ),
                    ),
                    Text('${_font.round()}'),
                  ],
                ),
                ListTile(
                  leading: const Icon(Icons.translate),
                  title: Text(hi ? 'English' : 'हिन्दी'),
                  subtitle: !translated
                      ? const Text(
                          'Original question shown when translation is unavailable',
                        )
                      : null,
                  onTap: () {
                    Navigator.pop(ctx);
                    _change(() => _hindi = !hi);
                  },
                ),
                ListTile(
                  leading: const Icon(Icons.edit_outlined),
                  title: Text(hi ? 'रफ शीट' : 'Rough sheet'),
                  onTap: () {
                    Navigator.pop(ctx);
                    _rough();
                  },
                ),
                if (_practice)
                  ListTile(
                    leading: const Icon(Icons.logout),
                    title: Text(hi ? 'अभ्यास छोड़ें' : 'Exit practice'),
                    onTap: () {
                      Navigator.pop(ctx);
                      _confirmExit();
                    },
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _rough() {
    final strokes = _ink.putIfAbsent(_index, () => []);
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog.fullscreen(
        child: SafeArea(
          child: StatefulBuilder(
            builder: (_, refresh) => Column(
              children: [
                Row(
                  children: [
                    CloseButton(onPressed: () => Navigator.pop(ctx)),
                    Expanded(child: Text('Q${_index + 1} · Rough sheet')),
                    IconButton(
                      tooltip: 'Undo',
                      onPressed: strokes.isEmpty
                          ? null
                          : () => refresh(() {
                              strokes.removeLast();
                            }),
                      icon: const Icon(Icons.undo),
                    ),
                    TextButton(
                      onPressed: () => refresh(strokes.clear),
                      child: const Text('Clear'),
                    ),
                  ],
                ),
                Expanded(
                  child: ClipRect(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onPanStart: (d) =>
                          refresh(() => strokes.add([d.localPosition])),
                      onPanUpdate: (d) =>
                          refresh(() => strokes.last.add(d.localPosition)),
                      child: CustomPaint(
                        painter: _Notes(
                          strokes,
                          SoftPalette.of(ctx).textPrimary,
                        ),
                        child: const SizedBox.expand(),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _hint(Question q, bool hi) {
    final prompt = _prompt(q, hi);
    final hasMedia =
        q.imageBytes != null ||
        q.imageUrl?.isNotEmpty == true ||
        q.optionImages?.any((v) => v != null) == true ||
        q.optionImageUrls?.any((v) => v?.isNotEmpty == true) == true;
    final app = AppStateScope.of(context);
    String input = '';
    Future<String>? request;
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (_, refresh) => AlertDialog(
          title: Row(
            children: [
              const OneAiMark(size: 32),
              const SizedBox(width: 10),
              Expanded(child: Text(hi ? 'OneAI संकेत' : 'OneAI hint')),
            ],
          ),
          scrollable: true,
          content: request != null
              ? FutureBuilder<String>(
                  future: request,
                  builder: (_, snap) => Text(snap.data ?? 'Thinking…'),
                )
              : TextField(
                  onChanged: (v) => input = v,
                  maxLines: 3,
                  decoration: InputDecoration(
                    hintText: hi
                        ? 'कहाँ अटके हैं? (वैकल्पिक)'
                        : 'What are you stuck on? (optional)',
                    helperMaxLines: 4,
                    helperText: hasMedia
                        ? (hi
                              ? 'Get hint दबाने पर प्रश्न और विकल्पों के चित्र OneAI को भेजे जाएँगे।'
                              : 'Get hint sends the question and option images to OneAI.')
                        : null,
                  ),
                ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Close'),
            ),
            if (request == null)
              FilledButton(
                onPressed: () {
                  refresh(
                    () => request = app.studyHelp(
                      'Give one short hint in ${hi ? "Hindi" : "English"} without the answer. ${q.subject}: $prompt Options: ${q.options.join(' / ')}. $input',
                      imageQuestion: q,
                    ),
                  );
                },
                child: const Text('Get hint'),
              ),
          ],
        ),
      ),
    );
  }

  void _solution(Question q, bool hi) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      useSafeArea: true,
      builder: (ctx) => ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.all(18),
        children: [
          Text(
            '${hi ? "सही उत्तर" : "Answer"} · ${q.correctLabel}',
            style: Theme.of(ctx).textTheme.titleMedium,
          ),
          const SizedBox(height: 12),
          _picture(
            ctx,
            q.explanationImageBytes,
            q.explanationImageUrl,
            zoomable: true,
          ),
          Text(q.explanation),
        ],
      ),
    );
  }

  Widget _omrRow(int i, bool hi, {bool sheet = false}) {
    final p = SoftPalette.of(context);
    final q = widget.test.questions[i];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (!sheet)
          for (final j in q.options.asMap().keys)
            if (_optionText(q, j, hi) != String.fromCharCode(65 + j) ||
                q.optionImages != null ||
                q.optionImageUrls != null) ...[
              Text(
                '${_bubbleLabel(j)}. ${_optionText(q, j, hi)}',
                style: TextStyle(fontSize: _font),
              ),
              _optionPicture(context, q, j),
            ],
        Row(
          children: [
            SizedBox(
              width: 46,
              child: TextButton(
                onPressed: !sheet || _locked(i)
                    ? null
                    : () {
                        Navigator.pop(context);
                        _jump(i);
                      },
                child: Text('${i + 1}'),
              ),
            ),
            for (final j in q.options.asMap().keys)
              Expanded(
                child: Semantics(
                  selected: _answers[i] == j,
                  child: IconButton(
                    tooltip: 'Q${i + 1} · ${_bubbleLabel(j)}',
                    onPressed:
                        _locked(i) || (!_practice && _answers.containsKey(i))
                        ? null
                        : () {
                            _bubble(i, j, hi);
                          },
                    icon: Container(
                      alignment: Alignment.center,
                      width: 30,
                      height: 30,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: p.textPrimary),
                        color: _answers[i] == j ? p.accent : null,
                      ),
                      child: Text(
                        _bubbleLabel(j),
                        style: TextStyle(
                          color: _answers[i] == j ? p.onAccent : p.textPrimary,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ],
    );
  }

  void _omr(bool hi) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: FractionallySizedBox(
          heightFactor: .82,
          child: Column(
            children: [
              Text(
                'OMR · ${widget.test.title}',
                style: Theme.of(ctx).textTheme.titleMedium,
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  _practice
                      ? (hi
                            ? 'गोला हटाने के लिए फिर से दबाएँ।'
                            : 'Tap a filled bubble to clear it.')
                      : (hi
                            ? 'प्रश्न संख्या से प्रश्न खोलें। भरा हुआ गोला नहीं बदल सकते।'
                            : 'Tap a number to open the question. Confirmed bubbles are locked.'),
                ),
              ),
              Expanded(
                child: ListView.builder(
                  itemCount: widget.test.questions.length,
                  itemBuilder: (_, i) => ListenableBuilder(
                    listenable: _bubbleChanges,
                    builder: (_, _) => _omrRow(i, hi, sheet: true),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Notes extends CustomPainter {
  _Notes(this.lines, this.color);
  final List<List<Offset>> lines;
  final Color color;
  @override
  void paint(Canvas canvas, Size size) {
    final pen = Paint()
      ..color = color
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    for (final line in lines) {
      for (var i = 1; i < line.length; i++) {
        canvas.drawLine(line[i - 1], line[i], pen);
      }
    }
  }

  @override
  bool shouldRepaint(_Notes old) => true;
}

class _ZoomSurface extends StatefulWidget {
  const _ZoomSurface({required this.child});
  final Widget child;
  @override
  State<_ZoomSurface> createState() => _ZoomSurfaceState();
}

class _ZoomSurfaceState extends State<_ZoomSurface> {
  final controller = TransformationController();
  Offset focus = Offset.zero;
  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
    onDoubleTapDown: (d) => focus = d.localPosition,
    onDoubleTap: () {
      controller.value = controller.value.getMaxScaleOnAxis() > 1.01
          ? Matrix4.identity()
          : (Matrix4.identity()
              ..setEntry(0, 0, 2.5)
              ..setEntry(1, 1, 2.5)
              ..setEntry(0, 3, -1.5 * focus.dx)
              ..setEntry(1, 3, -1.5 * focus.dy));
    },
    child: InteractiveViewer(
      transformationController: controller,
      maxScale: 5,
      child: widget.child,
    ),
  );
}

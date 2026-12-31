import 'one_ai_mark.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../state/app_state.dart';
import '../theme/soft_theme.dart';
import 'neumorphic.dart';

/// Opens the same conversation from the dock, menu and practice screen.
void showAiTutorSheet(BuildContext context, {String? initialPrompt}) {
  final app = AppStateScope.of(context);
  app.triggerHaptic('select');
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    constraints: const BoxConstraints(maxWidth: 650),
    backgroundColor: Colors.transparent,
    builder: (_) => _AiTutorSheet(app: app, initialPrompt: initialPrompt),
  );
}

class OneAiShortcut extends StatelessWidget {
  const OneAiShortcut({super.key});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'OneAI',
      child: SoftTap(
        key: const ValueKey('oneai-shortcut'),
        width: 58,
        height: 58,
        isCircle: true,
        elevation: .84,
        padding: const EdgeInsets.all(4),
        onTap: () => showAiTutorSheet(context),
        child: const OneAiMark(size: 50),
      ),
    );
  }
}

class _AiTutorSheet extends StatefulWidget {
  const _AiTutorSheet({required this.app, this.initialPrompt});

  final AppState app;
  final String? initialPrompt;

  @override
  State<_AiTutorSheet> createState() => _AiTutorSheetState();
}

class _AiTutorSheetState extends State<_AiTutorSheet> {
  final _inputCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  bool get _sending => widget.app.oneAiBusy;
  bool get hi => widget.app.isHindi;
  final _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    if (widget.initialPrompt != null &&
        widget.initialPrompt!.trim().isNotEmpty) {
      _inputCtrl.text = widget.initialPrompt!.trim();
    }
  }

  @override
  void dispose() {
    _focus.dispose();
    _inputCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  int _lastMsgCount = 0;
  int _lastMsgLen = 0;

  void _scrollToBottom({bool instant = false}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _scrollCtrl.hasClients) {
        final target = _scrollCtrl.position.maxScrollExtent;
        if (instant) {
          _scrollCtrl.jumpTo(target);
        } else {
          _scrollCtrl.animateTo(
            target,
            duration: const Duration(milliseconds: 180),
            curve: Curves.easeOutCubic,
          );
        }
      }
    });
  }

  Future<void> _pasteIntoInput() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    final text = data?.text?.trim();
    if (text == null || text.isEmpty || !mounted) return;
    widget.app.triggerHaptic('light');
    setState(() {
      _inputCtrl.text = _inputCtrl.text.isEmpty
          ? text
          : '${_inputCtrl.text} $text';
      _inputCtrl.selection = TextSelection.collapsed(
        offset: _inputCtrl.text.length,
      );
    });
  }

  Future<void> _copyText(String text) async {
    await Clipboard.setData(ClipboardData(text: text));
    widget.app.triggerHaptic('light');
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(hi ? 'कॉपी किया' : 'Copied to clipboard'),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  void _send({String? retry}) {
    final text = (retry ?? _inputCtrl.text).trim();
    if (text.isEmpty || _sending) return;
    _focus.unfocus();
    if (retry == null) _inputCtrl.clear();
    widget.app.triggerHaptic('light');
    widget.app.sendAiMessage(text, retryExisting: retry != null);
    _scrollToBottom();
  }

  String _formatAiMath(String raw) {
    return raw
        .replaceAll(r'\[', '')
        .replaceAll(r'\]', '')
        .replaceAll(r'\(', '')
        .replaceAll(r'\)', '')
        .replaceAll(r'\epsilon_0', 'ε₀')
        .replaceAll(r'\varepsilon_0', 'ε₀')
        .replaceAll(r'\pi', 'π')
        .replaceAll(r'\theta', 'θ')
        .replaceAll(r'\alpha', 'α')
        .replaceAll(r'\beta', 'β')
        .replaceAll(r'\Delta', 'Δ')
        .replaceAll(r'\sigma', 'σ')
        .replaceAll(r'\omega', 'ω')
        .replaceAll(r'\lambda', 'λ')
        .replaceAll(r'\mu', 'μ')
        .replaceAll(r'\infty', '∞')
        .replaceAll(r'\int', '∫')
        .replaceAll(r'\oint', '∮')
        .replaceAll(r'\sum', '∑')
        .replaceAll(r'\sqrt', '√')
        .replaceAll(r'\cdot', '·')
        .replaceAll(r'\times', '×')
        .replaceAll(r'\pm', '±')
        .replaceAll(r'\leq', '≤')
        .replaceAll(r'\geq', '≥')
        .replaceAll(r'\neq', '≠')
        .replaceAll(r'\approx', '≈')
        .replaceAll(r'\rightarrow', '→')
        .replaceAll(r'\Rightarrow', '⇒')
        .replaceAll(r'\vec', '')
        .replaceAllMapped(
          RegExp(r'\\frac\{([^}]+)\}\{([^}]+)\}'),
          (m) => '(${m[1]}) / (${m[2]})',
        )
        .replaceAll('^2', '²')
        .replaceAll('^3', '³')
        .replaceAll('^n', 'ⁿ')
        .replaceAll(r'$', '');
  }

  TextSpan _buildFormattedSpan(String raw, SoftPalette p) {
    final clean = _formatAiMath(raw);
    final spans = <InlineSpan>[];
    final pattern = RegExp(r'\*\*(.+?)\*\*|`([^`]+)`');
    var idx = 0;
    for (final match in pattern.allMatches(clean)) {
      if (match.start > idx) {
        spans.add(TextSpan(text: clean.substring(idx, match.start)));
      }
      final bold = match.group(1);
      final code = match.group(2);
      if (bold != null) {
        spans.add(
          TextSpan(
            text: bold,
            style: TextStyle(fontWeight: FontWeight.w800, color: p.textPrimary),
          ),
        );
      } else if (code != null) {
        spans.add(
          TextSpan(
            text: ' $code ',
            style: TextStyle(
              fontWeight: FontWeight.w700,
              color: p.accent,
              backgroundColor: p.accentSoft,
            ),
          ),
        );
      }
      idx = match.end;
    }
    if (idx < clean.length) {
      spans.add(TextSpan(text: clean.substring(idx)));
    }
    return TextSpan(
      style: TextStyle(fontSize: 15, height: 1.55, color: p.textPrimary),
      children: spans,
    );
  }

  Future<void> _confirmClear() async {
    final clear = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(hi ? 'चैट हटाएँ?' : 'Clear this chat?'),
        content: Text(
          hi
              ? 'सभी संदेश इस डिवाइस से हट जाएँगे।'
              : 'This removes all OneAI messages on this device.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(hi ? 'रद्द करें' : 'Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(hi ? 'हटाएँ' : 'Clear chat'),
          ),
        ],
      ),
    );
    if (mounted && clear == true) widget.app.clearAiChat();
  }

  Widget _header(SoftPalette p, bool hasChat) {
    return SizedBox(
      height: 58,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 12, 8),
        child: Row(
          children: [
            const OneAiMark(size: 34),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'OneAI',
                    style: TextStyle(
                      color: p.textPrimary,
                      fontSize: 20,
                      letterSpacing: -.7,
                      fontWeight: FontWeight.w800,
                      height: 1.1,
                    ),
                  ),
                  Text(
                    '${widget.app.selectedExam.shortName} ${hi ? "· अध्ययन सहायक" : "· Study assistant"}',
                    overflow: TextOverflow.ellipsis,
                    maxLines: 1,
                    style: TextStyle(
                      color: p.textSecondary,
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
            if (hasChat)
              IconButton(
                tooltip: hi ? 'चैट हटाएँ' : 'Clear chat',
                onPressed: _sending ? null : _confirmClear,
                icon: const Icon(Icons.delete_outline_rounded, size: 21),
              ),
            IconButton(
              tooltip: hi ? 'बंद करें' : 'Close OneAI',
              onPressed: () => Navigator.pop(context),
              icon: SoftSurface(
                isCircle: true,
                width: 36,
                height: 36,
                elevation: .5,
                child: Icon(Icons.close_rounded, size: 19, color: p.textPrimary),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _welcome(SoftPalette p) {
    final exam = widget.app.selectedExam.shortName;
    final suggestions = <(IconData, String, String)>[
      (
        Icons.lightbulb_outline_rounded,
        hi ? 'कॉन्सेप्ट समझें' : 'Explain a concept',
        hi
            ? 'एक आसान उदाहरण से समझाएँ कि '
            : 'Explain with a simple example how ',
      ),
      (
        Icons.edit_note_rounded,
        hi ? 'सवाल हल करें' : 'Solve a question',
        hi
            ? 'इस प्रश्न को चरणों में हल करें और हर चरण का कारण बताएँ।\n'
            : 'Solve this question step by step and explain each step.\n',
      ),
      (
        Icons.calendar_today_outlined,
        hi ? 'रिविज़न प्लान बनाएँ' : 'Plan my revision',
        hi
            ? '$exam के लिए 7 दिन का रिविज़न प्लान बनाएँ।'
            : 'Create a 7-day revision plan for $exam with practice questions and time for review.',
      ),
      (
        Icons.workspace_premium_outlined,
        hi ? 'सही बैच और पास चुनें' : 'Pick a batch & Pass plan',
        hi
            ? '$exam की तैयारी के लिए मेरे लिए सही बैच और PaperOne Pass (Free / Pass Pro / Pro Max) की तुलना करें।'
            : 'Compare PaperOne Free, Pass Pro, and Pro Max and recommend the best batch for my $exam prep.',
      ),
    ];
    return LayoutBuilder(
      builder: (_, box) => SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: box.maxHeight),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 16, 22, 24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                OneAiMark(size: box.maxHeight < 420 ? 68 : 88, raised: true),
                const SizedBox(height: 20),
                Text(
                  hi ? 'आज क्या पढ़ें?' : 'What are we studying?',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 24,
                    height: 1.18,
                    letterSpacing: -.8,
                    fontWeight: FontWeight.w800,
                    color: p.textPrimary,
                  ),
                ),
                const SizedBox(height: 9),
                Text(
                  hi
                      ? 'अपना सवाल लिखें या नीचे से चुनें।'
                      : 'Ask a question or choose a starting point.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: p.textSecondary,
                    fontSize: 14,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 25),
                for (final (icon, title, prompt) in suggestions)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: SoftTap(
                      borderRadius: 18,
                      elevation: .48,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 16,
                      ),
                      onTap: () {
                        if (_inputCtrl.text.trim().isEmpty ||
                            _inputCtrl.text == _template) {
                          _template = prompt;
                          _inputCtrl.value = TextEditingValue(
                            text: prompt,
                            selection: TextSelection.collapsed(
                              offset: prompt.length,
                            ),
                          );
                        } else {
                          final draft =
                              '${prompt.trimRight()}\n${_inputCtrl.text}';
                          _inputCtrl.value = TextEditingValue(
                            text: draft,
                            selection: TextSelection.collapsed(
                              offset: draft.length,
                            ),
                          );
                        }
                        _focus.requestFocus();
                      },
                      child: Row(
                        children: [
                          Icon(icon, size: 22, color: p.textPrimary),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Text(
                              title,
                              style: TextStyle(
                                color: p.textPrimary,
                                fontWeight: FontWeight.w600,
                                fontSize: 15,
                              ),
                            ),
                          ),
                          Icon(
                            Icons.north_east_rounded,
                            size: 17,
                            color: p.textSecondary,
                          ),
                        ],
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

  String? _template;

  Widget _thread(
    SoftPalette p,
    List<({String role, String content})> messages,
  ) {
    final thinking = _sending && messages.last.role == 'user';
    return ListView.builder(
      controller: _scrollCtrl,
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 22),
      itemCount: messages.length + (thinking ? 1 : 0),
      itemBuilder: (context, i) {
        final isLast = i == messages.length - 1;
        final message = i < messages.length ? messages[i] : null;
        if (message == null || message.content.trim().isEmpty) {
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Row(
              children: [
                const OneAiMark(size: 26),
                const SizedBox(width: 12),
                Text(
                  hi ? 'सोच रहा हूँ…' : 'Thinking…',
                  style: TextStyle(color: p.textSecondary),
                ),
              ],
            ),
          );
        }
        if (message.role == 'user') {
          return Align(
            alignment: Alignment.centerRight,
            child: FractionallySizedBox(
              widthFactor: .89,
              child: Align(
                alignment: Alignment.centerRight,
                child: Container(
                  margin: const EdgeInsets.only(bottom: 22),
                  decoration: BoxDecoration(
                    color: p.accent,
                    borderRadius: const BorderRadius.only(
                      topLeft: Radius.circular(22),
                      topRight: Radius.circular(22),
                      bottomLeft: Radius.circular(22),
                      bottomRight: Radius.circular(6),
                    ),
                  ),
                  padding: const EdgeInsets.symmetric(
                    vertical: 13,
                    horizontal: 17,
                  ),
                  child: GestureDetector(
                    onLongPress: () => _copyText(message.content),
                    child: Text(
                      message.content,
                      style: TextStyle(
                        color: p.onAccent,
                        fontSize: 15,
                        height: 1.45,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        }
        return Padding(
          padding: const EdgeInsets.only(bottom: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const OneAiMark(size: 26),
                  const SizedBox(width: 9),
                  Text(
                    'OneAI',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: p.textPrimary,
                    ),
                  ),
                  const Spacer(),
                  if (!isLast || !_sending)
                    IconButton(
                      tooltip: hi ? 'उत्तर कॉपी करें' : 'Copy answer',
                      icon: Icon(
                        Icons.copy_rounded,
                        size: 18,
                        color: p.textSecondary,
                      ),
                      onPressed: () => _copyText(message.content),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              GestureDetector(
                onLongPress: () => _copyText(message.content),
                child: Text.rich(_buildFormattedSpan(message.content, p)),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _composer(SoftPalette p, bool compact, bool keyboardOpen) {
    return Padding(
      padding: EdgeInsets.fromLTRB(14, 8, 14, keyboardOpen ? 8 : (compact ? 6 : 12)),
      child: SoftRecessed(
        depth: .65,
        borderRadius: 28,
        padding: const EdgeInsets.all(6),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            IconButton(
              tooltip: hi ? 'पेस्ट करें' : 'Paste',
              onPressed: _pasteIntoInput,
              icon: Icon(
                Icons.content_paste_rounded,
                size: 20,
                color: p.textSecondary,
              ),
            ),
            Expanded(
              child: TextField(
                controller: _inputCtrl,
                focusNode: _focus,
                minLines: 1,
                maxLines: compact ? 1 : 4,
                keyboardType: TextInputType.multiline,
                textInputAction: TextInputAction.newline,
                style: TextStyle(
                  fontSize: 15,
                  height: 1.4,
                  color: p.textPrimary,
                ),
                decoration: InputDecoration(
                  hintText: hi ? 'OneAI से पूछें…' : 'Ask OneAI…',
                  hintStyle: TextStyle(color: p.textSecondary),
                  isDense: true,
                  filled: false,
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(
                    vertical: 14,
                    horizontal: 3,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            ValueListenableBuilder<TextEditingValue>(
              valueListenable: _inputCtrl,
              builder: (_, value, _) {
                final ready = !_sending && value.text.trim().isNotEmpty;
                return IconButton(
                  tooltip: hi ? 'भेजें' : 'Send message',
                  onPressed: ready ? () => _send() : null,
                  style: IconButton.styleFrom(
                    backgroundColor: p.accent,
                    foregroundColor: p.onAccent,
                    disabledBackgroundColor: p.accent.withValues(alpha: .12),
                    disabledForegroundColor: p.textSecondary,
                    minimumSize: const Size.square(46),
                  ),
                  icon: _sending
                      ? SizedBox.square(
                          dimension: 18,
                          child: CircularProgressIndicator(
                            color: p.textPrimary,
                            strokeWidth: 2,
                          ),
                        )
                      : const Icon(Icons.arrow_upward_rounded, size: 23),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = SoftPalette.of(context);
    final keyboard = MediaQuery.viewInsetsOf(context).bottom;
    final keyboardOpen = keyboard > 0;
    return LayoutBuilder(
      builder: (_, box) {
        // Keep the outer sheet height & top edge completely locked whether the
        // keyboard is open, closed, or streaming — prevents jumping while typing.
        final sheetHeight = box.maxHeight * .94;
        final visibleHeight = (sheetHeight - keyboard).clamp(0.0, sheetHeight);
        final compact = visibleHeight < 370;
        return SizedBox(
          height: sheetHeight,
          child: Material(
            color: p.background,
            clipBehavior: Clip.antiAlias,
            borderRadius: const BorderRadius.vertical(
              top: Radius.circular(30),
            ),
            child: Padding(
              padding: EdgeInsets.only(bottom: keyboard),
              child: SafeArea(
                top: false,
                bottom: !keyboardOpen,
                child: ListenableBuilder(
                  listenable: widget.app.oneAiRevision,
                  builder: (context, _) {
                    final messages = widget.app.aiMessages;
                    final length = messages.isEmpty
                        ? 0
                        : messages.last.content.length;
                    if (messages.length != _lastMsgCount ||
                        length != _lastMsgLen) {
                      if (!_scrollCtrl.hasClients ||
                          _scrollCtrl.position.extentAfter < 110) {
                        _scrollToBottom(instant: true);
                      }
                      _lastMsgCount = messages.length;
                      _lastMsgLen = length;
                    }
                    return Column(
                      children: [
                        if (!compact)
                          Container(
                            width: 38,
                            height: 4,
                            margin: const EdgeInsets.only(top: 10, bottom: 5),
                            decoration: BoxDecoration(
                              color: p.textMuted.withValues(alpha: .5),
                              borderRadius: BorderRadius.circular(3),
                            ),
                          ),
                        if (!compact)
                          _header(p, messages.isNotEmpty)
                        else
                          SizedBox(
                            height: 42,
                            child: Row(
                              children: [
                                const SizedBox(width: 16),
                                const OneAiMark(size: 25),
                                const SizedBox(width: 8),
                                const Text('OneAI'),
                                const Spacer(),
                                IconButton(
                                  tooltip: 'Close OneAI',
                                  onPressed: () => Navigator.pop(context),
                                  icon: const Icon(
                                    Icons.close_rounded,
                                    size: 19,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        Divider(height: 1, color: p.divider),
                        Expanded(
                          child: messages.isEmpty
                              ? _welcome(p)
                              : _thread(p, messages),
                        ),
                        if (widget.app.oneAiError != null &&
                            messages.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 18),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    widget.app.oneAiError!,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      color: p.textSecondary,
                                      fontSize: 12,
                                    ),
                                  ),
                                ),
                                TextButton(
                                  onPressed: () =>
                                      _send(retry: messages.last.content),
                                  child: Text(hi ? 'फिर कोशिश करें' : 'Retry'),
                                ),
                              ],
                            ),
                          ),
                        _composer(p, compact, keyboardOpen),
                      ],
                    );
                  },
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

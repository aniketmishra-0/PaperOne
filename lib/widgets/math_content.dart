import 'package:flutter/material.dart';
import 'package:flutter_math_fork/flutter_math.dart';

/// Renders plain text mixed with inline `$...$` / `\(...\)` or display `$$...$$` / `\[...\]`
/// LaTeX expressions using [flutter_math_fork], with graceful fallback on parse errors,
/// responsive horizontal scrolling for wide equations, and light/dark theme support.
class MathText extends StatelessWidget {
  const MathText(
    this.text, {
    super.key,
    this.style,
    this.textAlign = TextAlign.start,
  });

  final String text;
  final TextStyle? style;
  final TextAlign textAlign;

  static final RegExp _mathPattern = RegExp(
    r'(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)',
  );

  static final RegExp _unicodeMathChars = RegExp(r'[√∠△≅∼≠≤≥≈∴∵⇒↔²³°]');
  static final RegExp _unicodeTokenPattern = RegExp(
    r'(\d*\s*√\[[^\]]+\]|\d*\s*√\([^()]+\)|\d*\s*√\d+(?:\.\d+)?|[△Δ]\s*[A-Z]{2,4}\s*≅\s*[△Δ]\s*[A-Z]{2,4}|∠\s*[A-Za-z0-9]+(?:\s*=\s*∠\s*[A-Za-z0-9]+)?|[△Δ]\s*[A-Z]{2,4}|[0-9.]+\s*°|\b(?:cm|mm|m|km)[²³]|[≅≠≤≥≈∴∵⇒↔])',
  );

  static bool containsMath(String s) =>
      s.contains(r'$') ||
      s.contains(r'\(') ||
      s.contains(r'\[') ||
      _unicodeMathChars.hasMatch(s);

  static String _unicodePieceToLatex(String tok) {
    return tok
        .replaceAllMapped(
          RegExp(r'∠\s*([A-Za-z0-9]+)'),
          (m) => '\\angle\\mathrm{${m[1]}}',
        )
        .replaceAll('∠', r'\angle ')
        .replaceAllMapped(
          RegExp(r'[△Δ]\s*([A-Z]{2,4})'),
          (m) => '\\triangle\\mathrm{${m[1]}}',
        )
        .replaceAll('△', r'\triangle ')
        .replaceAll('≅', r'\cong ')
        .replaceAll('∼', r'\sim ')
        .replaceAll('≠', r'\neq ')
        .replaceAll('≤', r'\leq ')
        .replaceAll('≥', r'\geq ')
        .replaceAll('≈', r'\approx ')
        .replaceAll('∴', r'\therefore ')
        .replaceAll('∵', r'\because ')
        .replaceAll('⇒', r'\Rightarrow ')
        .replaceAll('↔', r'\leftrightarrow ')
        .replaceAll('×', r'\times ')
        .replaceAll('÷', r'\div ')
        .replaceAll('±', r'\pm ')
        .replaceAll('−', '-')
        .replaceAll('°', r'^{\circ}')
        .replaceAllMapped(
          RegExp(r'\b(cm|mm|m|km)([²³])'),
          (m) => '\\mathrm{${m[1]}}^{${m[2] == '²' ? '2' : '3'}}',
        )
        .replaceAll('²', '2')
        .replaceAll('³', '3');
  }

  static List<_Segment> _parsePlainUnicode(String plain) {
    if (!_unicodeMathChars.hasMatch(plain)) {
      return [_Segment.text(plain)];
    }
    final out = <_Segment>[];
    var last = 0;
    for (final match in _unicodeTokenPattern.allMatches(plain)) {
      if (match.start > last) {
        out.add(_Segment.text(plain.substring(last, match.start)));
      }
      final tok = match.group(0)!;
      String latex;
      final sqrtBracket = RegExp(r'^(\d*)\s*√\[([^\]]+)\]$').firstMatch(tok);
      final sqrtParen = RegExp(r'^(\d*)\s*√\(([^()]+)\)$').firstMatch(tok);
      final sqrtNum = RegExp(r'^(\d*)\s*√(\d+(?:\.\d+)?)$').firstMatch(tok);
      final degMatch = RegExp(r'^([0-9.]+)\s*°$').firstMatch(tok);
      final unitPow = RegExp(r'^(cm|mm|m|km)([²³])$').firstMatch(tok);
      if (sqrtBracket != null) {
        latex =
            '${sqrtBracket[1] ?? ''}\\sqrt{${_unicodePieceToLatex(sqrtBracket[2]!)}}';
      } else if (sqrtParen != null) {
        final inner = sqrtParen[2]!.trim();
        final frac = RegExp(r'^(\d+)\s*/\s*(\d+)$').firstMatch(inner);
        latex =
            '${sqrtParen[1] ?? ''}\\sqrt{${frac != null ? '\\frac{${frac[1]}}{${frac[2]}}' : _unicodePieceToLatex(inner)}}';
      } else if (sqrtNum != null) {
        latex = '${sqrtNum[1] ?? ''}\\sqrt{${sqrtNum[2]}}';
      } else if (degMatch != null) {
        latex = '${degMatch[1]}^{\\circ}';
      } else if (unitPow != null) {
        latex =
            '\\mathrm{${unitPow[1]}}^{${unitPow[2] == '²' ? '2' : '3'}}';
      } else {
        latex = _unicodePieceToLatex(tok);
      }
      out.add(_Segment.math(latex, display: false, fallback: tok));
      last = match.end;
    }
    if (last < plain.length) {
      out.add(_Segment.text(plain.substring(last)));
    }
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final effectiveStyle = DefaultTextStyle.of(context).style.merge(style);
    if (!containsMath(text)) {
      return Text(text, style: effectiveStyle, textAlign: textAlign);
    }

    final segments = <_Segment>[];
    var last = 0;
    for (final match in _mathPattern.allMatches(text)) {
      if (match.start > last) {
        segments.addAll(_parsePlainUnicode(text.substring(last, match.start)));
      }
      final raw = match.group(0)!;
      var display = false;
      var inner = raw;
      if (raw.startsWith(r'$$') && raw.endsWith(r'$$')) {
        display = true;
        inner = raw.substring(2, raw.length - 2);
      } else if (raw.startsWith(r'\[') && raw.endsWith(r'\]')) {
        display = true;
        inner = raw.substring(2, raw.length - 2);
      } else if (raw.startsWith(r'\(') && raw.endsWith(r'\)')) {
        inner = raw.substring(2, raw.length - 2);
      } else if (raw.startsWith(r'$') && raw.endsWith(r'$')) {
        inner = raw.substring(1, raw.length - 1);
      }
      segments.add(_Segment.math(inner.trim(), display: display));
      last = match.end;
    }
    if (last < text.length) {
      segments.addAll(_parsePlainUnicode(text.substring(last)));
    }

    final hasDisplay = segments.any((s) => s.isMath && s.display);
    if (!hasDisplay) {
      return Text.rich(
        TextSpan(
          style: effectiveStyle,
          children: [
            for (final seg in segments)
              if (!seg.isMath)
                TextSpan(text: seg.value)
              else
                WidgetSpan(
                  alignment: PlaceholderAlignment.middle,
                  child: _SafeMath(
                    latex: seg.value,
                    fallback: seg.fallback,
                    style: effectiveStyle,
                    display: false,
                  ),
                ),
          ],
        ),
        textAlign: textAlign,
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final seg in segments)
          if (seg.isMath && seg.display)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: _SafeMath(
                  latex: seg.value,
                  style: effectiveStyle,
                  display: true,
                ),
              ),
            )
          else if (seg.value.trim().isNotEmpty)
            MathText(
              seg.isMath ? r'$' + seg.value + r'$' : seg.value.trim(),
              style: effectiveStyle,
              textAlign: textAlign,
            ),
      ],
    );
  }
}

/// Renders structured OneAI content blocks (`text`, `math`, `diagram`, `table`)
/// with responsive scrolling, theme matching, and optional diagram builder.
class MathContentBlocks extends StatelessWidget {
  const MathContentBlocks({
    super.key,
    required this.blocks,
    this.style,
    this.imageBuilder,
  });

  final List<Map<String, dynamic>> blocks;
  final TextStyle? style;
  final Widget Function(BuildContext context, String url, String alt)?
      imageBuilder;

  @override
  Widget build(BuildContext context) {
    final effectiveStyle = DefaultTextStyle.of(context).style.merge(style);
    final hasBlockElement = blocks.any((b) {
      final t = b['type'];
      return t == 'diagram' ||
          t == 'table' ||
          (t == 'math' && b['display'] == true);
    });

    if (!hasBlockElement) {
      return Text.rich(
        TextSpan(
          style: effectiveStyle,
          children: [
            for (var i = 0; i < blocks.length; i++) ...[
              if (i > 0) const TextSpan(text: ' '),
              if (blocks[i]['type'] == 'math')
                WidgetSpan(
                  alignment: PlaceholderAlignment.middle,
                  child: _SafeMath(
                    latex: (blocks[i]['latex'] ?? '').toString(),
                    fallback: blocks[i]['text']?.toString(),
                    style: effectiveStyle,
                    display: false,
                  ),
                )
              else
                TextSpan(text: (blocks[i]['value'] ?? '').toString()),
            ],
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final block in blocks) ...[
          if (block['type'] == 'text' &&
              (block['value']?.toString().trim().isNotEmpty ?? false))
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: MathText(
                block['value'].toString(),
                style: effectiveStyle,
              ),
            )
          else if (block['type'] == 'math')
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: _SafeMath(
                  latex: (block['latex'] ?? '').toString(),
                  fallback: block['text']?.toString(),
                  style: effectiveStyle,
                  display: block['display'] == true,
                ),
              ),
            )
          else if (block['type'] == 'diagram' &&
              (block['url']?.toString().isNotEmpty ?? false) &&
              imageBuilder != null)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: imageBuilder!(
                context,
                block['url'].toString(),
                (block['alt'] ?? 'Question diagram').toString(),
              ),
            )
          else if (block['type'] == 'table' &&
              block['rows'] is List)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: _TableBlock(
                  headers: block['headers'] is List
                      ? (block['headers'] as List)
                          .map((e) => e.toString())
                          .toList()
                      : null,
                  rows: (block['rows'] as List)
                      .whereType<List>()
                      .map((r) => r.map((c) => c.toString()).toList())
                      .toList(),
                  style: effectiveStyle,
                ),
              ),
            ),
        ],
      ],
    );
  }
}

class _SafeMath extends StatelessWidget {
  const _SafeMath({
    required this.latex,
    required this.style,
    required this.display,
    this.fallback,
  });

  final String latex;
  final String? fallback;
  final TextStyle style;
  final bool display;

  @override
  Widget build(BuildContext context) {
    if (latex.isEmpty) {
      return Text(fallback ?? '', style: style);
    }
    return Semantics(
      label: fallback?.isNotEmpty == true ? fallback : latex,
      child: Math.tex(
        latex,
        mathStyle: display ? MathStyle.display : MathStyle.text,
        textStyle: style.copyWith(fontSize: (style.fontSize ?? 15) * 1.04),
        onErrorFallback: (_) => Text(
          fallback?.isNotEmpty == true ? fallback! : latex,
          style: style,
        ),
      ),
    );
  }
}

class _TableBlock extends StatelessWidget {
  const _TableBlock({
    this.headers,
    required this.rows,
    required this.style,
  });

  final List<String>? headers;
  final List<List<String>> rows;
  final TextStyle style;

  @override
  Widget build(BuildContext context) {
    final borderColor = Theme.of(context).dividerColor;
    return Table(
      defaultColumnWidth: const IntrinsicColumnWidth(),
      border: TableBorder.all(color: borderColor),
      children: [
        if (headers != null && headers!.isNotEmpty)
          TableRow(
            children: [
              for (final h in headers!)
                Padding(
                  padding: const EdgeInsets.all(8),
                  child: MathText(
                    h,
                    style: style.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
            ],
          ),
        for (final r in rows)
          TableRow(
            children: [
              for (final c in r)
                Padding(
                  padding: const EdgeInsets.all(8),
                  child: MathText(c, style: style),
                ),
            ],
          ),
      ],
    );
  }
}

class _Segment {
  const _Segment.text(this.value)
      : isMath = false,
        display = false,
        fallback = null;
  const _Segment.math(this.value, {required this.display, this.fallback})
      : isMath = true;

  final String value;
  final bool isMath;
  final bool display;
  final String? fallback;
}

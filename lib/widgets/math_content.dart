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

  static final RegExp _unicodeMathChars = RegExp(
    r'[√∛∜∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]',
  );
  static final RegExp _unicodeTokenPattern = RegExp(
    r'(\d*\s*[√∛∜]\[[^\]]+\]|\d*\s*[√∛∜]\([^()]+\)|\d*\s*[√∛∜](?:[0-9]+(?:\.[0-9]+)?|[A-Za-z])(?![A-Za-z])|[△Δ]\s*[A-Z]{2,4}\s*≅\s*[△Δ]\s*[A-Z]{2,4}|∠\s*[A-Za-z0-9]+(?:\s*=\s*∠\s*[A-Za-z0-9]+)?|△\s*[A-Z]{2,4}|[0-9.]+\s*°\s*[CFK](?![A-Za-z])|[0-9.]+\s*°|\b(?:[A-Za-z]+\/)?(?:[A-Za-z0-9]+)(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*|[∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω])',
  );

  static const Map<String, String> _subMap = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
    'ₙ': 'n', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k', 'ₘ': 'm',
    'ₓ': 'x', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₜ': 't',
  };

  static const Map<String, String> _supMap = {
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
    '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁺': '+', '⁻': '-',
  };

  static const Map<String, String> _symbolMap = {
    '∠': r'\angle ', '△': r'\triangle ', '≅': r'\cong ', '∼': r'\sim ',
    '≠': r'\neq ', '≤': r'\leq ', '≥': r'\geq ', '≈': r'\approx ',
    '≡': r'\equiv ', '∝': r'\propto ',
    '⊥': r'\perp ', '∥': r'\parallel ', '∴': r'\therefore ', '∵': r'\because ',
    '∈': r'\in ', '∉': r'\notin ', '⊂': r'\subset ', '⊆': r'\subseteq ',
    '∪': r'\cup ', '∩': r'\cap ', '∅': r'\emptyset ', '∞': r'\infty ',
    '⇒': r'\Rightarrow ', '⇐': r'\Leftarrow ', '⇔': r'\Leftrightarrow ',
    '↔': r'\leftrightarrow ', '→': r'\rightarrow ', '←': r'\leftarrow ',
    '⇌': r'\rightleftharpoons ', '↑': r'\uparrow ', '↓': r'\downarrow ',
    '∫': r'\int ', '∬': r'\iint ', '∭': r'\iiint ', '∮': r'\oint ',
    '∑': r'\sum ', '∏': r'\prod ', '∂': r'\partial ', '∇': r'\nabla ',
    '×': r'\times ', '÷': r'\div ', '±': r'\pm ', '∓': r'\mp ',
    '−': '-', 'ℏ': r'\hbar ',
    'α': r'\alpha ', 'β': r'\beta ', 'γ': r'\gamma ', 'δ': r'\delta ',
    'ε': r'\varepsilon ', 'ζ': r'\zeta ', 'η': r'\eta ', 'θ': r'\theta ',
    'κ': r'\kappa ', 'λ': r'\lambda ', 'μ': r'\mu ', 'ν': r'\nu ',
    'ξ': r'\xi ', 'π': r'\pi ', 'ρ': r'\rho ', 'σ': r'\sigma ',
    'τ': r'\tau ', 'υ': r'\upsilon ', 'φ': r'\phi ', 'χ': r'\chi ',
    'ψ': r'\psi ', 'ω': r'\omega ',
    'Γ': r'\Gamma ', 'Δ': r'\Delta ', 'Θ': r'\Theta ', 'Λ': r'\Lambda ',
    'Ξ': r'\Xi ', 'Π': r'\Pi ', 'Σ': r'\Sigma ', 'Φ': r'\Phi ',
    'Ψ': r'\Psi ', 'Ω': r'\Omega ',
  };

  static final RegExp _unitSet =
      RegExp(r'^(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K)$');
  static final RegExp _scriptPartRe = RegExp(
    r'([A-Za-z0-9]+|[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)',
  );
  static final RegExp _scriptTokenRe = RegExp(
    r'(?:[A-Za-z]+\/)?[A-Za-z0-9]*(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*',
  );
  static final RegExp _chemFormulaRe = RegExp(
    r'^(?:[A-Z][a-z]?[₀-₉]*)*[A-Z][a-z]?[₀-₉]+[A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*$',
  );
  static final RegExp _digitsOnlyRe = RegExp(r'^\d+$');

  static bool containsMath(String s) =>
      s.contains(r'$') ||
      s.contains(r'\(') ||
      s.contains(r'\[') ||
      _unicodeMathChars.hasMatch(s);

  static String _mapChars(String s, Map<String, String> table) {
    final buf = StringBuffer();
    for (final rune in s.runes) {
      final ch = String.fromCharCode(rune);
      buf.write(table[ch] ?? ch);
    }
    return buf.toString();
  }

  static String _convertScriptToken(String tok) {
    final hasCharge = tok.contains('⁺') || tok.contains('⁻');
    if (RegExp(r'^log[₀-₉]+$').hasMatch(tok)) {
      return '\\log_{${_mapChars(tok.substring(3), _subMap)}}';
    }
    final unitM = RegExp(
      r'^((?:[a-zA-Z]+\/)?(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K))([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)$',
    ).firstMatch(tok);
    if (unitM != null && !hasCharge) {
      final uBase = unitM[1]!.split('/').last;
      if (_unitSet.hasMatch(uBase) &&
          (unitM[1]!.contains('/') ||
              uBase.length > 1 ||
              RegExp(r'[²³⁻]').hasMatch(unitM[2]!))) {
        return '\\mathrm{${unitM[1]}}^{${_mapChars(unitM[2]!, _supMap)}}';
      }
    }
    final core = tok.replaceFirst(RegExp(r'^\d+'), '');
    final isChem = (hasCharge && RegExp(r'^[A-Z]').hasMatch(core)) ||
        _chemFormulaRe.hasMatch(core);
    final buf = StringBuffer();
    for (final m in _scriptPartRe.allMatches(tok)) {
      final p = m.group(0)!;
      final first = p[0];
      if (_subMap.containsKey(first)) {
        buf.write('_{${_mapChars(p, _subMap)}}');
      } else if (_supMap.containsKey(first)) {
        buf.write('^{${_mapChars(p, _supMap)}}');
      } else {
        buf.write(isChem && !_digitsOnlyRe.hasMatch(p) ? '\\mathrm{$p}' : p);
      }
    }
    return buf.toString();
  }

  static String _rootPrefix(String sym) =>
      sym == '∛' ? r'\sqrt[3]' : sym == '∜' ? r'\sqrt[4]' : r'\sqrt';

  static String _unicodePieceToLatex(String tok) {
    var s = tok
        .replaceAllMapped(
          RegExp(r'∠\s*([A-Za-z0-9]+)'),
          (m) => '\\angle\\mathrm{${m[1]}}',
        )
        .replaceAllMapped(
          RegExp(r'△\s*([A-Z]{2,4})'),
          (m) => '\\triangle\\mathrm{${m[1]}}',
        )
        .replaceAllMapped(
          RegExp(r'([0-9.]+)\s*°\s*([CFK])(?![A-Za-z])'),
          (m) => '${m[1]}^{\\circ}\\mathrm{${m[2]}}',
        )
        .replaceAllMapped(
          RegExp(r'([0-9.]+)\s*°'),
          (m) => '${m[1]}^{\\circ}',
        )
        .replaceAll('°', r'^{\circ}')
        .replaceAllMapped(_scriptTokenRe, (m) => _convertScriptToken(m[0]!));
    final buf = StringBuffer();
    for (final rune in s.runes) {
      final ch = String.fromCharCode(rune);
      buf.write(_symbolMap[ch] ?? ch);
    }
    return buf.toString();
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
      final rootBracket =
          RegExp(r'^(\d*)\s*([√∛∜])\[([^\]]+)\]$').firstMatch(tok);
      final rootParen =
          RegExp(r'^(\d*)\s*([√∛∜])\(([^()]+)\)$').firstMatch(tok);
      final rootAtom =
          RegExp(r'^(\d*)\s*([√∛∜])([0-9]+(?:\.[0-9]+)?|[A-Za-z])$')
              .firstMatch(tok);
      final triCong =
          RegExp(r'^[△Δ]\s*([A-Z]{2,4})\s*≅\s*[△Δ]\s*([A-Z]{2,4})$')
              .firstMatch(tok);
      final degUnit =
          RegExp(r'^([0-9.]+)\s*°\s*([CFK])$').firstMatch(tok);
      final degMatch = RegExp(r'^([0-9.]+)\s*°$').firstMatch(tok);
      if (rootBracket != null) {
        latex =
            '${rootBracket[1] ?? ''}${_rootPrefix(rootBracket[2]!)}{${_unicodePieceToLatex(rootBracket[3]!)}}';
      } else if (rootParen != null) {
        final inner = rootParen[3]!.trim();
        final frac = RegExp(r'^(\d+)\s*\/\s*(\d+)$').firstMatch(inner);
        latex =
            '${rootParen[1] ?? ''}${_rootPrefix(rootParen[2]!)}{${frac != null ? '\\frac{${frac[1]}}{${frac[2]}}' : _unicodePieceToLatex(inner)}}';
      } else if (rootAtom != null) {
        latex =
            '${rootAtom[1] ?? ''}${_rootPrefix(rootAtom[2]!)}{${rootAtom[3]}}';
      } else if (triCong != null) {
        latex =
            '\\triangle\\mathrm{${triCong[1]}} \\cong \\triangle\\mathrm{${triCong[2]}}';
      } else if (degUnit != null) {
        latex = '${degUnit[1]}^{\\circ}\\mathrm{${degUnit[2]}}';
      } else if (degMatch != null) {
        latex = '${degMatch[1]}^{\\circ}';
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

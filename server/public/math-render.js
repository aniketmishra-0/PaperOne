/**
 * Shared safe KaTeX math renderer for PaperOne student website.
 * - Renders explicit $...$, $$...$$, \(...\), \[...\] via self-hosted KaTeX (trust:false).
 * - Also upgrades plain Unicode math glyphs (√[...], √(...), √15, ∠A, △ABC, ≅, cm², m², 40°)
 *   into crisp KaTeX so square-root vinculum bars and angle/triangle symbols never fall back to
 *   tiny crooked system glyphs or half-drawn roots.
 * - Blocks unsafe LaTeX macros and falls back cleanly to escaped text on any error.
 */
(function () {
  var DANGEROUS = /\\(?:input|include|openin|openout|read|write|closein|closeout|immediate|catcode|def|edef|gdef|xdef|let|newcommand|renewcommand|providecommand|href|url|hyperdef|htmlClass|htmlId|htmlStyle|htmlData|includegraphics|directlua|luaexec|csname|endcsname)\b/i;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeLatex(raw) {
    if (typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s || s.length > 2000 || DANGEROUS.test(s) || /javascript:|data:|vbscript:/i.test(s)) return '';
    return s;
  }

  function renderLatex(latex, display, fallbackText) {
    var safe = safeLatex(latex);
    if (!safe) return esc(fallbackText || latex || '');
    if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
      try {
        var html = window.katex.renderToString(safe, {
          displayMode: Boolean(display),
          throwOnError: false,
          strict: 'ignore',
          trust: false,
          output: 'htmlAndMathml',
        });
        return display
          ? '<div class="po-math-display" role="math" aria-label="' + esc(fallbackText || safe) + '">' + html + '</div>'
          : '<span class="po-math-inline">' + html + '</span>';
      } catch (e) {
        return '<span class="po-math-fallback">' + esc(fallbackText || safe) + '</span>';
      }
    }
    return '<span class="po-math-fallback">' + esc(fallbackText || safe) + '</span>';
  }

  function convertUnicodePieceToLatex(tok) {
    return tok
      .replace(/∠\s*([A-Za-z0-9]+)/g, '\\angle\\mathrm{$1}')
      .replace(/∠/g, '\\angle ')
      .replace(/[△Δ]\s*([A-Z]{2,4})/g, '\\triangle\\mathrm{$1}')
      .replace(/△/g, '\\triangle ')
      .replace(/≅/g, '\\cong ')
      .replace(/∼/g, '\\sim ')
      .replace(/≠/g, '\\neq ')
      .replace(/≤/g, '\\leq ')
      .replace(/≥/g, '\\geq ')
      .replace(/≈/g, '\\approx ')
      .replace(/∴/g, '\\therefore ')
      .replace(/∵/g, '\\because ')
      .replace(/⇒/g, '\\Rightarrow ')
      .replace(/↔/g, '\\leftrightarrow ')
      .replace(/×/g, '\\times ')
      .replace(/÷/g, '\\div ')
      .replace(/±/g, '\\pm ')
      .replace(/−/g, '-')
      .replace(/°/g, '^{\\circ}')
      .replace(/\b(cm|mm|m|km)([²³])/g, '\\mathrm{$1}^{$2}')
      .replace(/²/g, '2')
      .replace(/³/g, '3')
      .replace(/\^{2}/g, '^{2}')
      .replace(/\^{3}/g, '^{3}');
  }

  // Convert plain Unicode math fragments (without $...$) into crisp KaTeX spans:
  // full-bar √[...], √(...), √digits, ∠A = ∠D, △ABC ≅ △DEF, cm², m², 50°.
  function renderPlainWithUnicodeMath(plain) {
    if (!plain) return '';
    if (!/[√∠△≅∼≠≤≥≈∴∵⇒↔²³°]/.test(plain)) {
      return esc(plain);
    }
    var pattern = /(\d*\s*√\[[^\]]+\]|\d*\s*√\([^()]+\)|\d*\s*√\d+(?:\.\d+)?|[△Δ]\s*[A-Z]{2,4}\s*≅\s*[△Δ]\s*[A-Z]{2,4}|∠\s*[A-Za-z0-9]+(?:\s*=\s*∠\s*[A-Za-z0-9]+)?|[△Δ]\s*[A-Z]{2,4}|[0-9.]+\s*°|\b(?:cm|mm|m|km)[²³]|[≅≠≤≥≈∴∵⇒↔])/g;
    var out = '';
    var last = 0;
    var m;
    while ((m = pattern.exec(plain)) !== null) {
      if (m.index > last) out += esc(plain.slice(last, m.index));
      var tok = m[0];
      var latex = '';
      var sqrtBracket = tok.match(/^(\d*)\s*√\[([^\]]+)\]$/);
      var sqrtParen = tok.match(/^(\d*)\s*√\(([^()]+)\)$/);
      var sqrtNum = tok.match(/^(\d*)\s*√(\d+(?:\.\d+)?)$/);
      var degMatch = tok.match(/^([0-9.]+)\s*°$/);
      var unitPow = tok.match(/^(cm|mm|m|km)([²³])$/);
      if (sqrtBracket) {
        latex = (sqrtBracket[1] || '') + '\\sqrt{' + convertUnicodePieceToLatex(sqrtBracket[2]) + '}';
      } else if (sqrtParen) {
        var inner = sqrtParen[2].trim();
        var frac = inner.match(/^(\d+)\s*\/\s*(\d+)$/);
        latex = (sqrtParen[1] || '') + '\\sqrt{' + (frac ? '\\frac{' + frac[1] + '}{' + frac[2] + '}' : convertUnicodePieceToLatex(inner)) + '}';
      } else if (sqrtNum) {
        latex = (sqrtNum[1] || '') + '\\sqrt{' + sqrtNum[2] + '}';
      } else if (degMatch) {
        latex = degMatch[1] + '^{\\circ}';
      } else if (unitPow) {
        latex = '\\mathrm{' + unitPow[1] + '}^{' + (unitPow[2] === '²' ? '2' : '3') + '}';
      } else {
        latex = convertUnicodePieceToLatex(tok);
      }
      out += renderLatex(latex, false, tok);
      last = m.index + tok.length;
    }
    if (last < plain.length) out += esc(plain.slice(last));
    return out;
  }

  function renderInlineText(raw) {
    if (raw == null) return '';
    var text = String(raw);
    if (!text) return '';
    if (text.indexOf('$') === -1 && text.indexOf('\\(') === -1 && text.indexOf('\\[') === -1) {
      return renderPlainWithUnicodeMath(text);
    }
    var pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g;
    var out = '';
    var last = 0;
    var m;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) out += renderPlainWithUnicodeMath(text.slice(last, m.index));
      var tok = m[0];
      var display = false;
      var inner = tok;
      if (tok.slice(0, 2) === '$$' && tok.slice(-2) === '$$') {
        display = true;
        inner = tok.slice(2, -2);
      } else if (tok.slice(0, 2) === '\\[' && tok.slice(-2) === '\\]') {
        display = true;
        inner = tok.slice(2, -2);
      } else if (tok.slice(0, 2) === '\\(' && tok.slice(-2) === '\\)') {
        inner = tok.slice(2, -2);
      } else if (tok[0] === '$' && tok[tok.length - 1] === '$') {
        inner = tok.slice(1, -1);
      }
      out += renderLatex(inner, display, inner);
      last = m.index + tok.length;
    }
    if (last < text.length) out += renderPlainWithUnicodeMath(text.slice(last));
    return out;
  }

  function renderBlocks(blocks, scanRenderer) {
    if (!Array.isArray(blocks) || !blocks.length) return '';
    var parts = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b || typeof b !== 'object') continue;
      if (b.type === 'text') {
        parts.push('<span class="po-block-text">' + renderInlineText(b.value) + '</span>');
      } else if (b.type === 'math') {
        parts.push(renderLatex(b.latex, Boolean(b.display), b.text || b.latex));
      } else if (b.type === 'diagram' && b.url) {
        parts.push(
          typeof scanRenderer === 'function'
            ? scanRenderer(b.url, b.alt || 'Question diagram')
            : '<img class="po-diagram" src="' + esc(b.url) + '" alt="' + esc(b.alt || 'Question diagram') + '" />'
        );
      } else if (b.type === 'table') {
        if (b.url) {
          parts.push(
            typeof scanRenderer === 'function'
              ? scanRenderer(b.url, b.alt || 'Question table')
              : '<img class="po-diagram" src="' + esc(b.url) + '" alt="' + esc(b.alt || 'Question table') + '" />'
          );
        } else if (Array.isArray(b.rows)) {
          var head = Array.isArray(b.headers)
            ? '<thead><tr>' + b.headers.map(function (h) { return '<th>' + renderInlineText(h) + '</th>'; }).join('') + '</tr></thead>'
            : '';
          var body = '<tbody>' + b.rows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + renderInlineText(c) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody>';
          parts.push('<div class="po-table-wrap"><table class="po-content-table">' + head + body + '</table></div>');
        }
      }
    }
    return parts.join(blocks.some(function (b) { return b && b.display; }) ? '\n' : ' ');
  }

  window.PaperOneMath = {
    renderLatex: renderLatex,
    renderInlineText: renderInlineText,
    renderBlocks: renderBlocks,
    safeLatex: safeLatex,
  };
})();

/**
 * Shared safe KaTeX math renderer for PaperOne student website.
 * Never evaluates scripts, blocks unsafe macros, renders with trust:false,
 * and falls back gracefully to escaped plain text if KaTeX is unavailable or fails.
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

  function renderInlineText(raw) {
    if (raw == null) return '';
    var text = String(raw);
    if (!text) return '';
    // Fast path: no math delimiters present.
    if (text.indexOf('$') === -1 && text.indexOf('\\(') === -1 && text.indexOf('\\[') === -1) {
      return esc(text);
    }
    var pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g;
    var out = '';
    var last = 0;
    var m;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) out += esc(text.slice(last, m.index));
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
    if (last < text.length) out += esc(text.slice(last));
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

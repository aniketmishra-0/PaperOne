/**
 * Shared safe KaTeX math renderer for PaperOne student website.
 * - Renders explicit $...$, $$...$$, \(...\), \[...\] via self-hosted KaTeX (trust:false).
 * - Also upgrades unambiguous plain Unicode Maths/Physics/Chemistry symbols
 *   (√[...], ∛x, ∠A, △ABC, ΔV, ≅, π, θ, λ, μ, Ω, →, ⇌, ∫, ∑, ∞, ∝, H₂O, SO₄²⁻, 10⁻³, 25°C, cm²)
 *   into crisp KaTeX so symbols never fall back to tiny/crooked system glyphs or half-drawn roots.
 * - Never rewrites ambiguous ASCII letters, hyphens, or UI middle dots (·).
 * - Blocks unsafe LaTeX macros and falls back cleanly to escaped text on any error.
 */
(function () {
  var DANGEROUS = /\\(?:input|include|openin|openout|read|write|closein|closeout|immediate|catcode|def|edef|gdef|xdef|let|futurelet|newcommand|renewcommand|providecommand|DeclareMathOperator|href|url|hyperdef|htmlClass|htmlId|htmlStyle|htmlData|includegraphics|lstinputlisting|verbatiminput|pdftooltip|javascript|escapeinside|special|directlua|luaexec|csname|endcsname|expandafter|noexpand|loop|repeat|toks|everymath|everydisplay)(?![a-zA-Z])/i;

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

  var SUB_MAP = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
    'ₙ': 'n', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k', 'ₘ': 'm', 'ₓ': 'x', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₜ': 't',
  };
  var SUP_MAP = {
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁺': '+', '⁻': '-',
  };
  var SYMBOL_MAP = {
    '∠': '\\angle ', '△': '\\triangle ', '≅': '\\cong ', '∼': '\\sim ',
    '≠': '\\neq ', '≤': '\\leq ', '≥': '\\geq ', '≈': '\\approx ', '≡': '\\equiv ', '∝': '\\propto ',
    '⊥': '\\perp ', '∥': '\\parallel ', '∴': '\\therefore ', '∵': '\\because ',
    '∈': '\\in ', '∉': '\\notin ', '⊂': '\\subset ', '⊆': '\\subseteq ',
    '∪': '\\cup ', '∩': '\\cap ', '∅': '\\emptyset ', '∞': '\\infty ',
    '⇒': '\\Rightarrow ', '⇐': '\\Leftarrow ', '⇔': '\\Leftrightarrow ',
    '↔': '\\leftrightarrow ', '→': '\\rightarrow ', '←': '\\leftarrow ',
    '⇌': '\\rightleftharpoons ', '↑': '\\uparrow ', '↓': '\\downarrow ',
    '∫': '\\int ', '∬': '\\iint ', '∭': '\\iiint ', '∮': '\\oint ',
    '∑': '\\sum ', '∏': '\\prod ', '∂': '\\partial ', '∇': '\\nabla ',
    '×': '\\times ', '÷': '\\div ', '±': '\\pm ', '∓': '\\mp ', '−': '-', 'ℏ': '\\hbar ',
    'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'δ': '\\delta ', 'ε': '\\varepsilon ',
    'ζ': '\\zeta ', 'η': '\\eta ', 'θ': '\\theta ', 'κ': '\\kappa ', 'λ': '\\lambda ',
    'μ': '\\mu ', 'ν': '\\nu ', 'ξ': '\\xi ', 'π': '\\pi ', 'ρ': '\\rho ',
    'σ': '\\sigma ', 'τ': '\\tau ', 'υ': '\\upsilon ', 'φ': '\\phi ', 'χ': '\\chi ',
    'ψ': '\\psi ', 'ω': '\\omega ',
    'Γ': '\\Gamma ', 'Δ': '\\Delta ', 'Θ': '\\Theta ', 'Λ': '\\Lambda ',
    'Ξ': '\\Xi ', 'Π': '\\Pi ', 'Σ': '\\Sigma ', 'Φ': '\\Phi ', 'Ψ': '\\Psi ', 'Ω': '\\Omega ',
  };
  var UNIT_SET = /^(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K)$/;

  function mapChars(s, table) {
    var out = '';
    for (var i = 0; i < s.length; i++) out += table[s[i]] || s[i];
    return out;
  }

  function convertScriptToken(tok) {
    var hasCharge = /[⁺⁻]/.test(tok);
    var isLog = /^log[₀-₉]+$/.test(tok);
    if (isLog) {
      return '\\log_{' + mapChars(tok.slice(3), SUB_MAP) + '}';
    }
    var unitM = tok.match(/^((?:[a-zA-Z]+\/)?(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K))([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)$/);
    if (unitM && !hasCharge) {
      var uBase = unitM[1].split('/').pop();
      if (UNIT_SET.test(uBase) && (unitM[1].indexOf('/') !== -1 || uBase.length > 1 || /[²³⁻]/.test(unitM[2]))) {
        return '\\mathrm{' + unitM[1] + '}^{' + mapChars(unitM[2], SUP_MAP) + '}';
      }
    }
    var core = tok.replace(/^\d+/, '');
    var isChem =
      (hasCharge && /^[A-Z]/.test(core)) ||
      /^(?:[A-Z][a-z]?[₀-₉]*)*[A-Z][a-z]?[₀-₉]+[A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*$/.test(core);
    var parts = tok.match(/([A-Za-z0-9]+|[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g) || [tok];
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (SUB_MAP[p[0]]) out += '_{' + mapChars(p, SUB_MAP) + '}';
      else if (SUP_MAP[p[0]]) out += '^{' + mapChars(p, SUP_MAP) + '}';
      else out += (isChem && !/^\d+$/.test(p)) ? '\\mathrm{' + p + '}' : p;
    }
    return out;
  }

  function convertUnicodePieceToLatex(tok) {
    var s = tok
      .replace(/∠\s*([A-Za-z0-9]+)/g, '\\angle\\mathrm{$1}')
      .replace(/△\s*([A-Z]{2,4})/g, '\\triangle\\mathrm{$1}')
      .replace(/([0-9.]+)\s*°\s*([CFK])(?![A-Za-z])/g, '$1^{\\circ}\\mathrm{$2}')
      .replace(/([0-9.]+)\s*°/g, '$1^{\\circ}')
      .replace(/°/g, '^{\\circ}')
      .replace(/(?:[A-Za-z]+\/)?[A-Za-z0-9]*(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*/g, convertScriptToken);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      out += SYMBOL_MAP[ch] || ch;
    }
    return out;
  }

  var UNICODE_MATH_RE = /[√∛∜∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/;
  var UNICODE_TOKEN_RE = /(\d*\s*[√∛∜]\[[^\]]+\]|\d*\s*[√∛∜]\([^()]+\)|\d*\s*[√∛∜](?:[0-9]+(?:\.[0-9]+)?|[A-Za-z])(?![A-Za-z])|[△Δ]\s*[A-Z]{2,4}\s*≅\s*[△Δ]\s*[A-Z]{2,4}|∠\s*[A-Za-z0-9]+(?:\s*=\s*∠\s*[A-Za-z0-9]+)?|△\s*[A-Z]{2,4}|[0-9.]+\s*°\s*[CFK](?![A-Za-z])|[0-9.]+\s*°|\b(?:[A-Za-z]+\/)?(?:[A-Za-z0-9]+)(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*|[∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω])/g;

  // Convert unambiguous plain Unicode Maths/Physics/Chemistry fragments (without $...$)
  // into crisp KaTeX spans without rewriting ASCII prose, hyphens, or UI middle dots (·).
  function renderPlainWithUnicodeMath(plain) {
    if (!plain) return '';
    if (!UNICODE_MATH_RE.test(plain)) {
      return esc(plain);
    }
    UNICODE_TOKEN_RE.lastIndex = 0;
    var out = '';
    var last = 0;
    var m;
    while ((m = UNICODE_TOKEN_RE.exec(plain)) !== null) {
      if (m.index > last) out += esc(plain.slice(last, m.index));
      var tok = m[0];
      var latex = '';
      var rootBracket = tok.match(/^(\d*)\s*([√∛∜])\[([^\]]+)\]$/);
      var rootParen = tok.match(/^(\d*)\s*([√∛∜])\(([^()]+)\)$/);
      var rootAtom = tok.match(/^(\d*)\s*([√∛∜])([0-9]+(?:\.[0-9]+)?|[A-Za-z])$/);
      var triCong = tok.match(/^[△Δ]\s*([A-Z]{2,4})\s*≅\s*[△Δ]\s*([A-Z]{2,4})$/);
      var degUnit = tok.match(/^([0-9.]+)\s*°\s*([CFK])$/);
      var degMatch = tok.match(/^([0-9.]+)\s*°$/);
      var rootPrefix = function (sym) {
        return sym === '∛' ? '\\sqrt[3]' : sym === '∜' ? '\\sqrt[4]' : '\\sqrt';
      };
      if (rootBracket) {
        latex = (rootBracket[1] || '') + rootPrefix(rootBracket[2]) + '{' + convertUnicodePieceToLatex(rootBracket[3]) + '}';
      } else if (rootParen) {
        var inner = rootParen[3].trim();
        var frac = inner.match(/^(\d+)\s*\/\s*(\d+)$/);
        latex = (rootParen[1] || '') + rootPrefix(rootParen[2]) + '{' + (frac ? '\\frac{' + frac[1] + '}{' + frac[2] + '}' : convertUnicodePieceToLatex(inner)) + '}';
      } else if (rootAtom) {
        latex = (rootAtom[1] || '') + rootPrefix(rootAtom[2]) + '{' + rootAtom[3] + '}';
      } else if (triCong) {
        latex = '\\triangle\\mathrm{' + triCong[1] + '} \\cong \\triangle\\mathrm{' + triCong[2] + '}';
      } else if (degUnit) {
        latex = degUnit[1] + '^{\\circ}\\mathrm{' + degUnit[2] + '}';
      } else if (degMatch) {
        latex = degMatch[1] + '^{\\circ}';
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

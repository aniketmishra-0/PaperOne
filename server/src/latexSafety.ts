/**
 * Shared LaTeX validation, safety sanitization, and OCR confusion analysis.
 * Never silently rewrites mathematical meaning; blocks unsafe macros only.
 */

const DANGEROUS_LATEX =
  /\\(?:input|include|openin|openout|read|write|closein|closeout|immediate|catcode|def|edef|gdef|xdef|let|futurelet|newcommand|renewcommand|providecommand|DeclareMathOperator|href|url|hyperdef|htmlClass|htmlId|htmlStyle|htmlData|includegraphics|lstinputlisting|verbatiminput|pdftooltip|javascript|escapeinside|special|directlua|luaexec|csname|endcsname|expandafter|noexpand|loop|repeat|toks|everymath|everydisplay)(?![a-zA-Z])/i

const MAX_LATEX_LENGTH = 2000
const MAX_BRACE_DEPTH = 24

export function isSafeLatex(raw: string): { safe: boolean; reason?: string } {
  if (typeof raw !== 'string') return { safe: false, reason: 'Not a string' }
  if (raw.length > MAX_LATEX_LENGTH) return { safe: false, reason: 'Expression too long' }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw)) return { safe: false, reason: 'Control characters present' }
  if (/javascript:|data:|vbscript:/i.test(raw)) return { safe: false, reason: 'Unsafe URI scheme' }
  if (DANGEROUS_LATEX.test(raw)) return { safe: false, reason: 'Disallowed LaTeX macro' }
  let depth = 0
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch === '\\') {
      i++
      continue
    }
    if (ch === '{') {
      depth++
      if (depth > MAX_BRACE_DEPTH) return { safe: false, reason: 'Nesting too deep' }
    } else if (ch === '}') {
      depth--
      if (depth < 0) return { safe: false, reason: 'Unbalanced closing brace' }
    }
  }
  if (depth !== 0) return { safe: false, reason: 'Unbalanced opening brace' }
  return { safe: true }
}

export function sanitizeLatex(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const check = isSafeLatex(trimmed)
  if (!check.safe) return ''
  return trimmed
}

export type ConfusionPair = {
  code: string
  pair: [string, string]
  label: string
}

/**
 * Common OCR mathematical confusion pairs flagged during verification.
 * Detection raises a review warning; it NEVER silently guesses a replacement.
 */
export const CONFUSION_PAIRS: ConfusionPair[] = [
  { code: 'angle_L', pair: ['∠', 'L'], label: '∠ vs L' },
  { code: 'triangle_A', pair: ['△', 'A'], label: '△ vs A' },
  { code: 'delta_A', pair: ['Δ', 'A'], label: 'Δ vs A' },
  { code: 'pi_n', pair: ['π', 'n'], label: 'π vs n' },
  { code: 'sqrt_V', pair: ['√', 'V'], label: '√ vs V' },
  { code: 'times_x', pair: ['×', 'x'], label: '× vs x' },
  { code: 'zero_O', pair: ['0', 'O'], label: '0 vs O' },
  { code: 'one_l', pair: ['1', 'l'], label: '1 vs l' },
  { code: 'minus_plus', pair: ['−', '+'], label: '− vs +' },
  { code: 'hyphen_plus', pair: ['-', '+'], label: '- vs +' },
  { code: 'sup2_2', pair: ['²', '2'], label: '² vs 2' },
  { code: 'ge_gt', pair: ['≥', '>'], label: '≥ vs >' },
  { code: 'le_lt', pair: ['≤', '<'], label: '≤ vs <' },
  { code: 'cm2_cm', pair: ['cm²', 'cm'], label: 'cm² vs cm' },
  { code: 'm2_m', pair: ['m²', 'm'], label: 'm² vs m' },
  { code: 'theta_0', pair: ['θ', '0'], label: 'θ vs 0' },
  { code: 'theta_O', pair: ['θ', 'O'], label: 'θ vs O' },
  { code: 'cong_eq', pair: ['≅', '='], label: '≅ vs =' },
  { code: 'deg_0', pair: ['°', '0'], label: '° vs 0' },
]

/**
 * Canonical form strictly for *equivalence* comparison (never shown as rewritten source text).
 */
export function canonicalMath(input: string): string {
  return input
    .normalize('NFC')
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\(?:mathrm|text|operatorname|mathit|mathbf)\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\[,;:! ]|\\quad|\\qquad|\\~/g, ' ')
    .replace(/\\angle\b/g, '∠')
    .replace(/\\triangle\b|\\bigtriangleup\b/g, '△')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\cong\b/g, '≅')
    .replace(/\\sim\b/g, '∼')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\neq\b|\\ne\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\therefore\b/g, '∴')
    .replace(/\\because\b/g, '∵')
    .replace(/\\Rightarrow\b|\\implies\b/g, '⇒')
    .replace(/\\leftrightarrow\b/g, '↔')
    .replace(/\\degree\b|\^\s*\\circ|\^\s*\{\s*\\circ\s*\}/g, '°')
    .replace(/\^\s*\{\s*2\s*\}|\^\s*2\b/g, '²')
    .replace(/\^\s*\{\s*3\s*\}|\^\s*3\b/g, '³')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)')
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/–|—|−/g, '-')
    .replace(/[△Δ]/g, '△')
    .replace(/[\u00a0\t ]+/g, ' ')
    .replace(/ *([+\-*/=×÷·,;:()[\]∠△≅≥≤≠≈°]) */g, '$1')
    .replace(/\(([A-Za-z0-9.]+)\)/g, (m, inner) => {
      // Only unwrap redundant parens inside simple √(15) -> keep fractions intact
      return m
    })
    .trim()
}

/**
 * Strip surrounding single-token sqrt parens for comparison: √(15) == √15, but keep √(15/2) distinct.
 */
export function mathCompareKey(input: string): string {
  return canonicalMath(input)
    .replace(/√\(([0-9A-Za-z]+)\)/g, '√$1')
    .replace(/^\$+(.+)\$+$/, '$1')
    .replace(/\\([{}])/g, '$1')
    .replace(/\s+/g, '')
    .replace(/\^([0-9])/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .replace(/·/g, '×')
}

export function detectConfusionFlags(a: string, b: string): string[] {
  const ca = canonicalMath(a)
  const cb = canonicalMath(b)
  if (ca === cb || mathCompareKey(a) === mathCompareKey(b)) return []
  const flags: string[] = []
  for (const { pair: [x, y], label } of CONFUSION_PAIRS) {
    const aHasX = ca.includes(x)
    const bHasX = cb.includes(x)
    const aHasY = ca.includes(y)
    const bHasY = cb.includes(y)
    if ((aHasX && bHasY && !bHasX) || (bHasX && aHasY && !aHasX)) {
      flags.push(label)
    }
  }
  return [...new Set(flags)]
}

/**
 * Convert common Unicode math characters inside a plain OCR segment to safe LaTeX
 * strictly for rendering math blocks with KaTeX / flutter_math_fork.
 * Non-destructive: callers keep the readable text alongside or inside contentBlocks.
 */
export function unicodeMathToLatex(text: string): string {
  return text
    .replace(/∠/g, '\\angle ')
    .replace(/[△Δ](?=\s*[A-Z]{2,3})/g, '\\triangle ')
    .replace(/Δ/g, '\\Delta ')
    .replace(/≅/g, '\\cong ')
    .replace(/∼/g, '\\sim ')
    .replace(/π/g, '\\pi ')
    .replace(/θ/g, '\\theta ')
    .replace(/α/g, '\\alpha ')
    .replace(/β/g, '\\beta ')
    .replace(/γ/g, '\\gamma ')
    .replace(/μ/g, '\\mu ')
    .replace(/Ω/g, '\\Omega ')
    .replace(/±/g, '\\pm ')
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/·/g, '\\cdot ')
    .replace(/≤/g, '\\leq ')
    .replace(/≥/g, '\\geq ')
    .replace(/≠/g, '\\neq ')
    .replace(/≈/g, '\\approx ')
    .replace(/∴/g, '\\therefore ')
    .replace(/∵/g, '\\because ')
    .replace(/⇒/g, '\\Rightarrow ')
    .replace(/→/g, '\\rightarrow ')
    .replace(/↔/g, '\\leftrightarrow ')
    .replace(/°/g, '^{\\circ}')
    .replace(/√\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/√\[([^\[\]]+)\]/g, '\\sqrt{$1}')
    .replace(/√(\d+)/g, '\\sqrt{$1}')
    .replace(/−/g, '-')
    .replace(/²/g, '^{2}')
    .replace(/³/g, '^{3}')
    .replace(/⁴/g, '^{4}')
    .replace(/⁵/g, '^{5}')
    .replace(/⁶/g, '^{6}')
    .replace(/⁰/g, '^{0}')
    .replace(/¹/g, '^{1}')
    .replace(/₇/g, '_{7}')
    .replace(/₀/g, '_{0}')
    .replace(/₁/g, '_{1}')
    .replace(/₂/g, '_{2}')
    .replace(/₃/g, '_{3}')
    .replace(/₄/g, '_{4}')
    .replace(/  +/g, ' ')
    .trim()
}

export function looksLikeMathExpression(text: string): boolean {
  const s = text.trim()
  if (!s) return false
  if (/\\[a-zA-Z]+/.test(s)) return true
  if (/[∠△Δ≅√∫∑∏πθαβγλμΩ±×÷≤≥≠≈∴∵⇒↔²³⁴⁵⁶⁰¹₀₁₂₃₄°]/.test(s)) return true
  if (/\^|\{|\}|\\frac|\\sqrt/.test(s)) return true
  if (/^\s*[\d.\-+]+(?:\s*(?:cm|mm|m|km|kg|g|s|ms|N|J|W|Pa|Hz|V|A|Ω|mol|L)\s*(?:\^?[23]|²|³)?)?\s*$/i.test(s)) return false
  if (/=\s*[-+0-9a-zA-Z(√]/.test(s) && s.split(/\s+/).length <= 10) return true
  return false
}

/**
 * Strip unsafe constructs from imported MathML before conversion.
 */
export function isSafeMathML(xml: string): boolean {
  if (typeof xml !== 'string' || xml.length > 50000) return false
  if (/<!DOCTYPE|<!ENTITY|<script|<iframe|<object|<embed|<foreignObject|on\w+\s*=|javascript:/i.test(xml)) {
    return false
  }
  return /<(?:\w+:)?math[\s>]/i.test(xml)
}

/**
 * Check if a LaTeX string has basic syntactic balance and non-empty command bodies.
 */
export function hasValidLatexSyntax(raw: string): boolean {
  const s = raw.trim()
  if (!s) return false
  const check = isSafeLatex(s)
  if (!check.safe) return false
  if (/\\frac\s*\{\s*\}/.test(s) || /\\sqrt\s*\{\s*\}/.test(s)) return false
  if (/\\begin\{([a-zA-Z*]+)\}/.test(s)) {
    const opens = [...s.matchAll(/\\begin\{([a-zA-Z*]+)\}/g)].map((m) => m[1])
    const closes = [...s.matchAll(/\\end\{([a-zA-Z*]+)\}/g)].map((m) => m[1])
    if (opens.length !== closes.length) return false
    const stack: string[] = []
    for (const token of s.matchAll(/\\(begin|end)\{([a-zA-Z*]+)\}/g)) {
      if (token[1] === 'begin') stack.push(token[2])
      else if (stack.pop() !== token[2]) return false
    }
    if (stack.length) return false
  }
  return true
}

/**
 * Unambiguous plain-Unicode Maths/Physics/Chemistry to KaTeX helper for PaperAdmin.
 * Mirrors server/public/math-render.js and lib/widgets/math_content.dart.
 * Never rewrites ASCII prose, hyphens, or UI middle dots (·).
 */

const SUB_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
  'ₙ': 'n', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k', 'ₘ': 'm', 'ₓ': 'x', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₜ': 't',
}

const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-',
}

const SYMBOL_MAP: Record<string, string> = {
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
}

const UNIT_SET = /^(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K)$/

function mapChars(s: string, table: Record<string, string>) {
  let out = ''
  for (const ch of s) out += table[ch] ?? ch
  return out
}

function convertScriptToken(tok: string): string {
  const hasCharge = /[⁺⁻]/.test(tok)
  if (/^log[₀-₉]+$/.test(tok)) return `\\log_{${mapChars(tok.slice(3), SUB_MAP)}}`
  const unitM = tok.match(/^((?:[a-zA-Z]+\/)?(?:cm|mm|m|km|s|kg|g|mol|L|J|W|N|Pa|Hz|V|A|C|K))([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)$/)
  if (unitM && !hasCharge) {
    const uBase = unitM[1].split('/').pop() ?? ''
    if (UNIT_SET.test(uBase) && (unitM[1].includes('/') || uBase.length > 1 || /[²³⁻]/.test(unitM[2]))) {
      return `\\mathrm{${unitM[1]}}^{${mapChars(unitM[2], SUP_MAP)}}`
    }
  }
  const core = tok.replace(/^\d+/, '')
  const isChem =
    (hasCharge && /^[A-Z]/.test(core)) ||
    /^(?:[A-Z][a-z]?[₀-₉]*)*[A-Z][a-z]?[₀-₉]+[A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*$/.test(core)
  const parts = tok.match(/([A-Za-z0-9]+|[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g) ?? [tok]
  return parts
    .map((p) => {
      if (SUB_MAP[p[0]]) return `_{${mapChars(p, SUB_MAP)}}`
      if (SUP_MAP[p[0]]) return `^{${mapChars(p, SUP_MAP)}}`
      return isChem && !/^\d+$/.test(p) ? `\\mathrm{${p}}` : p
    })
    .join('')
}

function convertUnicodePieceToLatex(tok: string): string {
  const s = tok
    .replace(/∠\s*([A-Za-z0-9]+)/g, '\\angle\\mathrm{$1}')
    .replace(/△\s*([A-Z]{2,4})/g, '\\triangle\\mathrm{$1}')
    .replace(/([0-9.]+)\s*°\s*([CFK])(?![A-Za-z])/g, '$1^{\\circ}\\mathrm{$2}')
    .replace(/([0-9.]+)\s*°/g, '$1^{\\circ}')
    .replace(/°/g, '^{\\circ}')
    .replace(/(?:[A-Za-z]+\/)?[A-Za-z0-9]*(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*/g, convertScriptToken)
  let out = ''
  for (const ch of s) out += SYMBOL_MAP[ch] ?? ch
  return out
}

const UNICODE_MATH_RE =
  /[√∛∜∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/
const UNICODE_TOKEN_RE =
  /(\d*\s*[√∛∜]\[[^\]]+\]|\d*\s*[√∛∜]\([^()]+\)|\d*\s*[√∛∜](?:[0-9]+(?:\.[0-9]+)?|[A-Za-z])(?![A-Za-z])|[△Δ]\s*[A-Z]{2,4}\s*≅\s*[△Δ]\s*[A-Z]{2,4}|∠\s*[A-Za-z0-9]+(?:\s*=\s*∠\s*[A-Za-z0-9]+)?|△\s*[A-Z]{2,4}|[0-9.]+\s*°\s*[CFK](?![A-Za-z])|[0-9.]+\s*°|\b(?:[A-Za-z]+\/)?(?:[A-Za-z0-9]+)(?:[₀-₉₊₋₌₍₎ₙᵢⱼₖₘₓₐₑₒₜ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)+(?:[A-Za-z]+[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]*)*|[∠△≅∼≠≤≥≈≡∝⊥∥∴∵∈∉⊂⊆∪∩∅∞⇒⇐⇔↔→←⇌↑↓∫∬∭∮∑∏∂∇±∓×÷ℏ°α-ωΑ-Ω])/g

function rootPrefix(sym: string) {
  return sym === '∛' ? '\\sqrt[3]' : sym === '∜' ? '\\sqrt[4]' : '\\sqrt'
}

export function renderPlainUnicodeAdminMath(
  plain: string,
  escapeHtml: (s: string) => string,
  renderLatexHtml: (latex: string, display: boolean) => string,
): string {
  if (!plain || !UNICODE_MATH_RE.test(plain)) return escapeHtml(plain)
  UNICODE_TOKEN_RE.lastIndex = 0
  let out = ''
  let last = 0
  for (const m of plain.matchAll(UNICODE_TOKEN_RE)) {
    const idx = m.index ?? 0
    if (idx > last) out += escapeHtml(plain.slice(last, idx))
    const tok = m[0]
    let latex = ''
    const rootBracket = tok.match(/^(\d*)\s*([√∛∜])\[([^\]]+)\]$/)
    const rootParen = tok.match(/^(\d*)\s*([√∛∜])\(([^()]+)\)$/)
    const rootAtom = tok.match(/^(\d*)\s*([√∛∜])([0-9]+(?:\.[0-9]+)?|[A-Za-z])$/)
    const triCong = tok.match(/^[△Δ]\s*([A-Z]{2,4})\s*≅\s*[△Δ]\s*([A-Z]{2,4})$/)
    const degUnit = tok.match(/^([0-9.]+)\s*°\s*([CFK])$/)
    const degMatch = tok.match(/^([0-9.]+)\s*°$/)
    if (rootBracket) {
      latex = `${rootBracket[1] || ''}${rootPrefix(rootBracket[2])}{${convertUnicodePieceToLatex(rootBracket[3])}}`
    } else if (rootParen) {
      const inner = rootParen[3].trim()
      const frac = inner.match(/^(\d+)\s*\/\s*(\d+)$/)
      latex = `${rootParen[1] || ''}${rootPrefix(rootParen[2])}{${frac ? `\\frac{${frac[1]}}{${frac[2]}}` : convertUnicodePieceToLatex(inner)}}`
    } else if (rootAtom) {
      latex = `${rootAtom[1] || ''}${rootPrefix(rootAtom[2])}{${rootAtom[3]}}`
    } else if (triCong) {
      latex = `\\triangle\\mathrm{${triCong[1]}} \\cong \\triangle\\mathrm{${triCong[2]}}`
    } else if (degUnit) {
      latex = `${degUnit[1]}^{\\circ}\\mathrm{${degUnit[2]}}`
    } else if (degMatch) {
      latex = `${degMatch[1]}^{\\circ}`
    } else {
      latex = convertUnicodePieceToLatex(tok)
    }
    out += renderLatexHtml(latex.trim(), false) || escapeHtml(tok)
    last = idx + tok.length
  }
  if (last < plain.length) out += escapeHtml(plain.slice(last))
  return out
}

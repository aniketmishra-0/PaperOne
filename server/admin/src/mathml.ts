/**
 * Standards-compliant LaTeX <-> MathML interoperability for LibreOffice Math (.mml)
 * and accessible web rendering. Zero external servers or heavy binaries required.
 */
import katex from 'katex'
import { isSafeLatex, isSafeMathML } from '../../src/latexSafety'

export function latexToMathML(latex: string, display = false): string {
  const trimmed = latex.trim()
  if (!trimmed || !isSafeLatex(trimmed).safe) return ''
  try {
    return katex.renderToString(trimmed, {
      output: 'mathml',
      displayMode: display,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    })
  } catch {
    return ''
  }
}

export function renderLatexHtml(latex: string, display = false): string {
  const trimmed = latex.trim()
  if (!trimmed || !isSafeLatex(trimmed).safe) return ''
  try {
    return katex.renderToString(trimmed, {
      output: 'htmlAndMathml',
      displayMode: display,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    })
  } catch {
    return ''
  }
}

const OP_MAP: Record<string, string> = {
  '×': '\\times ',
  '÷': '\\div ',
  '·': '\\cdot ',
  '±': '\\pm ',
  '≤': '\\leq ',
  '≥': '\\geq ',
  '≠': '\\neq ',
  '≈': '\\approx ',
  '∠': '\\angle ',
  '△': '\\triangle ',
  '≅': '\\cong ',
  '∼': '\\sim ',
  '⇒': '\\Rightarrow ',
  '→': '\\rightarrow ',
  '↔': '\\leftrightarrow ',
  '∴': '\\therefore ',
  '∵': '\\because ',
  '∞': '\\infty ',
  '∫': '\\int ',
  '∑': '\\sum ',
  '∏': '\\prod ',
  '−': '-',
  'π': '\\pi ',
  'θ': '\\theta ',
  'α': '\\alpha ',
  'β': '\\beta ',
  'γ': '\\gamma ',
  'λ': '\\lambda ',
  'μ': '\\mu ',
  'Ω': '\\Omega ',
  'Δ': '\\Delta ',
  '°': '^{\\circ}',
}

function nodeToLatex(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent || '')
      .replace(/[×÷·±≤≥≠≈∠△≅∼⇒→↔∴∵∞∫∑∏−πθαβγλμΩΔ°]/g, (ch) => OP_MAP[ch] || ch)
      .replace(/\s+/g, ' ')
      .trim()
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const el = node as Element
  const tag = el.localName.toLowerCase()
  const children = Array.from(el.childNodes).map(nodeToLatex).filter(Boolean)
  const rawChildren = Array.from(el.children)

  switch (tag) {
    case 'math':
    case 'semantics':
      if (rawChildren.length > 0 && tag === 'semantics') return nodeToLatex(rawChildren[0])
      return children.join(' ')
    case 'annotation':
    case 'annotation-xml':
      return ''
    case 'mrow':
    case 'mstyle':
    case 'mpadded':
    case 'merror':
      return children.join(' ')
    case 'mi':
    case 'mn':
    case 'mo':
      return (el.textContent || '')
        .replace(/[×÷·±≤≥≠≈∠△≅∼⇒→↔∴∵∞∫∑∏−πθαβγλμΩΔ°]/g, (ch) => OP_MAP[ch] || ch)
        .trim()
    case 'mtext': {
      const txt = (el.textContent || '').trim()
      return txt ? `\\text{${txt.replace(/[{}]/g, '')}}` : ''
    }
    case 'mfrac': {
      const num = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const den = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      return `\\frac{${num}}{${den}}`
    }
    case 'msqrt':
      return `\\sqrt{${children.join(' ')}}`
    case 'mroot': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const idx = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      return `\\sqrt[${idx}]{${base}}`
    }
    case 'msup': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const sup = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      return `{${base}}^{${sup}}`
    }
    case 'msub': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const sub = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      return `{${base}}_{${sub}}`
    }
    case 'msubsup': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const sub = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      const sup = rawChildren[2] ? nodeToLatex(rawChildren[2]) : ''
      return `{${base}}_{${sub}}^{${sup}}`
    }
    case 'mover': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const over = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      if (over === '→' || over === '\\rightarrow') return `\\vec{${base}}`
      if (over === '¯' || over === '-' || over === '‾') return `\\overline{${base}}`
      return `\\overset{${over}}{${base}}`
    }
    case 'munder': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const under = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      return `${base}_{${under}}`
    }
    case 'munderover': {
      const base = rawChildren[0] ? nodeToLatex(rawChildren[0]) : ''
      const sub = rawChildren[1] ? nodeToLatex(rawChildren[1]) : ''
      const sup = rawChildren[2] ? nodeToLatex(rawChildren[2]) : ''
      return `${base}_{${sub}}^{${sup}}`
    }
    case 'mfenced': {
      const open = el.getAttribute('open') ?? '('
      const close = el.getAttribute('close') ?? ')'
      const sep = el.getAttribute('separators') ?? ','
      return `\\left${open}${children.join(sep + ' ')}\\right${close}`
    }
    case 'mtable': {
      const rows = rawChildren.map((row) =>
        Array.from(row.children)
          .map((cell) => nodeToLatex(cell))
          .join(' & '),
      )
      return `\\begin{pmatrix}${rows.join(' \\\\ ')}\\end{pmatrix}`
    }
    case 'mtr':
    case 'mtd':
      return children.join(' ')
    default:
      return children.join(' ')
  }
}

export function mathMLToLatex(xml: string): string {
  if (!isSafeMathML(xml)) {
    throw new Error('Provide safe, valid MathML markup (<math>...</math>).')
  }
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) {
    throw new Error('MathML XML could not be parsed.')
  }
  const mathEl = doc.getElementsByTagNameNS('*', 'math')[0] || doc.querySelector('math')
  if (!mathEl) throw new Error('No <math> root element found.')
  const result = nodeToLatex(mathEl).replace(/\s+/g, ' ').trim()
  if (!isSafeLatex(result).safe) throw new Error('Converted LaTeX failed safety validation.')
  return result
}

export function downloadMathMLFile(latex: string, filename = 'formula.mml') {
  const mml = latexToMathML(latex, true)
  const match = mml.match(/<math[\s\S]*<\/math>/)
  if (!match) throw new Error('Could not export MathML for this expression.')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${match[0]}\n`
  const blob = new Blob([xml], { type: 'application/mathml+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

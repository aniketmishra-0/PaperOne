import { useMemo, useRef, useState } from 'react'
import { Download, Upload, Grid3X3, AlertTriangle } from 'lucide-react'
import { Button, Modal, Textarea } from './ui'
import { isSafeLatex } from '../../src/latexSafety'
import { downloadMathMLFile, latexToMathML, mathMLToLatex, renderLatexHtml } from './mathml'
import { renderPlainUnicodeAdminMath } from './mathUnicode'

type Snippet = { label: string; title: string; insert: string }

const TOOLBAR_GROUPS: Array<{ title: string; items: Snippet[] }> = [
  {
    title: 'Structures & Calculus',
    items: [
      { label: 'a/b', title: 'Fraction', insert: '\\frac{a}{b}' },
      { label: '√x', title: 'Square root', insert: '\\sqrt{x}' },
      { label: 'ⁿ√x', title: 'nth root', insert: '\\sqrt[n]{x}' },
      { label: 'x²', title: 'Superscript', insert: 'x^{2}' },
      { label: 'xₙ', title: 'Subscript', insert: 'x_{1}' },
      { label: 'xₙ²', title: 'Sub & superscript', insert: 'x_{1}^{2}' },
      { label: '∫', title: 'Integral', insert: '\\int_{a}^{b} f(x)\\,dx' },
      { label: '∮', title: 'Contour integral', insert: '\\oint ' },
      { label: '∑', title: 'Summation', insert: '\\sum_{i=1}^{n} x_{i}' },
      { label: 'lim', title: 'Limit', insert: '\\lim_{x \\to 0} ' },
      { label: '∂', title: 'Partial derivative', insert: '\\frac{\\partial f}{\\partial x}' },
      { label: '∇', title: 'Nabla / gradient', insert: '\\nabla ' },
      { label: 'v⃗', title: 'Vector', insert: '\\vec{F}' },
      { label: 'î', title: 'Unit vector i-hat', insert: '\\hat{i}' },
    ],
  },
  {
    title: 'Greek & Trig',
    items: [
      { label: 'θ', title: 'theta', insert: '\\theta' },
      { label: 'π', title: 'pi', insert: '\\pi' },
      { label: 'α', title: 'alpha', insert: '\\alpha' },
      { label: 'β', title: 'beta', insert: '\\beta' },
      { label: 'γ', title: 'gamma', insert: '\\gamma' },
      { label: 'λ', title: 'lambda', insert: '\\lambda' },
      { label: 'μ', title: 'mu', insert: '\\mu' },
      { label: 'ω', title: 'omega', insert: '\\omega' },
      { label: 'ρ', title: 'rho', insert: '\\rho' },
      { label: 'σ', title: 'sigma', insert: '\\sigma' },
      { label: 'ε', title: 'epsilon', insert: '\\varepsilon' },
      { label: 'Δ', title: 'Delta', insert: '\\Delta ' },
      { label: 'Φ', title: 'Phi', insert: '\\Phi' },
      { label: 'Ω', title: 'Omega', insert: '\\Omega' },
      { label: 'sin', title: 'Sine', insert: '\\sin \\theta' },
      { label: 'cos', title: 'Cosine', insert: '\\cos \\theta' },
      { label: 'tan', title: 'Tangent', insert: '\\tan \\theta' },
    ],
  },
  {
    title: 'Geometry, Sets & Logic',
    items: [
      { label: '∠', title: 'Angle', insert: '\\angle ' },
      { label: '△', title: 'Triangle', insert: '\\triangle ' },
      { label: '≅', title: 'Congruent', insert: '\\cong ' },
      { label: '∼', title: 'Similar', insert: '\\sim ' },
      { label: '°', title: 'Degree', insert: '^{\\circ}' },
      { label: '⊥', title: 'Perpendicular', insert: '\\perp ' },
      { label: '∥', title: 'Parallel', insert: '\\parallel ' },
      { label: '≤', title: 'Less or equal', insert: '\\leq ' },
      { label: '≥', title: 'Greater or equal', insert: '\\geq ' },
      { label: '≠', title: 'Not equal', insert: '\\neq ' },
      { label: '≈', title: 'Approx', insert: '\\approx ' },
      { label: '≡', title: 'Identical', insert: '\\equiv ' },
      { label: '∝', title: 'Proportional', insert: '\\propto ' },
      { label: '±', title: 'Plus minus', insert: '\\pm ' },
      { label: '×', title: 'Multiply', insert: '\\times ' },
      { label: '÷', title: 'Divide', insert: '\\div ' },
      { label: '∞', title: 'Infinity', insert: '\\infty' },
      { label: '∈', title: 'Element of', insert: '\\in ' },
      { label: '∉', title: 'Not element of', insert: '\\notin ' },
      { label: '⊂', title: 'Subset', insert: '\\subset ' },
      { label: '⊆', title: 'Subset or equal', insert: '\\subseteq ' },
      { label: '∪', title: 'Union', insert: '\\cup ' },
      { label: '∩', title: 'Intersection', insert: '\\cap ' },
      { label: '∅', title: 'Empty set', insert: '\\emptyset' },
      { label: '⇒', title: 'Implies', insert: '\\Rightarrow ' },
      { label: '⇔', title: 'If and only if', insert: '\\Leftrightarrow ' },
      { label: '∴', title: 'Therefore', insert: '\\therefore ' },
      { label: '∵', title: 'Because', insert: '\\because ' },
    ],
  },
  {
    title: 'Physics, Chemistry & Units',
    items: [
      { label: '→', title: 'Reaction arrow', insert: '\\rightarrow ' },
      { label: '⇌', title: 'Equilibrium', insert: '\\rightleftharpoons ' },
      { label: '↑', title: 'Gas evolved', insert: '\\uparrow' },
      { label: '↓', title: 'Precipitate', insert: '\\downarrow' },
      { label: 'H₂O', title: 'Chemical formula', insert: '\\mathrm{H_{2}O}' },
      { label: 'SO₄²⁻', title: 'Anion / ion', insert: '\\mathrm{SO_{4}^{2-}}' },
      { label: 'Fe³⁺', title: 'Cation', insert: '\\mathrm{Fe^{3+}}' },
      { label: 'ΔH°', title: 'Standard enthalpy change', insert: '\\Delta H^{\\circ}' },
      { label: 'ħ', title: 'Reduced Planck constant', insert: '\\hbar' },
      { label: '°C', title: 'Degrees Celsius', insert: '^{\\circ}\\mathrm{C}' },
      { label: '10⁻³', title: 'Scientific notation', insert: '10^{-3}' },
      { label: 'cm²', title: 'Square cm', insert: '\\,\\mathrm{cm}^{2}' },
      { label: 'm²', title: 'Square m', insert: '\\,\\mathrm{m}^{2}' },
      { label: 'm/s²', title: 'Acceleration unit', insert: '\\,\\mathrm{m/s}^{2}' },
      { label: 'μF', title: 'Microfarad', insert: '\\,\\mu\\mathrm{F}' },
    ],
  },
]

export function MathText({ text, display = false }: { text: string; display?: boolean }) {
  const html = useMemo(() => renderInlineAdminMath(text, display), [text, display])
  if (!text) return null
  return <span className="po-admin-math" dangerouslySetInnerHTML={{ __html: html }} />
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function renderInlineAdminMath(raw: string, forceDisplay = false): string {
  if (!raw) return ''
  if (forceDisplay) {
    const clean = raw.replace(/^\$\$|\\\[|\\\]|\$\$$/g, '').trim()
    return renderLatexHtml(clean, true) || escapeHtml(raw)
  }
  if (!raw.includes('$') && !raw.includes('\\(') && !raw.includes('\\[')) {
    return renderPlainUnicodeAdminMath(raw, escapeHtml, renderLatexHtml)
  }
  const pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g
  let out = ''
  let last = 0
  for (const m of raw.matchAll(pattern)) {
    const idx = m.index ?? 0
    if (idx > last) out += renderPlainUnicodeAdminMath(raw.slice(last, idx), escapeHtml, renderLatexHtml)
    const tok = m[0]
    let display = false
    let inner = tok
    if (tok.startsWith('$$') && tok.endsWith('$$')) {
      display = true
      inner = tok.slice(2, -2)
    } else if (tok.startsWith('\\[') && tok.endsWith('\\]')) {
      display = true
      inner = tok.slice(2, -2)
    } else if (tok.startsWith('\\(') && tok.endsWith('\\)')) {
      inner = tok.slice(2, -2)
    } else {
      inner = tok.slice(1, -1)
    }
    const rendered = renderLatexHtml(inner.trim(), display)
    out += rendered ? (display ? `<div class="my-1 overflow-x-auto">${rendered}</div>` : rendered) : escapeHtml(tok)
    last = idx + tok.length
  }
  if (last < raw.length) out += renderPlainUnicodeAdminMath(raw.slice(last), escapeHtml, renderLatexHtml)
  return out
}

export function FormulaEditorModal({
  initialLatex = '',
  onInsert,
  onClose,
}: {
  initialLatex?: string
  onInsert: (latex: string, wrapMode: 'inline' | 'display' | 'raw') => void
  onClose: () => void
}) {
  const [latex, setLatex] = useState(initialLatex.replace(/^\$\$?|\$\$?$|^\\\[|\\\]$/g, '').trim())
  const [wrapMode, setWrapMode] = useState<'inline' | 'display' | 'raw'>('inline')
  const [showMatrix, setShowMatrix] = useState(false)
  const [matRows, setMatRows] = useState(2)
  const [matCols, setMatCols] = useState(2)
  const [matKind, setMatKind] = useState<'pmatrix' | 'bmatrix' | 'vmatrix'>('pmatrix')
  const [showMml, setShowMml] = useState(false)
  const [mmlInput, setMmlInput] = useState('')
  const [mmlError, setMmlError] = useState('')
  const areaRef = useRef<HTMLTextAreaElement>(null)

  const safety = useMemo(() => (latex.trim() ? isSafeLatex(latex.trim()) : { safe: true }), [latex])
  const preview = useMemo(() => (safety.safe && latex.trim() ? renderLatexHtml(latex.trim(), wrapMode === 'display') : ''), [latex, safety.safe, wrapMode])
  const exportedMml = useMemo(() => (safety.safe && latex.trim() ? latexToMathML(latex.trim(), wrapMode === 'display') : ''), [latex, safety.safe, wrapMode])

  const insertAtCursor = (snippet: string) => {
    const el = areaRef.current
    if (!el) {
      setLatex((prev) => (prev ? prev + ' ' + snippet : snippet))
      return
    }
    const start = el.selectionStart ?? latex.length
    const end = el.selectionEnd ?? latex.length
    const next = latex.slice(0, start) + snippet + latex.slice(end)
    setLatex(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + snippet.length, start + snippet.length)
    })
  }

  const insertMatrix = () => {
    const rows = Array.from({ length: matRows }, (_, r) =>
      Array.from({ length: matCols }, (_, c) => `a_{${r + 1}${c + 1}}`).join(' & '),
    ).join(' \\\\ ')
    insertAtCursor(`\\begin{${matKind}} ${rows} \\end{${matKind}}`)
    setShowMatrix(false)
  }

  const importMathML = () => {
    setMmlError('')
    try {
      const converted = mathMLToLatex(mmlInput)
      setLatex(converted)
      setShowMml(false)
    } catch (e) {
      setMmlError(e instanceof Error ? e.message : 'Invalid MathML')
    }
  }

  return (
    <Modal
      title="Formula Editor"
      description="Visual LaTeX toolbar with live KaTeX preview, matrix builder, and LibreOffice Math / MathML import-export."
      close={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!latex.trim() || !safety.safe}
            onClick={() => {
              onInsert(latex.trim(), wrapMode)
              onClose()
            }}
          >
            Insert formula
          </Button>
        </>
      }
    >
      <div className="stack !gap-4">
        <div className="well p-4 min-h-[76px] grid place-items-center overflow-x-auto bg-white dark:bg-zinc-950 border">
          {!safety.safe ? (
            <p className="text-xs text-destructive flex items-center gap-1.5">
              <AlertTriangle size={14} /> {safety.reason}
            </p>
          ) : preview ? (
            <div className="text-lg" dangerouslySetInnerHTML={{ __html: preview }} />
          ) : (
            <span className="text-xs text-muted-foreground">Live KaTeX preview appears here</span>
          )}
        </div>

        <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
          {TOOLBAR_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="eyebrow mb-1">{group.title}</div>
              <div className="flex flex-wrap gap-1">
                {group.items.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    title={item.title}
                    onClick={() => insertAtCursor(item.insert)}
                    className="h-8 min-w-[34px] px-2 rounded-lg border bg-background hover:bg-muted text-xs font-semibold transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setShowMatrix((v) => !v)}>
              <Grid3X3 size={13} /> Matrix
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowMml((v) => !v)}>
              <Upload size={13} /> MathML
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!exportedMml}
              onClick={() => downloadMathMLFile(latex.trim(), 'paperone-formula.mml')}
            >
              <Download size={13} /> Export .mml
            </Button>
          </div>
          <div className="flex rounded-lg border p-0.5 bg-muted/40 text-xs">
            {(['inline', 'display', 'raw'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={wrapMode === m}
                onClick={() => setWrapMode(m)}
                className={
                  'px-2 py-1 rounded-md capitalize ' +
                  (wrapMode === m ? 'bg-foreground text-background font-semibold' : 'text-muted-foreground')
                }
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {showMatrix && (
          <div className="well p-3 flex flex-wrap gap-2 items-center text-xs">
            <label className="flex items-center gap-1">
              Rows
              <input
                type="number"
                min={1}
                max={6}
                value={matRows}
                onChange={(e) => setMatRows(Math.max(1, Math.min(6, Number(e.target.value) || 2)))}
                className="w-12 h-8 border rounded px-1.5 bg-background"
              />
            </label>
            <label className="flex items-center gap-1">
              Cols
              <input
                type="number"
                min={1}
                max={6}
                value={matCols}
                onChange={(e) => setMatCols(Math.max(1, Math.min(6, Number(e.target.value) || 2)))}
                className="w-12 h-8 border rounded px-1.5 bg-background"
              />
            </label>
            <select
              value={matKind}
              onChange={(e) => setMatKind(e.target.value as 'pmatrix' | 'bmatrix' | 'vmatrix')}
              className="!h-8 !w-auto !py-0 !px-2 text-xs"
            >
              <option value="pmatrix">( )</option>
              <option value="bmatrix">[ ]</option>
              <option value="vmatrix">| |</option>
            </select>
            <Button size="sm" onClick={insertMatrix}>
              Insert matrix
            </Button>
          </div>
        )}

        {showMml && (
          <div className="well p-3 stack !gap-2">
            <p className="text-xs">Paste MathML from LibreOffice Math (.mml / content.xml) to import as LaTeX:</p>
            <Textarea
              rows={3}
              value={mmlInput}
              onChange={(e) => setMmlInput(e.target.value)}
              placeholder="<math><mfrac><mi>a</mi><mi>b</mi></mfrac></math>"
              className="font-mono text-xs"
            />
            {mmlError && <p className="text-xs text-destructive">{mmlError}</p>}
            <Button size="sm" variant="outline" onClick={importMathML}>
              Import MathML → LaTeX
            </Button>
          </div>
        )}

        <div>
          <label className="eyebrow block mb-1" htmlFor="formula-latex-input">
            LaTeX expression
          </label>
          <Textarea
            id="formula-latex-input"
            ref={areaRef}
            rows={3}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            placeholder="e.g. \sqrt{\frac{15}{2}}\,\mathrm{cm}^{2}"
            className="font-mono text-xs"
          />
        </div>
      </div>
    </Modal>
  )
}

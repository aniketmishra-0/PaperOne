import Head from 'next/head'
import { useEffect, useState } from 'react'
import { ArrowLeft, Bookmark, Download, ExternalLink, Moon, Sparkles, Sun } from 'lucide-react'
import { BRIEFINGS, NOTES, readIdSet, SAVED_KEY, writeIdSet } from '@/libraryData'
import { PdfCanvasReader } from '@/PdfViewer'
import { get, put } from '@/catalog'

export default function LibraryReadPage() {
  const [dark, setDark] = useState(false)
  const [hi, setHi] = useState(false)
  const [kind, setKind] = useState<'note' | 'briefing'>('note')
  const [id, setId] = useState('')
  const [ready, setReady] = useState(false)
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [nightPaper, setNightPaper] = useState(false)

  useEffect(() => {
    const mode = get('softprep_theme_mode', 'system')
    const isDark =
      mode === 'dark' || (mode === 'system' && matchMedia?.('(prefers-color-scheme: dark)').matches)
    setDark(isDark)
    setNightPaper(isDark)
    setHi(get('softprep_lang') === 'hi')
    setSavedIds(readIdSet(SAVED_KEY))
    document.documentElement.classList.toggle('theme-dark', isDark)
    document.documentElement.classList.toggle('theme-light', !isDark)

    const params = new URLSearchParams(location.search)
    const reqType = params.get('type') === 'briefing' ? 'briefing' : 'note'
    const reqId = params.get('id') || ''
    setKind(reqType)
    setId(reqId)
    setReady(true)
  }, [])

  const t = (en: string, hindi: string) => (hi ? hindi : en)
  const note = kind === 'note' ? NOTES.find((n) => n.id === id) : undefined
  const briefing = kind === 'briefing' ? BRIEFINGS.find((b) => b.id === id) : undefined
  const activeId = note?.id || briefing?.id || ''
  const isSaved = activeId ? savedIds.includes(activeId) : false

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    setNightPaper(next)
    put('softprep_theme_mode', next ? 'dark' : 'light')
    document.documentElement.classList.toggle('theme-dark', next)
    document.documentElement.classList.toggle('theme-light', !next)
  }

  const toggleSave = () => {
    if (!activeId) return
    const next = isSaved ? savedIds.filter((x) => x !== activeId) : [...savedIds, activeId]
    setSavedIds(next)
    writeIdSet(SAVED_KEY, next)
  }

  const openOneAi = (prompt: string) => {
    if (window.OneAIWidget) {
      window.OneAIWidget.open(prompt)
      return
    }
    const existing = document.querySelector('script[src="/oneai-widget.js"]')
    if (existing) {
      existing.addEventListener('load', () => window.OneAIWidget?.open(prompt), { once: true })
      return
    }
    const s = document.createElement('script')
    s.src = '/oneai-widget.js'
    s.onload = () => window.OneAIWidget?.open(prompt)
    document.body.appendChild(s)
  }

  const pageTitle = note
    ? `${hi ? note.titleHi : note.title} · Library · PaperOne`
    : briefing
      ? `${hi ? briefing.titleHi : briefing.title} · Library · PaperOne`
      : 'Library Reader · PaperOne'

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="robots" content="noindex" />
        <link rel="stylesheet" href="/explore.css?v=20261230h" />
      </Head>
      <div className={(dark ? 'page dark ' : 'page ') + 'gm-shell lread-shell'} lang={hi ? 'hi' : 'en'}>
        <header className="lread-header">
          <div className="lread-hinner">
            <a href="/library" className="lread-back">
              <ArrowLeft size={16} />
              <span>{t('Library', 'लाइब्रेरी')}</span>
            </a>
            <div className="lread-meta">
              {note && (
                <>
                  <span className="lib-kicker">
                    {note.subj} · {note.type} · {note.pgs} {t('pages', 'पेज')}
                  </span>
                  <h1>{hi ? note.titleHi : note.title}</h1>
                </>
              )}
              {briefing && (
                <>
                  <span className="lib-kicker">
                    {briefing.date} · {briefing.category} · {briefing.readTime}
                  </span>
                  <h1>{hi ? briefing.titleHi : briefing.title}</h1>
                </>
              )}
            </div>
            <div className="lread-actions">
              {activeId && (
                <button
                  type="button"
                  className={'lib-tool-btn' + (isSaved ? ' is-active' : '')}
                  title={isSaved ? t('Remove bookmark', 'बुकमार्क हटाएँ') : t('Save to Library', 'लाइब्रेरी में सेव करें')}
                  aria-label={isSaved ? t('Remove bookmark', 'बुकमार्क हटाएँ') : t('Save to Library', 'लाइब्रेरी में सेव करें')}
                  onClick={toggleSave}
                >
                  <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              )}
              <button
                type="button"
                className="lib-tool-btn"
                title={dark ? t('Light mode', 'लाइट मोड') : t('Dark mode', 'डार्क मोड')}
                aria-label={dark ? t('Light mode', 'लाइट मोड') : t('Dark mode', 'डार्क मोड')}
                onClick={toggleTheme}
              >
                {dark ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              {note && (
                <>
                  <a className="lib-tool-btn" href={note.url} download title={t('Download PDF', 'PDF डाउनलोड करें')} aria-label={t('Download PDF', 'PDF डाउनलोड करें')}>
                    <Download size={15} />
                  </a>
                  <a className="lib-tool-btn" href={note.url} target="_blank" rel="noreferrer" title={t('Open PDF in new tab', 'नई टैब में खोलें')} aria-label={t('Open PDF in new tab', 'नई टैब में खोलें')}>
                    <ExternalLink size={15} />
                  </a>
                </>
              )}
              {(note || briefing) && (
                <button
                  type="button"
                  className="lib-reader-ai"
                  onClick={() =>
                    openOneAi(
                      note
                        ? `Explain the key formulas and give 2 quick practice questions from "${note.title}".`
                        : briefing!.quizPrompt,
                    )
                  }
                >
                  <Sparkles size={14} />
                  <span>{note ? t('Explain', 'समझाएँ') : t('Quiz me', 'क्विज़ लें')}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="lread-main">
          {!ready ? (
            <div className="lib-reader-state">
              <div className="lib-spinner" aria-hidden="true" />
            </div>
          ) : note ? (
            <PdfCanvasReader
              url={note.url}
              hi={hi}
              night={nightPaper}
              onToggleNight={() => setNightPaper((v) => !v)}
            />
          ) : briefing ? (
            <article className="lread-article">
              <div className="lib-tags">
                {briefing.exams.map((ex) => (
                  <span key={ex}>{ex.toUpperCase()}</span>
                ))}
                <span>{briefing.readTime}</span>
                <span>{briefing.lang === 'HI' ? 'हिंदी' : 'English'}</span>
              </div>
              <h2>{t('Key Takeaways for Exams', 'परीक्षा के मुख्य बिंदु')}</h2>
              <ul className="lread-points">
                {(hi ? briefing.highlightsHi : briefing.highlights).map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
              <div className="lread-foot">
                <a href="/library" className="lib-btn-ai">
                  <ArrowLeft size={14} /> {t('Back to Library', 'लाइब्रेरी पर वापस')}
                </a>
                <button type="button" className="lib-btn-primary" onClick={() => openOneAi(briefing.quizPrompt)}>
                  <Sparkles size={14} /> {t('Practice Quiz with OneAI', 'OneAI के साथ क्विज़')}
                </button>
              </div>
            </article>
          ) : (
            <div className="lread-missing">
              <h2>{t('Resource not found', 'यह सामग्री नहीं मिली')}</h2>
              <p>{t('Return to the Library to browse all notes, briefs, and papers.', 'सभी नोट्स और ब्रीफ देखने के लिए लाइब्रेरी पर वापस जाएँ।')}</p>
              <a href="/library" className="lib-btn-primary">
                <ArrowLeft size={14} /> {t('Back to Library', 'लाइब्रेरी पर वापस')}
              </a>
            </div>
          )}
        </main>
      </div>
    </>
  )
}

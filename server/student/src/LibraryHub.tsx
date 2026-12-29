import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  FileText,
  Layers,
  MessageCircleQuestion,
  Newspaper,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react'
import {
  BRIEFINGS,
  DOUBT_SUBJECTS,
  FLASHCARDS,
  NOTES,
  readIdSet,
  SAVED_KEY,
  VOTED_KEY,
  writeIdSet,
  type BriefingItem,
  type Flashcard,
  type NoteItem,
} from './libraryData'

type ExamLite = { id: string; short: string; name: string }

export type LibraryPaper = {
  id: string
  title: string
  exam: string
  cat: string
  mins: number
  count: number
  tag?: string
  description?: string
  isPro?: boolean
  language?: string
  topics: string[]
}

type ShelfTab = 'all' | 'notes' | 'pyq' | 'cards' | 'briefings' | 'saved' | 'doubts'

type Doubt = {
  id: string
  author: string
  subject: string
  question: string
  answer: string
  created_at: string
}

export function LibraryHub({
  copy,
  hi,
  exams,
  papers,
  testLink,
  onOpenOneAi,
}: {
  copy: (key: keyof typeof import('../../src/site-copy').siteFields) => string
  hi: boolean
  exams: ExamLite[]
  papers: LibraryPaper[]
  testLink: (id: string) => string
  onOpenOneAi: (prompt?: string) => void
}) {
  const t = (en: string, hindi: string) => (hi ? hindi : en)
  const examName = (id: string) => exams.find((e) => e.id === id)?.short || id.toUpperCase()

  const [tab, setTab] = useState<ShelfTab>('all')
  const [query, setQuery] = useState('')
  const [examFilter, setExamFilter] = useState('all')
  const [langFilter, setLangFilter] = useState('all')
  const [monthFilter, setMonthFilter] = useState('all')
  const [cardSubj, setCardSubj] = useState('All')
  const [deck, setDeck] = useState<Flashcard[]>(FLASHCARDS)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [savedIds, setSavedIds] = useState<string[]>([])

  const [doubts, setDoubts] = useState<Doubt[]>([])
  const [doubtsLoading, setDoubtsLoading] = useState(false)
  const [votedIds, setVotedIds] = useState<string[]>([])
  const [showAsk, setShowAsk] = useState(false)
  const [askSubj, setAskSubj] = useState('Physics')
  const [askName, setAskName] = useState('')
  const [askText, setAskText] = useState('')
  const [posting, setPosting] = useState(false)
  const [askMsg, setAskMsg] = useState('')

  useEffect(() => {
    setSavedIds(readIdSet(SAVED_KEY))
    setVotedIds(readIdSet(VOTED_KEY))
    const params = new URLSearchParams(location.search)
    const reqTab = params.get('tab')
    if (reqTab === 'notes' || reqTab === 'pdfs') setTab('notes')
    else if (reqTab === 'pyq' || reqTab === 'papers') setTab('pyq')
    else if (reqTab === 'cards' || reqTab === 'flashcards') setTab('cards')
    else if (reqTab === 'briefings' || reqTab === 'ca') setTab('briefings')
    else if (reqTab === 'saved') setTab('saved')
    else if (reqTab === 'doubts') setTab('doubts')
    const reqExam = params.get('exam')
    if (reqExam) setExamFilter(reqExam)
  }, [])

  useEffect(() => {
    if (tab !== 'doubts') return
    let active = true
    setDoubtsLoading(true)
    fetch('/api/doubts', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.doubts)) setDoubts(data.doubts)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDoubtsLoading(false)
      })
    return () => {
      active = false
    }
  }, [tab])

  const q = query.trim().toLowerCase()
  const months = useMemo(() => [...new Set(BRIEFINGS.map((b) => b.month))], [])
  const hasActiveFilters =
    examFilter !== 'all' || langFilter !== 'all' || monthFilter !== 'all' || q.length > 0

  const resetFilters = () => {
    setQuery('')
    setExamFilter('all')
    setLangFilter('all')
    setMonthFilter('all')
  }

  const toggleSave = (id: string) => {
    const next = savedIds.includes(id) ? savedIds.filter((x) => x !== id) : [...savedIds, id]
    setSavedIds(next)
    writeIdSet(SAVED_KEY, next)
  }

  const toggleVote = (id: string) => {
    const next = votedIds.includes(id) ? votedIds.filter((x) => x !== id) : [...votedIds, id]
    setVotedIds(next)
    writeIdSet(VOTED_KEY, next)
  }

  const filteredNotes = useMemo(
    () =>
      NOTES.filter((n) => {
        if (examFilter !== 'all' && !n.exams.includes(examFilter)) return false
        if (langFilter !== 'all' && n.lang !== langFilter && n.lang !== 'Bilingual') return false
        if (monthFilter !== 'all' && n.updated !== monthFilter) return false
        if (q) {
          const hay = [n.title, n.titleHi, n.summary, n.subj, n.type, ...n.exams.map(examName)]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      }),
    [examFilter, langFilter, monthFilter, q, exams],
  )

  const filteredBriefings = useMemo(
    () =>
      BRIEFINGS.filter((b) => {
        if (examFilter !== 'all' && !b.exams.includes(examFilter)) return false
        if (langFilter !== 'all' && b.lang !== langFilter) return false
        if (monthFilter !== 'all' && b.month !== monthFilter) return false
        if (q) {
          const hay = [b.title, b.titleHi, b.category, b.date, ...b.highlights, ...b.exams.map(examName)]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      }),
    [examFilter, langFilter, monthFilter, q, exams],
  )

  const filteredPapers = useMemo(
    () =>
      papers.filter((p) => {
        if (examFilter !== 'all' && p.exam !== examFilter) return false
        if (langFilter === 'HI' && !(p.language || '').toLowerCase().includes('hi')) return false
        if (q) {
          const hay = [p.title, p.exam, p.tag || '', p.description || '', ...p.topics]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      }),
    [papers, examFilter, langFilter, q],
  )

  const savedNotes = useMemo(() => NOTES.filter((n) => savedIds.includes(n.id)), [savedIds])
  const savedBriefings = useMemo(() => BRIEFINGS.filter((b) => savedIds.includes(b.id)), [savedIds])
  const savedCount = savedNotes.length + savedBriefings.length

  const cardSubjects = useMemo(() => ['All', ...new Set(FLASHCARDS.map((c) => c.subj))], [])
  const visibleCards = useMemo(
    () =>
      deck.filter((c) => {
        if (cardSubj !== 'All' && c.subj !== cardSubj) return false
        if (examFilter !== 'all' && !c.exams.includes(examFilter)) return false
        return true
      }),
    [deck, cardSubj, examFilter],
  )
  const safeIdx = visibleCards.length ? idx % visibleCards.length : 0
  const currentCard = visibleCards[safeIdx]

  const shuffleDeck = () => {
    const copy = [...deck]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    setDeck(copy)
    setIdx(0)
    setFlipped(false)
  }

  const submitDoubt = async (e: React.FormEvent) => {
    e.preventDefault()
    const question = askText.trim()
    if (!question || posting) return
    setPosting(true)
    setAskMsg('')
    try {
      const res = await fetch('/api/doubts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          author: askName.trim() || 'Student',
          subject: askSubj,
          question,
        }),
      })
      if (!res.ok) throw Error()
      setAskText('')
      setShowAsk(false)
      setAskMsg(t('Doubt posted! Mentor reply will appear below.', 'डाउट पोस्ट हो गया! जल्द ही उत्तर दिखेगा।'))
      const list = await fetch('/api/doubts', { cache: 'no-store' })
      if (list.ok) {
        const data = await list.json()
        if (Array.isArray(data?.doubts)) setDoubts(data.doubts)
      }
    } catch {
      setAskMsg(t('Could not post doubt. Please try again.', 'डाउट पोस्ट नहीं हो सका। फिर प्रयास करें।'))
    } finally {
      setPosting(false)
    }
  }

  const renderNoteCard = (n: NoteItem) => {
    const isSaved = savedIds.includes(n.id)
    return (
      <article key={n.id} className="lib-card">
        <div className="lib-card-head">
          <span className="lib-spine">{n.code}</span>
          <div className="lib-badges">
            <span className="lib-pill">
              {n.lang === 'HI' ? 'हि' : n.lang === 'Bilingual' ? 'EN · हि' : 'EN'}
            </span>
            <button
              type="button"
              className={'lib-save' + (isSaved ? ' is-saved' : '')}
              aria-label={isSaved ? t('Remove bookmark', 'बुकमार्क हटाएँ') : t('Save note', 'नोट सेव करें')}
              onClick={() => toggleSave(n.id)}
            >
              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <div className="lib-card-body">
          <span className="lib-kicker">
            {n.type} · {n.pgs} {t('pages', 'पेज')} · {n.sz}
          </span>
          <h3>{hi ? n.titleHi : n.title}</h3>
          <p>{hi ? n.summaryHi : n.summary}</p>
          <div className="lib-tags">
            {n.exams.map((id) => (
              <span key={id}>{examName(id)}</span>
            ))}
          </div>
        </div>
        <div className="lib-card-foot">
          <a href={`/library/read?id=${encodeURIComponent(n.id)}`} className="lib-btn-primary">
            {t('Open PDF', 'PDF खोलें')} <ArrowRight size={14} />
          </a>
          <button
            type="button"
            className="lib-btn-ai"
            title={t('Explain with OneAI', 'OneAI से समझें')}
            onClick={() =>
              onOpenOneAi(`Summarize key exam formulas and tricky mistakes from "${n.title}" (${n.subj}).`)
            }
          >
            <Sparkles size={14} /> OneAI
          </button>
        </div>
      </article>
    )
  }

  const renderBriefingCard = (b: BriefingItem) => {
    const isSaved = savedIds.includes(b.id)
    return (
      <article key={b.id} className="lib-card">
        <div className="lib-card-head">
          <span className="lib-spine lib-spine-muted">{b.code}</span>
          <div className="lib-badges">
            <span className="lib-pill">{b.lang === 'HI' ? 'हि' : 'EN'}</span>
            <button
              type="button"
              className={'lib-save' + (isSaved ? ' is-saved' : '')}
              aria-label={isSaved ? t('Remove bookmark', 'बुकमार्क हटाएँ') : t('Save briefing', 'सारांश सेव करें')}
              onClick={() => toggleSave(b.id)}
            >
              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <div className="lib-card-body">
          <span className="lib-kicker">
            <Calendar size={12} /> {b.date} · {b.readTime}
          </span>
          <h3>{hi ? b.titleHi : b.title}</h3>
          <p>{b.category}</p>
          <div className="lib-tags">
            {b.exams.map((id) => (
              <span key={id}>{examName(id)}</span>
            ))}
          </div>
        </div>
        <div className="lib-card-foot">
          <a
            href={`/library/read?type=briefing&id=${encodeURIComponent(b.id)}`}
            className="lib-btn-primary"
          >
            {t('Read Brief', 'सारांश पढ़ें')} <ArrowRight size={14} />
          </a>
          <button type="button" className="lib-btn-ai" onClick={() => onOpenOneAi(b.quizPrompt)}>
            <Sparkles size={14} /> {t('Quiz', 'क्विज़')}
          </button>
        </div>
      </article>
    )
  }

  const renderPaperCard = (p: LibraryPaper) => (
    <article key={p.id} className="lib-card">
      <div className="lib-card-head">
        <span className="lib-spine lib-spine-dark">{p.cat === 'pyq' ? 'PYQ' : 'CBT'}</span>
        <span className="lib-pill">{examName(p.exam)}</span>
      </div>
      <div className="lib-card-body">
        <span className="lib-kicker">
          {p.count} {t('questions', 'प्रश्न')} · {p.mins} {t('min', 'मिनट')}
        </span>
        <h3>{p.title}</h3>
        <p>{p.description || p.topics.slice(0, 3).join(' · ') || p.tag}</p>
        <div className="lib-tags">
          <span>
            {p.cat === 'pyq' ? t('Previous Year', 'पिछला वर्ष') : t('Practice Paper', 'अभ्यास पेपर')}
          </span>
          <span>{p.isPro ? 'Pro' : t('Free', 'मुफ़्त')}</span>
        </div>
      </div>
      <div className="lib-card-foot">
        <a href={testLink(p.id)} className="lib-btn-primary">
          {t('Open Paper', 'पेपर खोलें')} <ArrowRight size={14} />
        </a>
        <button
          type="button"
          className="lib-btn-ai"
          onClick={() =>
            onOpenOneAi(`Give me a quick 3-point revision strategy for "${p.title}" (${examName(p.exam)}).`)
          }
        >
          <Sparkles size={14} /> {t('Tips', 'टिप्स')}
        </button>
      </div>
    </article>
  )

  return (
    <section className="gm-section lib-section">
      <div className="lib-filter-bar">
        <label className="lib-search">
          <Search size={16} />
          <input
            type="search"
            aria-label={t('Search library', 'लाइब्रेरी खोजें')}
            placeholder={t(
              'Search formula sheets, PYQ papers, briefings or topics…',
              'फ़ॉर्मूला शीट, पिछले पेपर, करेंट अफेयर्स या विषय खोजें…',
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="lib-selects">
          <select
            aria-label={t('Filter by exam', 'परीक्षा चुनें')}
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
          >
            <option value="all">{t('All exams', 'सभी परीक्षाएँ')}</option>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {e.short}
              </option>
            ))}
          </select>
          <select
            aria-label={t('Filter by language', 'भाषा चुनें')}
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
          >
            <option value="all">{t('All languages', 'सभी भाषाएँ')}</option>
            <option value="EN">English</option>
            <option value="HI">{t('Hindi', 'हिंदी')}</option>
          </select>
          <select
            aria-label={t('Filter by month', 'महीना चुनें')}
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="all">{t('All months', 'सभी महीने')}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          {hasActiveFilters && (
            <button type="button" className="lib-reset" onClick={resetFilters}>
              {t('Reset', 'रीसेट')}
            </button>
          )}
        </div>
      </div>

      <div className="lib-tabs" role="tablist" aria-label={t('Library shelves', 'लाइब्रेरी शेल्फ')}>
        {[
          { id: 'all' as const, label: t('All shelves', 'सभी शेल्फ'), Icon: BookOpen, count: undefined },
          {
            id: 'notes' as const,
            label: t('Revision notes', 'रिवीज़न नोट्स'),
            Icon: FileText,
            count: filteredNotes.length,
          },
          {
            id: 'pyq' as const,
            label: t('PYQ & papers', 'पिछले पेपर'),
            Icon: Trophy,
            count: filteredPapers.length,
          },
          {
            id: 'briefings' as const,
            label: t('Briefings', 'डेली ब्रीफ'),
            Icon: Newspaper,
            count: filteredBriefings.length,
          },
          {
            id: 'cards' as const,
            label: t('Flashcards', 'फ़्लैशकार्ड'),
            Icon: Layers,
            count: visibleCards.length,
          },
          { id: 'saved' as const, label: t('Saved', 'सेव्ड'), Icon: Bookmark, count: savedCount },
          {
            id: 'doubts' as const,
            label: t('Doubts', 'डाउट्स'),
            Icon: MessageCircleQuestion,
            count: undefined,
          },
        ].map(({ id, label, Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'is-active' : ''}
            onClick={() => setTab(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
            {typeof count === 'number' && <span className="ph-tab-count">{count}</span>}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <div className="lib-shelves">
          {!hasActiveFilters && (
            <div className="lib-featured-row">
              <button type="button" className="lib-feat" onClick={() => setTab('notes')}>
                <span className="lib-feat-icon">
                  <FileText size={20} />
                </span>
                <div>
                  <strong>{t('Formula Vault', 'फ़ॉर्मूला वॉल्ट')}</strong>
                  <small>
                    {NOTES.length} {t('full-page PDF sheets', 'फ़ुल-पेज PDF शीट')}
                  </small>
                </div>
                <ArrowRight size={16} />
              </button>
              <button type="button" className="lib-feat" onClick={() => setTab('pyq')}>
                <span className="lib-feat-icon">
                  <Trophy size={20} />
                </span>
                <div>
                  <strong>{t('PYQ & Practice Archive', 'पिछले प्रश्न पत्र')}</strong>
                  <small>
                    {papers.length} {t('live playable papers', 'लाइव टेस्ट पेपर')}
                  </small>
                </div>
                <ArrowRight size={16} />
              </button>
              <button type="button" className="lib-feat" onClick={() => setTab('briefings')}>
                <span className="lib-feat-icon">
                  <Newspaper size={20} />
                </span>
                <div>
                  <strong>{t('Current Affairs Briefs', 'करेंट अफेयर्स ब्रीफ')}</strong>
                  <small>
                    {BRIEFINGS.length} {t('dated digests · EN/हि', 'मासिक सारांश · EN/हि')}
                  </small>
                </div>
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          <div className="lib-shelf">
            <div className="lib-shelf-head">
              <div>
                <h2>{copy('shelf0')}</h2>
                <p>{copy('shelf1')}</p>
              </div>
              <button type="button" className="lib-see-all" onClick={() => setTab('notes')}>
                {t('View all', 'सभी देखें')} ({filteredNotes.length}) <ArrowRight size={14} />
              </button>
            </div>
            {filteredNotes.length ? (
              <div className="lib-grid">{filteredNotes.map(renderNoteCard)}</div>
            ) : (
              <div className="ph-empty">
                {t('No notes match the active filters.', 'इन फ़िल्टर से कोई नोट नहीं मिला।')}
              </div>
            )}
          </div>

          <div className="lib-shelf">
            <div className="lib-shelf-head">
              <div>
                <h2>{copy('shelf2')}</h2>
                <p>{copy('shelf3')}</p>
              </div>
              <button type="button" className="lib-see-all" onClick={() => setTab('briefings')}>
                {t('View all', 'सभी देखें')} ({filteredBriefings.length}) <ArrowRight size={14} />
              </button>
            </div>
            {filteredBriefings.length ? (
              <div className="lib-grid">{filteredBriefings.map(renderBriefingCard)}</div>
            ) : (
              <div className="ph-empty">
                {t('No briefings match the active filters.', 'इन फ़िल्टर से कोई ब्रीफ नहीं मिला।')}
              </div>
            )}
          </div>

          <div className="lib-shelf">
            <div className="lib-shelf-head">
              <div>
                <h2>{copy('shelf4')}</h2>
                <p>{copy('shelf5')}</p>
              </div>
              <button type="button" className="lib-see-all" onClick={() => setTab('pyq')}>
                {t('View all', 'सभी देखें')} ({filteredPapers.length}) <ArrowRight size={14} />
              </button>
            </div>
            {filteredPapers.length ? (
              <div className="lib-grid">{filteredPapers.slice(0, 4).map(renderPaperCard)}</div>
            ) : (
              <div className="ph-empty">
                {t('No papers match the active filters.', 'इन फ़िल्टर से कोई पेपर नहीं मिला।')}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="lib-shelf">
          {filteredNotes.length ? (
            <div className="lib-grid">{filteredNotes.map(renderNoteCard)}</div>
          ) : (
            <div className="ph-empty">
              {t('No notes match the active filters.', 'इन फ़िल्टर से कोई नोट नहीं मिला।')}
            </div>
          )}
        </div>
      )}

      {tab === 'pyq' && (
        <div className="lib-shelf">
          {filteredPapers.length ? (
            <div className="lib-grid">{filteredPapers.map(renderPaperCard)}</div>
          ) : (
            <div className="ph-empty">
              {t('No papers match the active filters.', 'इन फ़िल्टर से कोई पेपर नहीं मिला।')}
            </div>
          )}
        </div>
      )}

      {tab === 'briefings' && (
        <div className="lib-shelf">
          {filteredBriefings.length ? (
            <div className="lib-grid">{filteredBriefings.map(renderBriefingCard)}</div>
          ) : (
            <div className="ph-empty">
              {t('No briefings match the active filters.', 'इन फ़िल्टर से कोई ब्रीफ नहीं मिला।')}
            </div>
          )}
        </div>
      )}

      {tab === 'cards' && (
        <div className="ph-panel">
          <div className="ph-toolbar">
            <div className="ph-filters" role="group" aria-label={t('Filter by subject', 'विषय चुनें')}>
              {cardSubjects.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={'ph-chip' + (cardSubj === s ? ' is-active' : '')}
                  onClick={() => {
                    setCardSubj(s)
                    setIdx(0)
                    setFlipped(false)
                  }}
                >
                  {s === 'All' ? t('All subjects', 'सभी विषय') : s}
                </button>
              ))}
            </div>
            <div className="ph-actions-inline">
              <button type="button" className="ph-ghost-btn" onClick={shuffleDeck}>
                <Shuffle size={14} /> {t('Shuffle', 'शफ़ल')}
              </button>
              <button type="button" className="ph-ghost-btn" onClick={() => setFlipped((f) => !f)}>
                <RotateCcw size={14} /> {flipped ? t('Show prompt', 'प्रश्न देखें') : t('Reveal', 'उत्तर देखें')}
              </button>
            </div>
          </div>

          {currentCard ? (
            <>
              <button
                type="button"
                className={'ph-flashcard' + (flipped ? ' is-flipped' : '')}
                onClick={() => setFlipped((f) => !f)}
              >
                <div className="ph-card-meta">
                  <span>{currentCard.subj}</span>
                  <span>{currentCard.topic}</span>
                  <span className="ph-card-exam">{currentCard.exams.map(examName).join(' · ')}</span>
                </div>
                {!flipped ? (
                  <div className="ph-card-body">
                    <h3>{currentCard.front}</h3>
                    <p>{t('Tap card to reveal formula & concept', 'फ़ॉर्मूला देखने के लिए कार्ड पर क्लिक करें')}</p>
                  </div>
                ) : (
                  <div className="ph-card-body">
                    <div className="ph-formula">{currentCard.formula}</div>
                    <p className="ph-explain">{currentCard.back}</p>
                  </div>
                )}
              </button>
              <div className="ph-pager">
                <button
                  type="button"
                  className="ph-circle-btn"
                  aria-label={t('Previous card', 'पिछला कार्ड')}
                  onClick={() => {
                    setFlipped(false)
                    setIdx((safeIdx - 1 + visibleCards.length) % visibleCards.length)
                  }}
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="ph-dots" aria-hidden="true">
                  {visibleCards.map((c, i) => (
                    <button
                      key={c.id}
                      type="button"
                      className={'ph-dot' + (i === safeIdx ? ' is-active' : '')}
                      onClick={() => {
                        setFlipped(false)
                        setIdx(i)
                      }}
                    />
                  ))}
                </div>
                <span className="ph-counter">
                  {safeIdx + 1} / {visibleCards.length}
                </span>
                <button
                  type="button"
                  className="ph-circle-btn"
                  aria-label={t('Next card', 'अगला कार्ड')}
                  onClick={() => {
                    setFlipped(false)
                    setIdx((safeIdx + 1) % visibleCards.length)
                  }}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <div className="ph-empty">
              {t('No flashcards match the selected filters.', 'कोई फ़्लैशकार्ड नहीं मिला।')}
            </div>
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="lib-shelf">
          {savedCount > 0 ? (
            <div className="lib-grid">
              {savedNotes.map(renderNoteCard)}
              {savedBriefings.map(renderBriefingCard)}
            </div>
          ) : (
            <div className="ph-empty">
              {t(
                'Your saved shelf is empty. Tap the bookmark icon on any PDF note or briefing to save it here.',
                'आपकी सेव्ड शेल्फ खाली है। किसी भी नोट या ब्रीफ पर बुकमार्क दबाएँ।',
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'doubts' && (
        <div className="ph-panel">
          <div className="ph-doubt-cta-grid">
            <button type="button" className="ph-cta-card" onClick={() => setShowAsk((v) => !v)}>
              <span className="ph-cta-icon">
                <MessageCircleQuestion size={20} />
              </span>
              <div>
                <strong>{t('Ask Faculty', 'फैकल्टी से पूछें')}</strong>
                <small>
                  {t('Post a question for verified mentor breakdown', 'मेंटर से सत्यापित हल के लिए सवाल पूछें')}
                </small>
              </div>
              <ArrowRight size={16} />
            </button>
            <button type="button" className="ph-cta-card ph-cta-accent" onClick={() => onOpenOneAi()}>
              <span className="ph-cta-icon">
                <Sparkles size={20} />
              </span>
              <div>
                <strong>{t('Ask OneAI', 'OneAI से पूछें')}</strong>
                <small>
                  {t(
                    'Instant step-by-step formula, paste screenshot or camera',
                    'तुरंत हल, स्क्रीनशॉट पेस्ट या कैमरा',
                  )}
                </small>
              </div>
              <ArrowRight size={16} />
            </button>
          </div>
          {askMsg && (
            <p className="ph-status" role="status">
              {askMsg}
            </p>
          )}
          {showAsk && (
            <form className="ph-ask-form" onSubmit={submitDoubt}>
              <div className="ph-filters">
                {DOUBT_SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={'ph-chip' + (askSubj === s ? ' is-active' : '')}
                    onClick={() => setAskSubj(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={80}
                placeholder={t('Your name (optional)', 'आपका नाम (वैकल्पिक)')}
                value={askName}
                onChange={(e) => setAskName(e.target.value)}
                className="ph-input"
              />
              <textarea
                rows={3}
                maxLength={1500}
                required
                placeholder={t('Type your concept doubt or question…', 'अपना सवाल या कॉन्सेप्ट डाउट लिखें…')}
                value={askText}
                onChange={(e) => setAskText(e.target.value)}
                className="ph-input ph-textarea"
              />
              <div className="ph-form-foot">
                <button type="button" className="ph-ghost-btn" onClick={() => setShowAsk(false)}>
                  {t('Cancel', 'रद्द करें')}
                </button>
                <button
                  type="submit"
                  className="gm-btn gm-btn-solid ph-view-btn"
                  disabled={posting || !askText.trim()}
                >
                  <Send size={14} />{' '}
                  {posting ? t('Posting…', 'पोस्ट हो रहा है…') : t('Post Doubt', 'डाउट पोस्ट करें')}
                </button>
              </div>
            </form>
          )}
          {doubtsLoading ? (
            <div className="ph-empty">{t('Loading doubts…', 'डाउट्स लोड हो रहे हैं…')}</div>
          ) : doubts.length > 0 ? (
            <div className="ph-doubt-list">
              {doubts.map((d) => {
                const voted = votedIds.includes(d.id)
                return (
                  <article key={d.id} className="ph-doubt-card">
                    <div className="ph-doubt-head">
                      <span className="ph-avatar">{(d.author || 'ST').slice(0, 2).toUpperCase()}</span>
                      <div>
                        <strong>{d.author || 'Student'}</strong>
                        <small>
                          {d.subject} · {new Date(d.created_at).toLocaleDateString()}
                        </small>
                      </div>
                    </div>
                    <p className="ph-doubt-q">{d.question}</p>
                    <div className="ph-doubt-a">
                      <span className="ph-doubt-by">PaperOne</span>
                      <p>{d.answer || t('Pending reply', 'उत्तर की प्रतीक्षा')}</p>
                    </div>
                    <button
                      type="button"
                      className={'ph-ghost-btn' + (voted ? ' is-voted' : '')}
                      onClick={() => toggleVote(d.id)}
                    >
                      <ThumbsUp size={13} />{' '}
                      {voted ? t('Helpful (1)', 'उपयोगी (1)') : t('Helpful', 'उपयोगी')}
                    </button>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="ph-empty">
              {t(
                'No doubts posted yet. Ask Faculty or try OneAI for an instant answer.',
                'अभी कोई डाउट नहीं है। फैकल्टी या OneAI से पूछें।',
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

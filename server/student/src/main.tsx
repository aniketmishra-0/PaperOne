import { Stack, Shelf } from './Shelf'
import { Students } from './Students'
import { Outline } from './Outline'
import { LibraryHub } from './LibraryHub'
import { useEffect, useState } from 'react'
import Head from 'next/head'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { siteFields, defaultFAQ, defaultOrder, defaultShortcutCount, defaultArtwork, type Destination, type SiteCopy } from '../../src/site-copy'
import { QuickSearch } from './QuickSearch'
import { seed, subSlug } from './catalog'
import {
  Atom,
  Stethoscope,
  Landmark,
  TrainFront,
  GraduationCap,
  Building2,
  ClipboardList,
  MonitorPlay,
  ChevronRight,
  ChevronLeft,
  Plus,
  SlidersHorizontal,
  Layers,
  BookOpen,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Moon,
  Sun,
  Menu,
  X,
  Search,
  Clock3,
  Files,
  Megaphone,
  PenLine,
  LibraryBig,
  Languages,
} from 'lucide-react'
import { get, put, cached, sync, catalog, study, type Exam } from './catalog'

const icons: Record<string, typeof Atom> = {
  jee: Atom,
  neet: Stethoscope,
  ssc: Landmark,
  upsc: GraduationCap,
  banking: Building2,
  railway: TrainFront,
  teaching: GraduationCap,
  school: BookOpen,
  practice: PenLine,
  library: LibraryBig,
}
const artIds = ['jee', 'neet', 'ssc', 'upsc', 'banking', 'railway']
function ExamArt({ id, iconSize = 24 }: { id: string; iconSize?: number }) {
  const idx = artIds.indexOf(id)
  if (idx < 0) {
    const Fallback = icons[id] || GraduationCap
    return (
      <span className="art fallback" aria-hidden="true">
        <Fallback size={iconSize} strokeWidth={1.9} />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="art"
      style={{ backgroundPosition: (idx % 3) * 50 + '% ' + Math.floor(idx / 3) * 100 + '%' }}
    />
  )
}
function examSummary(exam: Exam, limit?: number) {
  const groups = exam.subExams || []
  if (groups.length === 1 && exam.name.includes(groups[0]) && exam.subtitle) return exam.subtitle
  return groups.slice(0, limit).join(' · ') || exam.subtitle || exam.sub
}
function Brand() {
  return (
    <a href="/" className="brand" aria-label="PaperOne">
      <img src="/paperone.png" alt="" width="38" height="38" />
      <span>PaperOne</span>
    </a>
  )
}
export default function Discover({ path = [] }: { path?: string[] }) {
  const [section, slug, subSlugParam] = path
  const home = !section
  const [preview, setPreview] = useState<{
    copy: SiteCopy
    hi: boolean
    dark: boolean
    group: string
    folder?: string
  }>()
  const [dynamic, setDynamic] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (section === 'exams' || section === 'test-series') setDynamic(params.get('id') || '')
    if (params.get('preview') !== '1' || window.parent === window) return
    function receive(e: MessageEvent) {
      if (e.origin === location.origin && e.source === window.parent && e.data?.type === 'paperone-preview')
        setPreview(e.data)
    }
    window.addEventListener('message', receive)
    window.parent.postMessage({ type: 'paperone-ready' }, location.origin)
    return () => window.removeEventListener('message', receive)
  }, [])

  useEffect(() => {
    if (!preview) return
    const target = Array.from(document.querySelectorAll<HTMLElement>('[data-block]')).find(
      (el) => el.dataset.block === preview.group,
    )
    document.querySelectorAll('.editing-now').forEach((n) => n.classList.remove('editing-now'))
    if (!target) return
    target.classList.add('editing-now')
    function align() {
      const y = target!.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: preview?.group === 'Navigation' ? 0 : y - 92, behavior: 'instant' })
    }
    align()
    window.addEventListener('resize', align)
    return () => window.removeEventListener('resize', align)
  }, [preview?.group, preview?.copy.sections?.join(','), preview?.copy.hidden.join(','), preview?.folder])
  const [data, update] = useState<ReturnType<typeof cached>>(null)
  const [signedIn, setSignedIn] = useState(false)
  const [userExam, setUserExam] = useState('')
  useEffect(() => {
    function checkAccount() {
      fetch('/api/student/sync', {
        method: 'POST',
        headers: { 'x-paperone': 'web', 'content-type': 'application/json' },
        body: '{"profileOnly":true}',
        cache: 'no-store',
      })
        .then(async (r) => {
          if (!r.ok) {
            setSignedIn(false)
            setUserExam('')
            return
          }
          const json = await r.json()
          const isAuth = !!json.user
          setSignedIn(isAuth)
          if (isAuth && typeof json.exam === 'string' && json.exam) {
            setUserExam(json.exam)
            if (section !== 'exams' || !slug) select(json.exam)
          }
        })
        .catch(() => {})
    }
    checkAccount()
    window.addEventListener('pageshow', checkAccount)
    window.addEventListener('focus', checkAccount)
    return () => {
      window.removeEventListener('pageshow', checkAccount)
      window.removeEventListener('focus', checkAccount)
    }
  }, [])
  const [offline, setOffline] = useState(false)
  const [exam, select] = useState(section === 'exams' && slug ? slug : '')
  const [tests, switchView] = useState(
    ['test-series', 'free-tests', 'previous-papers'].includes(section) ||
      (!!exam && !seed.courses.some((b) => b.exam === exam)),
  )
  const [query, search] = useState('')
  const [menu, setMenu] = useState(false)
  const [drawerView, setDrawerView] = useState<'main' | 'programs' | 'subexams'>('main')
  const [drawerProg, setDrawerProg] = useState<string>(slug || seed.exams[0]?.id || 'jee')
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1080) setMenu(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  useEffect(() => {
    if (!menu) return
    setDrawerView('main')
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [menu])
  const [language, hindi] = useState(false)
  const hi = preview?.hi ?? language
  const site = preview?.copy ?? data?.presentation.layout.website
  const locale = hi ? 'hi' : 'en'
  const copy = (id: keyof typeof siteFields) => site?.[locale]?.[id] || siteFields[id][hi ? 3 : 2]
  const visible = (id: string) => !site?.hidden.includes(id)
  const t = (en: string, hn: string) => (hi ? hn : en)
  const [night, setDark] = useState(false)
  const dark = preview?.dark ?? night
  useEffect(() => {
    update(cached())
    hindi(get('softprep_lang') === 'hi')
    const mode = get('softprep_theme_mode', 'system')
    setDark(mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches))
  }, [])
  useEffect(() => {
    let controller: AbortController
    async function refresh() {
      controller?.abort()
      const current = (controller = new AbortController())
      const timer = setTimeout(() => current.abort('timeout'), 9000)
      try {
        const next = await sync(current.signal)
        if (!current.signal.aborted) {
          update(next)
          setOffline(false)
        }
      } catch {
        if (!current.signal.aborted || current.signal.reason === 'timeout') setOffline(true)
      } finally {
        clearTimeout(timer)
      }
    }
    refresh()
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)
    let events: EventSource | null = null
    if (typeof EventSource !== 'undefined') {
      try {
        events = new EventSource('/api/events')
        events.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data)
            if (msg?.type && msg.type !== 'hello') refresh()
          } catch {}
        }
      } catch {}
    }
    return () => {
      controller.abort()
      events?.close()
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])
  const { exams, courses, papers, notice, cards, tabs } = catalog(data)
  const name = (id: string) => exams.find((e) => e.id === id)?.short || id.toUpperCase()
  const label = (id: string, fallback: string) => tabs.find((tab) => tab.id === id)?.label || fallback
  const batches = site?.[locale]?.navBatches || label('batches', t('Batches', 'बैच'))
  const series = site?.[locale]?.navTests || label('tests', t('Test series', 'टेस्ट सीरीज़'))
  const paperTypes: Record<string, string> = {
    full: t('Full test', 'पूरा टेस्ट'),
    pyq: t('Previous paper', 'पिछला पेपर'),
    live: t('Live test', 'लाइव टेस्ट'),
    sectional: t('Section test', 'सेक्शन टेस्ट'),
  }
  const notes = copy('notes')
  const all = copy('navExam')
  const learning = copy('navAccount')
  const [mega, expand] = useState(false)
  const [free, onlyFree] = useState(section === 'free-tests')
  const [pyq, pastPapers] = useState(section === 'previous-papers')
  const [catSection, setCatSection] = useState('')
  const [examSearch, findExam] = useState('')
  const [activeProg, setActiveProg] = useState(slug || seed.exams[0]?.id || 'jee')
  const [homeBilling, setHomeBilling] = useState<'monthly' | 'yearly'>('yearly')
  const [aiPrompt, setAiPrompt] = useState('')
  useEffect(() => {
    document.documentElement.lang = hi ? 'hi' : 'en'
  }, [hi])
  const close = () => {
    setMenu(false)
    expand(false)
    findExam('')
  }
  useEffect(() => {
    if (!mega && !menu) return
    const outside = (e: Event) => {
      if (!(e.target as HTMLElement)?.closest?.('header, .gm-drawer-panel')) close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [mega, menu])
  const jump = (id: string) => {
    close()
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }),
    )
  }
  const show = (id: string, isTest: boolean, mode = 'all') => {
    if ((slug || dynamic) && section !== 'exams') {
      const url =
        mode === 'free'
          ? '/free-tests'
          : mode === 'pyq'
            ? '/previous-papers'
            : isTest
              ? '/test-series'
              : '/batches'
      location.assign(id ? examLink(id) : url)
      return
    }
    if (home && !visible('catalog'))
      return location.assign(
        id ? examLink(id) : mode === 'pyq' ? '/previous-papers' : isTest ? '/test-series' : '/batches',
      )
    select(id)
    switchView(isTest)
    search('')
    onlyFree(mode === 'free')
    pastPapers(mode === 'pyq')
    setCatSection('')
    jump('catalog')
  }
  const openDestination = (dest: Destination) => {
    if (dest === 'library') return location.assign('/library')
    if (dest === 'oneai') return openOneAi()
    if (dest === 'exams') return visible('exams') ? jump('exams') : location.assign('/exams')
    if (!visible('catalog') && ['tests', 'free', 'pyq', 'batches'].includes(dest))
      return location.assign(
        dest === 'pyq'
          ? '/previous-papers'
          : dest === 'free'
            ? '/free-tests'
            : dest === 'tests'
              ? '/test-series'
              : '/batches',
      )
    if (dest === 'batches') return show('', false)
    if (['tests', 'free', 'pyq'].includes(dest)) return show('', true, dest)
    location.assign(study(dest, exam))
  }
  const pick = (id: string) => show(id, !!id && !courses.some((b) => b.exam === id))
  const matches = (id: string, ...words: string[]) =>
    (!exam || id === exam) &&
    [id, name(id), ...words].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const testSections = [
    ...new Set(
      papers
        .filter((p) => !exam || p.exam === exam)
        .map((p) => (p.categorySection || p.seriesTitle || '').trim())
        .filter(Boolean),
    ),
  ].sort()
  const results = tests
    ? papers.filter(
        (p) =>
          matches(
            p.exam,
            p.title,
            p.tag || '',
            p.cat,
            p.categorySection || '',
            p.seriesTitle || '',
            p.template || '',
            p.syllabus || '',
            ...p.topics,
          ) &&
          (!free || !p.isPro) &&
          (!pyq || p.cat === 'pyq') &&
          (!catSection ||
            ((p.categorySection || p.seriesTitle || '').trim() || 'Other Tests') === catSection),
      )
    : courses.filter(
        (c) =>
          matches(
            c.exam,
            c.title,
            c.sub,
            c.faculty,
            ...c.tags,
            ...c.lectures.flatMap((l) => [l.ch, l.title]),
          ) &&
          (!free || c.free),
      )
  const suggestions = [
    ...new Set(
      tests
        ? papers
            .filter((p) => (!exam || p.exam === exam) && (!free || !p.isPro) && (!pyq || p.cat === 'pyq'))
            .flatMap((p) => p.topics)
        : courses
            .filter((c) => (!exam || c.exam === exam) && (!free || c.free))
            .flatMap((c) => c.lectures.map((l) => l.ch)),
    ),
  ].slice(0, 6)
  const keywords = examSearch.toLowerCase().trim().split(/\s+/)
  const categories = exams.filter((e) => {
    const description = [e.short, e.name, e.sub, e.subtitle, ...(e.subExams || [])].join(' ').toLowerCase()
    return keywords.every((word) => description.includes(word))
  })
  const changeLang = () => {
    hindi(!hi)
    put('softprep_lang', hi ? 'en' : 'hi')
  }
  const toggleExams = () => {
    const opening = !mega
    expand(opening)
    setMenu(false)
    findExam('')
    if (opening) setActiveProg(exam || exams[0]?.id || 'jee')
  }
  const openOneAi = (prompt?: string | unknown) => {
    setMenu(false)
    const cleanPrompt = typeof prompt === 'string' && prompt.trim() ? prompt.trim() : undefined
    if (window.OneAIWidget) {
      window.OneAIWidget.open(cleanPrompt)
      return
    }
    const existing = document.querySelector('script[src="/oneai-widget.js"]')
    if (existing) {
      existing.addEventListener('load', () => window.OneAIWidget?.open(cleanPrompt), { once: true })
      return
    }
    const s = document.createElement('script')
    s.src = '/oneai-widget.js'
    s.onload = () => window.OneAIWidget?.open(cleanPrompt)
    document.body.appendChild(s)
  }
  const faq = site?.faq?.[locale] || defaultFAQ[locale]
  const id = slug || dynamic
  const category = section === 'exams' ? exams.find((e) => e.id === id) : undefined
  const activeSubExam =
    category && subSlugParam ? category.subExams?.find((s) => subSlug(s) === subSlugParam) : undefined
  const item =
    section === 'batches'
      ? courses.find((b) => b.id === id)
      : section === 'test-series'
        ? papers.find((p) => p.id === id)
        : undefined
  const title =
    activeSubExam ||
    category?.name ||
    item?.title ||
    (id
      ? !data && !offline
        ? t('Loading…', 'लोड हो रहा है')
        : t('Listing unavailable', 'उपलब्ध नहीं है')
      : section === 'exams'
        ? all
        : section === 'free-tests'
          ? copy('freeTests')
          : section === 'previous-papers'
            ? copy('previous')
            : section === 'library' || section === 'practice'
              ? copy('libraryTitle')
              : section === 'batches'
                ? batches
                : series)
  const description =
    activeSubExam && category
      ? `${category.name} · ${t('Batches, mock tests and previous papers for ' + activeSubExam + '.', activeSubExam + ' के लिए बैच, मॉक टेस्ट और पिछले पेपर।')}`
      : item
        ? 'lectures' in item
          ? item.sub
          : item.description || item.topics.join(' · ')
        : section === 'library' || section === 'practice'
          ? copy('libraryLead')
          : category
            ? examSummary(category)
            : copy('examLead')
  const examLink = (key: string) =>
    seed.exams.some((e) => e.id === key)
      ? '/exams/' + encodeURIComponent(key)
      : '/exams?id=' + encodeURIComponent(key)
  const subExamLink = (examId: string, sub: string) =>
    '/exams/' + encodeURIComponent(examId) + '/' + encodeURIComponent(subSlug(sub))
  const testLink = (key: string) =>
    seed.papers.some((p) => p.id === key)
      ? '/test-series/' + encodeURIComponent(key)
      : '/test-series?id=' + encodeURIComponent(key)
  useEffect(() => {
    if (!dynamic || section !== 'exams') return
    select(dynamic)
    switchView(!courses.some((b) => b.exam === dynamic))
  }, [dynamic, section])
  const searchable = [
    ...(site?.resources || [])
      .filter((r) => r.kind === 'folder')
      .map((r) => ({
        title: r.title,
        caption: hi ? 'फ़ोल्डर' : 'Folder',
        url: '/library?folder=' + encodeURIComponent(r.id) + '#folders',
      })),
    ...exams.map((e) => ({ title: e.name, caption: e.short, url: examLink(e.id) })),
    ...exams.flatMap((e) =>
      (e.subExams || []).map((sub) => ({
        title: sub,
        caption: e.name,
        url: subExamLink(e.id, sub),
      })),
    ),
    ...courses.map((c) => ({
      title: c.title,
      caption: name(c.exam) + ' · ' + batches + ' · ' + c.faculty,
      url: '/batches/' + encodeURIComponent(c.id),
      tags: c.lectures.map((l) => l.ch + ' ' + l.title),
    })),
    ...papers.map((p) => ({
      title: p.title,
      caption: name(p.exam) + ' · ' + series + ' · ' + p.count + ' ' + t('questions', 'प्रश्न'),
      url: testLink(p.id),
      tags: p.topics,
    })),
  ]
  const shortcuts = [
    {
      Icon: MonitorPlay,
      title: copy('online'),
      sub: copy('onlineSub'),
      action: () => show('', false),
    },
    {
      Icon: ClipboardList,
      title: copy('mock'),
      sub: copy('mockSub'),
      action: () => show('', true),
    },
    {
      Icon: Files,
      title: copy('previous'),
      sub: copy('previousSub'),
      action: () => show('', true, 'pyq'),
    },
    {
      Icon: LibraryBig,
      title: notes,
      sub: copy('notesSub'),
      href: '/library',
    },
  ]
  return (
    <MotionConfig reducedMotion="user">
      <Head>
        <title>{home ? 'PaperOne · Batches, mock tests and study material' : title + ' · PaperOne'}</title>
        <meta name="description" content={home ? copy('intro') : description || title} />
        <link rel="stylesheet" href="/explore.css?v=20261230-grid1" />
        {home && visible('students') && (
          <link rel="preload" href={site?.heroImage || '/students.webp'} as="image" />
        )}
      </Head>
      <div
        className={(dark ? 'page dark ' : 'page ') + 'gm-shell' + (preview ? ' editing-site' : '')}
        onClickCapture={(e) => {
          if (preview) {
            const block = (e.target as HTMLElement).closest<HTMLElement>('[data-block]')
            const command = (e.target as HTMLElement).closest<HTMLElement>('[data-command]')?.dataset
              .command
            if (block)
              window.parent.postMessage(
                { type: 'paperone-select', group: block.dataset.block, command },
                location.origin,
              )
            e.preventDefault()
            e.stopPropagation()
          }
        }}
        lang={hi ? 'hi' : 'en'}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && (menu || mega)) {
            close()
            const examMenu = document.getElementById('exam-menu')
            if (mega && examMenu?.offsetWidth) examMenu.focus()
            else document.getElementById('nav-menu')?.focus()
          }
        }}
      >
        {/* greatminds.org-style sticky full-width editorial header */}
        <header className="gm-header" data-block="Navigation">
          <div className="gm-wrap gm-top">
            <Brand />
            <nav className="gm-primary-nav" aria-label="Main">
              <button
                className="gm-nav-trigger"
                id="exam-menu"
                aria-expanded={mega}
                aria-controls="exam-select"
                onClick={toggleExams}
              >
                {exam ? name(exam) : copy('programs')}
                <ChevronDown size={15} />
              </button>
              <a href="/batches" className={section === 'batches' ? 'active' : ''}>
                {site?.[locale]?.navBatches || batches}
              </a>
              <a href="/test-series" className={section === 'test-series' ? 'active' : ''}>
                {site?.[locale]?.navTests || series}
              </a>
              <a
                href="/library"
                className={section === 'library' || section === 'practice' ? 'active' : ''}
              >
                {copy('navPractice')}
              </a>
              <a
                href="/free-tests"
                className={'gm-free-link' + (section === 'free-tests' ? ' active' : '')}
              >
                {copy('zone')}
              </a>
            </nav>
            <div className="gm-utils">
              <QuickSearch items={searchable} hi={hi} dark={dark} />
              <button className="gm-util-link" onClick={changeLang}>
                <Languages size={15} />
                {t('हिंदी', 'EN')}
              </button>
              <button
                className="gm-icon-btn"
                aria-label={dark ? 'Light mode' : 'Dark mode'}
                onClick={() => {
                  const next = !dark
                  setDark(next)
                  put('softprep_theme_mode', next ? 'dark' : 'light')
                  document.documentElement.classList.toggle('theme-dark', next)
                  document.documentElement.classList.toggle('theme-light', !next)
                  document.documentElement.style.backgroundColor = next ? '#111215' : '#FAFBFC'
                }}
              >
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <a className="gm-login-link" href={study(signedIn ? 'home' : 'account', exam)}>
                {signedIn ? learning : copy('navLogin')}
              </a>
              <button
                className="gm-icon-btn mobile"
                id="nav-menu"
                aria-label="Menu"
                aria-expanded={menu}
                onClick={() => {
                  setMenu(!menu)
                  expand(false)
                }}
              >
                {menu ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
          {mega && (
            <div className="gm-mega" id="exam-select">
              <div className="gm-wrap">
                <label className="gm-mega-search">
                  <Search size={17} />
                  <input
                    autoFocus
                    type="search"
                    aria-label="Search exams"
                    placeholder={t('Find your exam, e.g. SSC CGL', 'परीक्षा खोजें, जैसे SSC CGL')}
                    value={examSearch}
                    onChange={(e) => findExam(e.target.value)}
                  />
                </label>
                {examSearch.trim() ? (
                  <>
                    <div className="gm-mega-subgrid">
                      {exams.flatMap((e) =>
                        (e.subExams || [])
                          .filter((sub) =>
                            [e.short, e.name, sub]
                              .join(' ')
                              .toLowerCase()
                              .includes(examSearch.trim().toLowerCase()),
                          )
                          .map((sub) => (
                            <a
                              key={e.id + '-' + sub}
                              href={subExamLink(e.id, sub)}
                              className="gm-mega-subcard"
                              onClick={() => expand(false)}
                            >
                              <span>
                                <strong style={{ display: 'block', fontSize: 13.5 }}>{sub}</strong>
                                <small style={{ fontSize: 11.5, color: 'var(--sub)' }}>{e.short}</small>
                              </span>
                              <ChevronRight size={14} />
                            </a>
                          )),
                      )}
                      {categories.map((e) => (
                        <a
                          key={e.id}
                          href={examLink(e.id)}
                          className="gm-mega-subcard"
                          onClick={() => expand(false)}
                        >
                          <span>
                            <strong style={{ display: 'block', fontSize: 13.5 }}>{e.name}</strong>
                            <small style={{ fontSize: 11.5, color: 'var(--sub)' }}>
                              {t('Program', 'प्रोग्राम')}
                            </small>
                          </span>
                          <ChevronRight size={14} />
                        </a>
                      ))}
                    </div>
                    {!categories.length &&
                      !exams.some((e) =>
                        (e.subExams || []).some((sub) =>
                          sub.toLowerCase().includes(examSearch.trim().toLowerCase()),
                        ),
                      ) && (
                        <p role="status">
                          {t('No matching exam. Try a different name.', 'परीक्षा नहीं मिली। कोई और नाम खोजें।')}
                        </p>
                      )}
                  </>
                ) : (
                  (() => {
                    const selectedProg = exams.find((e) => e.id === activeProg) || exams[0]
                    const subList = selectedProg?.subExams || []
                    return (
                      <div className="gm-mega-split">
                        <div className="gm-mega-sidebar" role="tablist" aria-label="Programs">
                          {exams.map((e) => {
                            const isAct = selectedProg?.id === e.id
                            return (
                              <button
                                key={e.id}
                                type="button"
                                role="tab"
                                aria-selected={isAct}
                                className={'gm-mega-prog-btn' + (isAct ? ' is-active' : '')}
                                onMouseEnter={() => setActiveProg(e.id)}
                                onFocus={() => setActiveProg(e.id)}
                                onClick={() => setActiveProg(e.id)}
                              >
                                <ExamArt id={e.id} />
                                <strong>{e.short}</strong>
                                <ChevronRight size={15} />
                              </button>
                            )
                          })}
                        </div>
                        {selectedProg && (
                          <div className="gm-mega-subpanel">
                            <div className="gm-mega-subhead">
                              <strong>{selectedProg.name}</strong>
                              <a href={examLink(selectedProg.id)} onClick={() => expand(false)}>
                                {t('View all', 'सभी देखें')} {selectedProg.short}
                                <ArrowRight size={14} />
                              </a>
                            </div>
                            <div className="gm-mega-subgrid">
                              {subList.map((sub) => (
                                <a
                                  key={sub}
                                  href={subExamLink(selectedProg.id, sub)}
                                  className="gm-mega-subcard"
                                  onClick={() => expand(false)}
                                >
                                  <span>{sub}</span>
                                  <ChevronRight size={14} />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })()
                )}
              </div>
            </div>
          )}
        </header>
        <AnimatePresence>
          {menu && (
            <motion.div
              key="gm-drawer-overlay"
              className="gm-drawer-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setMenu(false)
              }}
            >
              <motion.nav
                className="gm-drawer-panel"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 400, damping: 38, mass: 0.85 }}
              >
                <div className="gm-drawer-head">
                  {drawerView === 'main' ? (
                    <Brand />
                  ) : (
                    <button
                      type="button"
                      className="gm-drawer-back"
                      onClick={() => setDrawerView(drawerView === 'subexams' ? 'programs' : 'main')}
                    >
                      <ChevronLeft size={16} />
                      {drawerView === 'subexams' ? copy('programs') : t('Menu', 'मेनू')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="gm-icon-btn"
                    aria-label="Close menu"
                    onClick={() => setMenu(false)}
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="gm-drawer-viewport">
                  <div
                    className={
                      'gm-drawer-track' +
                      (drawerView === 'programs'
                        ? ' is-programs'
                        : drawerView === 'subexams'
                          ? ' is-subexams'
                          : '')
                    }
                  >
                    <div className="gm-drawer-pane">
                      <span className="gm-drawer-kicker">{t('NAVIGATION', 'नेविगेशन')}</span>
                      <div className="gm-drawer-links">
                        <button
                          type="button"
                          className="gm-drawer-row"
                          onClick={() => setDrawerView('programs')}
                        >
                          <span className="gm-drawer-ico">
                            <Layers size={17} strokeWidth={1.9} />
                          </span>
                          <span className="gm-drawer-copy">
                            <strong>{copy('programs')}</strong>
                            <small>
                              {t(
                                `${exams.length} exam tracks · tap to open`,
                                `${exams.length} परीक्षा श्रेणियाँ · देखें`,
                              )}
                            </small>
                          </span>
                          <ChevronRight size={16} className="gm-drawer-chev" />
                        </button>
                        <a href="/batches" className="gm-drawer-row" onClick={() => setMenu(false)}>
                          <span className="gm-drawer-ico">
                            <MonitorPlay size={17} strokeWidth={1.9} />
                          </span>
                          <span className="gm-drawer-copy">
                            <strong>{site?.[locale]?.navBatches || batches}</strong>
                            <small>{t('Live & recorded courses', 'लाइव व रिकॉर्डेड कोर्स')}</small>
                          </span>
                          <ChevronRight size={16} className="gm-drawer-chev" />
                        </a>
                        <a href="/test-series" className="gm-drawer-row" onClick={() => setMenu(false)}>
                          <span className="gm-drawer-ico">
                            <ClipboardList size={17} strokeWidth={1.9} />
                          </span>
                          <span className="gm-drawer-copy">
                            <strong>{site?.[locale]?.navTests || series}</strong>
                            <small>{t('Full mocks & sectional drills', 'फुल मॉक व सेक्शनल ड्रिल')}</small>
                          </span>
                          <ChevronRight size={16} className="gm-drawer-chev" />
                        </a>
                        <a href="/library" className="gm-drawer-row" onClick={() => setMenu(false)}>
                          <span className="gm-drawer-ico">
                            <BookOpen size={17} strokeWidth={1.9} />
                          </span>
                          <span className="gm-drawer-copy">
                            <strong>{copy('navPractice')}</strong>
                            <small>{t('Notes, doubts & drills', 'नोट्स, डाउट्स व ड्रिल्स')}</small>
                          </span>
                          <ChevronRight size={16} className="gm-drawer-chev" />
                        </a>
                        <a href="/free-tests" className="gm-drawer-row" onClick={() => setMenu(false)}>
                          <span className="gm-drawer-ico">
                            <Clock3 size={17} strokeWidth={1.9} />
                          </span>
                          <span className="gm-drawer-copy">
                            <strong>
                              {copy('zone')}
                              <span className="gm-drawer-free-badge">FREE</span>
                            </strong>
                            <small>{t('Free mocks & PYQs', 'मुफ़्त मॉक व पिछले पेपर')}</small>
                          </span>
                          <ChevronRight size={16} className="gm-drawer-chev" />
                        </a>
                      </div>
                    </div>

                    <div className="gm-drawer-pane">
                      <span className="gm-drawer-kicker">{t('SELECT PROGRAM', 'प्रोग्राम चुनें')}</span>
                      <div className="gm-drawer-links">
                        {exams.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            className="gm-drawer-row"
                            onClick={() => {
                              setDrawerProg(e.id)
                              setDrawerView('subexams')
                            }}
                          >
                            <span className="gm-drawer-ico">
                              <ExamArt id={e.id} iconSize={18} />
                            </span>
                            <span className="gm-drawer-copy">
                              <strong>{e.short}</strong>
                              <small>{e.name}</small>
                            </span>
                            <ChevronRight size={16} className="gm-drawer-chev" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="gm-drawer-pane">
                      {(() => {
                        const sel = exams.find((e) => e.id === drawerProg) || exams[0]
                        if (!sel) return null
                        return (
                          <>
                            <div className="gm-drawer-prog-hero">
                              <ExamArt id={sel.id} iconSize={24} />
                              <div>
                                <strong>{sel.name}</strong>
                                <small>{t('Choose an exam page below', 'नीचे अपनी परीक्षा चुनें')}</small>
                              </div>
                            </div>
                            <a
                              href={examLink(sel.id)}
                              className="gm-btn gm-btn-solid"
                              style={{ width: '100%', justifyContent: 'center' }}
                              onClick={() => setMenu(false)}
                            >
                              {t('View all', 'सभी देखें')} {sel.short} <ArrowRight size={15} />
                            </a>
                            <div className="gm-drawer-subgrid">
                              {(sel.subExams || []).map((sub) => (
                                <a
                                  key={sub}
                                  href={subExamLink(sel.id, sub)}
                                  className="gm-drawer-subtile"
                                  onClick={() => setMenu(false)}
                                >
                                  <span>{sub}</span>
                                  <ChevronRight size={13} />
                                </a>
                              ))}
                            </div>
                          </>
                        )
                      })()}
                    </div>
                  </div>
                </div>

                <div className="gm-drawer-foot">
                  <button
                    type="button"
                    className="gm-btn gm-btn-outline"
                    onClick={() => {
                      changeLang()
                      setMenu(false)
                    }}
                  >
                    <Languages size={15} />
                    {t('Switch to हिंदी', 'English में बदलें')}
                  </button>
                  <a
                    className="gm-btn gm-btn-solid"
                    href={study(signedIn ? 'home' : 'account', exam)}
                    onClick={() => setMenu(false)}
                  >
                    {signedIn ? learning : copy('navLogin')} <ArrowRight size={15} />
                  </a>
                </div>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>
        <main
          className="gm-main"
          onSubmitCapture={(e) => {
            if (preview) {
              e.preventDefault()
              e.stopPropagation()
            }
          }}
        >
          {offline && (
            <p role="status">{t('Offline · Showing saved content', 'ऑफ़लाइन · सेव किया गया कंटेंट')}</p>
          )}
          {home ? (
            visible('hero') && (
              <section data-block="Hero" className={'gm-hero ' + (!visible('students') ? 'solo' : '')}>
                <div className="gm-hero-grid-bg" aria-hidden="true" />
                <div className="gm-wrap gm-hero-in">
                  <div className="gm-hero-copy">
                    {visible('stats') && (
                      <a className="gm-kicker" href="/exams">
                        <span>
                          {exams.length} {copy('trackCount')}
                        </span>
                        <i aria-hidden="true" />
                        <span>
                          {papers.length} {copy('paperCount')}
                        </span>
                        <ChevronRight size={14} />
                      </a>
                    )}
                    <h1>
                      {copy('lead')}
                      <br />
                      {copy('prefix')} {copy('accent')}
                    </h1>
                    <p>{copy('intro')}</p>
                    <div className="gm-hero-actions">
                      <button
                        className="gm-btn gm-btn-solid"
                        onClick={() => openDestination(site?.primary || 'exams')}
                      >
                        {copy('primary')}
                      </button>
                      <button
                        className="gm-btn gm-btn-outline"
                        onClick={() => openDestination(site?.secondary || 'free')}
                      >
                        {copy('freeTests')}
                      </button>
                    </div>
                  </div>
                  {visible('students') &&
                    (site?.heroImage ? (
                      <div className="po-portrait">
                        <img src={site.heroImage} alt="" className="hero-replacement" />
                      </div>
                    ) : (site?.artwork || defaultArtwork) === 'students' ? (
                      <div className="po-portrait">
                        <Students />
                        <div className="po-art-tile">
                          <ExamArt id="jee" />
                        </div>
                        <div className="po-art-tile">
                          <ExamArt id="neet" />
                        </div>
                      </div>
                    ) : (
                      <div className="gm-hero-mosaic" aria-hidden="true">
                        <div className="gm-tile gm-t-tint-1" />
                        <div className="gm-tile gm-t-empty" />
                        <div className="gm-tile gm-t-dark" />
                        <div className="gm-tile gm-t-photo gm-t-photo-art">
                          <ExamArt id="neet" />
                        </div>
                        <div className="gm-tile gm-t-mid" />
                        <div className="gm-tile gm-t-photo gm-t-photo-wide">
                          <img src="/students.webp" alt="" width="1402" height="1122" />
                        </div>
                        <div className="gm-tile gm-t-tint-2" />
                        <div className="gm-tile gm-t-empty" />
                        <div className="gm-tile gm-t-ink" />
                        <div className="gm-tile gm-t-empty" />
                        <div className="gm-tile gm-t-photo gm-t-photo-art">
                          <ExamArt id="jee" />
                        </div>
                        <div className="gm-tile gm-t-tint-1" />
                        <div className="gm-tile gm-t-empty" />
                        <div className="gm-tile gm-t-mid" />
                        <div className="gm-tile gm-t-tint-2" />
                      </div>
                    ))}
                </div>
              </section>
            )
          ) : (
            <section className="gm-hero gm-sub-hero" data-block="Library">
              <div className="gm-hero-grid-bg" aria-hidden="true" />
              <motion.div className="gm-wrap gm-overview" initial={false} animate={{ opacity: 1 }}>
                <div>
                  <div className="gm-crumbs">
                    <a className="crumb" href="/">
                      PaperOne
                    </a>
                    <span>/</span>
                    <a className="crumb" href={'/' + section}>
                      {section === 'exams' ? copy('programs') : section.replaceAll('-', ' ')}
                    </a>
                    {category && activeSubExam && (
                      <>
                        <span>/</span>
                        <a className="crumb" href={examLink(category.id)}>
                          {category.short}
                        </a>
                        <span>/</span>
                        <span className="crumb" aria-current="page">
                          {activeSubExam}
                        </span>
                      </>
                    )}
                    {category && !activeSubExam && (
                      <>
                        <span>/</span>
                        <span className="crumb" aria-current="page">
                          {category.short}
                        </span>
                      </>
                    )}
                  </div>
                  <h1>{title}</h1>
                  <p>{description}</p>
                  {id && !item && !category && (data || offline) && (
                    <a className="gm-btn gm-btn-solid" href={'/' + section}>
                      {t('Browse all', 'सभी देखें')} <ArrowRight size={17} />
                    </a>
                  )}
                  {item && (
                    <>
                      <div className="gm-sub-meta">
                        {'lectures' in item ? (
                          <>
                            {item.faculty} · {item.language} ·{' '}
                            {item.free ? t('Free', 'मुफ़्त') : '₹' + item.price}
                          </>
                        ) : (
                          <>
                            {item.count} {t('questions', 'प्रश्न')} · {item.mins} {t('minutes', 'मिनट')} ·{' '}
                            {item.isPro ? 'Pro' : t('Free', 'मुफ़्त')}
                          </>
                        )}
                      </div>
                      <a
                        className="gm-btn gm-btn-solid"
                        href={study('lectures' in item ? 'batches' : 'tests', item.exam, item.id)}
                      >
                        {'lectures' in item ? t('View batch', 'बैच खोलें') : t('Start test', 'टेस्ट शुरू करें')}{' '}
                        <ArrowRight size={17} />
                      </a>
                    </>
                  )}
                  {category && activeSubExam && (category.subExams || []).length > 1 && (
                    <div
                      className="gm-subexam-strip"
                      role="navigation"
                      aria-label={category.name + ' exams'}
                    >
                      {(category.subExams || []).map((sub) => (
                        <a
                          key={sub}
                          href={subExamLink(category.id, sub)}
                          className={'gm-subexam-link' + (sub === activeSubExam ? ' is-active' : '')}
                        >
                          {sub}
                        </a>
                      ))}
                    </div>
                  )}
                  {category && !activeSubExam && (category.subExams || []).length > 0 && (
                    <div className="gm-subexam-grid">
                      {(category.subExams || []).map((sub) => (
                        <a key={sub} href={subExamLink(category.id, sub)} className="gm-mega-subcard">
                          <span>{sub}</span>
                          <ChevronRight size={14} />
                        </a>
                      ))}
                    </div>
                  )}
                  {category && (
                    <div className="gm-hero-actions">
                      <a href="#catalog" className="gm-btn gm-btn-solid">
                        {t('Explore courses & tests', 'बैच और टेस्ट देखें')}
                        <ArrowRight size={17} />
                      </a>
                    </div>
                  )}
                </div>
                <div className="gm-overview-art" aria-hidden="true">
                  <div className="gm-mosaic-3">
                    <i className="m1" />
                    <i className="m2" />
                    <i className="m3" />
                  </div>
                  <ExamArt id={item?.exam || category?.id || (section === 'library' ? 'library' : 'all')} />
                </div>
              </motion.div>
            </section>
          )}
          <Stack site={site} home={home}>
            {home && (
              <section data-block="Highlights" className="gm-proof-strip" aria-label="Platform highlights">
                <div className="gm-proof-cell">
                  <strong>{exams.length}</strong>
                  <span>{copy('highlights0')}</span>
                </div>
                <div className="gm-proof-cell">
                  <strong>{exams.reduce((sum, e) => sum + (e.subExams?.length || 0), 0)}</strong>
                  <span>{copy('highlights1')}</span>
                </div>
                <div className="gm-proof-cell">
                  <strong>CBT</strong>
                  <span>{copy('highlights2')}</span>
                </div>
                <div className="gm-proof-cell">
                  <strong>24×7</strong>
                  <span>{copy('highlights3')}</span>
                </div>
              </section>
            )}
            {home &&
              (() => {
                const catalogContext =
                  'Available PaperOne batches: ' +
                  courses
                    .map(
                      (b) =>
                        `${b.title} (${b.exam.toUpperCase()}, ${b.free ? 'Free' : '₹' + b.price}, ${b.language})`,
                    )
                    .join('; ') +
                  '. PaperOne Pass plans: Free (₹0, 5 OneAI doubts/day), Pass Pro (₹199/mo or ₹999/yr, 50 OneAI/day, all cohort Pro tests), Pass Pro Max (₹399/mo or ₹1,999/yr, OneAI Unlimited across all 7 exams). Give a short, clear recommendation for the student: '
                const quickPrompts = [
                  [
                    copy('oneai0'),
                    'I am preparing for JEE. Which PaperOne batch and Pass plan should I pick and why?',
                  ],
                  [
                    copy('oneai1'),
                    'I am preparing for NEET 2027 (NCERT focus). Which PaperOne batch and test plan fits me best?',
                  ],
                  [
                    copy('oneai2'),
                    'I am confused between SSC CGL and Banking exams. Help me pick the right track and PaperOne batch.',
                  ],
                  [
                    copy('oneai3'),
                    'Compare PaperOne Free, Pass Pro, and Pass Pro Max (OneAI Unlimited) and tell me who should pick each.',
                  ],
                ]
                return (
                  <form
                    data-block="OneAI"
                    className="gm-oneai-bar"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const q =
                        aiPrompt.trim() ||
                        'Which PaperOne batch should I join? Ask me my exam and class if needed.'
                      openOneAi(catalogContext + q)
                    }}
                  >
                    <div className="gm-oneai-bar-head">
                      <img src="/oneai.png" alt="" width="20" height="20" />
                      <span>{copy('oneai4')}</span>
                    </div>
                    <h3 className="gm-oneai-title">{copy('oneai5')}</h3>
                    <p className="gm-oneai-sub">{copy('oneai6')}</p>
                    <div className="gm-oneai-bar-row">
                      <input
                        type="text"
                        aria-label="Ask OneAI which batch fits you"
                        placeholder={copy('oneai7')}
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                      />
                      <button type="submit" className="gm-btn gm-btn-solid">
                        {copy('oneai8')} <ArrowRight size={15} />
                      </button>
                    </div>
                    <div className="gm-advisor-chips">
                      {quickPrompts.map(([label, q]) => (
                        <button
                          key={label}
                          type="button"
                          className="gm-advisor-chip"
                          onClick={() => openOneAi(catalogContext + (label || q))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </form>
                )
              })()}
            {home && visible('shortcuts') && (
              <section data-block="Shortcuts" className="gm-shortcuts" aria-label="Study shortcuts">
                {(site?.order || defaultOrder).slice(0, defaultShortcutCount).map((index) => {
                  const { Icon, title, sub, href, action } = shortcuts[index]
                  const contents = (
                    <>
                      <span className="gm-shortcut-icon">
                        <Icon size={22} strokeWidth={1.7} />
                      </span>
                      <span>
                        <strong>{title}</strong>
                        <small>{sub}</small>
                      </span>
                      <ChevronRight size={16} className="gm-shortcut-arrow" />
                    </>
                  )
                  return href ? (
                    <a key={index} href={href}>
                      {contents}
                    </a>
                  ) : (
                    <button key={index} onClick={action}>
                      {contents}
                    </button>
                  )
                })}
              </section>
            )}
            {(home || (section === 'exams' && !id)) && (
              <section id="exams" data-block="Exams" className="gm-section">
                <div className="gm-band-head">
                  <div>
                    <h2>{copy('examTitle')}</h2>
                    <p className="gm-lead">{copy('examLead')}</p>
                  </div>
                  <div className="gm-mosaic-3" aria-hidden="true">
                    <i className="m1" />
                    <i className="m2" />
                    <i className="m3" />
                  </div>
                </div>
                <div className="gm-products-grid">
                  {exams.map((e) => (
                    <a key={e.id} href={examLink(e.id)} className="gm-product-item">
                      <div className="gm-product-top">
                        <div className="gm-product-heading">
                          <strong>{e.short}</strong>
                        </div>
                        <span className="gm-product-icon" aria-hidden="true">
                          <ExamArt id={e.id} iconSize={24} />
                        </span>
                      </div>
                      <div className="gm-product-foot">
                        <span className="gm-inline-link">
                          {copy('examAction')} <ChevronRight size={15} />
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}
            {home && (
              <section data-block="Benefits" className="gm-section gm-why-split">
                <div className="gm-why-visual" aria-hidden="true">
                  <div className="gm-why-frame">
                    <img src={site?.benefitsImage || '/students.webp'} alt="" width="1402" height="1122" />
                  </div>
                  <div className="gm-mosaic-3 gm-why-corner">
                    <i className="m1" />
                    <i className="m2" />
                    <i className="m3" />
                  </div>
                </div>
                <div className="gm-why-copy">
                  <h2>{copy('benefits0')}</h2>
                  <div className="gm-why-list">
                    <div className="gm-why-item">
                      <h3>{copy('benefits1')}</h3>
                      <p>{copy('benefits2')}</p>
                    </div>
                    <div className="gm-why-item">
                      <h3>{copy('benefits3')}</h3>
                      <p>{copy('benefits4')}</p>
                    </div>
                    <div className="gm-why-item">
                      <h3>{copy('benefits5')}</h3>
                      <p>{copy('benefits6')}</p>
                    </div>
                  </div>
                </div>
              </section>
            )}
            {item && <Outline key={item.id} item={item} hi={hi} />}
            {(home || section === 'library' || section === 'practice') &&
              ((site?.resources?.length || 0) > 0 || preview?.group === 'Folders') && (
                <div data-block="Folders">
                  <Shelf
                    rows={site?.resources || []}
                    hi={hi}
                    title={copy('folderHeading')}
                    lead={copy('folderLead')}
                    preview={!!preview}
                    locationId={preview?.folder}
                    catalog={Object.fromEntries([
                      ...courses.map((b) => ['batch:' + b.id, study('batches', b.exam, b.id)]),
                      ...papers.map((p) => ['test:' + p.id, study('tests', p.exam, p.id)]),
                    ])}
                  />
                </div>
              )}
            {(copy('announcement') || notice || preview?.group === 'Notice') && home && (
              <aside data-block="Notice">
                <Megaphone size={19} />
                {copy('announcement') || notice || 'Add your announcement here'}
              </aside>
            )}
            {cards
              .filter((c) => !exam || !c.exam || c.exam === exam)
              .map((c) => (
                <article data-block="Cards" key={c.id} className="promo">
                  <h3>{c.title}</h3>
                  {c.body && <p>{c.body}</p>}
                  {c.action && (
                    <a href={study(c.action, c.exam || exam, c.target)}>
                      {c.button || t('Open', 'खोलें')} <ArrowRight size={17} />
                    </a>
                  )}
                </article>
              ))}
            {(section === 'library' || section === 'practice') && (
              <LibraryHub
                copy={copy}
                hi={hi}
                exams={exams}
                papers={papers}
                testLink={testLink}
                onOpenOneAi={openOneAi}
              />
            )}
            {section !== 'library' && section !== 'practice' && (!id || section === 'exams') && (
              <section id="catalog" data-block="Catalog" className="gm-section">
                <div className="gm-band-head gm-catalog-head">
                  <div>
                    {home || section === 'exams' ? (
                      <h2>
                        {activeSubExam ? activeSubExam + ' · ' : exam ? name(exam) + ' · ' : ''}
                        {tests ? series : copy('batchTitle')}
                      </h2>
                    ) : (
                      <p className="result-count" role="status" style={{ margin: 0 }}>
                        {results.length} {t(results.length === 1 ? 'result' : 'results', 'परिणाम')}
                      </p>
                    )}
                  </div>
                  <div className="gm-toggle">
                    {[batches, series].map((s, i) => (
                      <button
                        key={i}
                        aria-pressed={tests === !!i}
                        onClick={() => {
                          switchView(!!i)
                          search('')
                          onlyFree(false)
                          pastPapers(false)
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                {!home && (
                  <div className="filter">
                    <label className="search">
                      <Search size={18} />
                      <input
                        type="search"
                        aria-label="Search catalog"
                        placeholder={
                          tests
                            ? t('Search tests or topics', 'टेस्ट या विषय खोजें')
                            : t('Search batches or chapters', 'बैच या अध्याय खोजें')
                        }
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    {signedIn && userExam ? (
                      <span className="picker" aria-label="Selected cohort" style={{ cursor: 'default' }}>
                        <SlidersHorizontal size={16} />
                        {name(userExam)}
                      </span>
                    ) : (
                      <label className="picker">
                        <SlidersHorizontal size={16} />
                        {exam ? name(exam) : all}
                        <ChevronDown size={16} />
                        <select
                          aria-label="Filter by exam"
                          value={exam}
                          onChange={(e) => {
                            select(e.target.value)
                            search('')
                            if (e.target.value && !courses.some((c) => c.exam === e.target.value))
                              switchView(true)
                          }}
                        >
                          <option value="">{all}</option>
                          {exams.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {tests && testSections.length > 0 && (
                      <label className="picker">
                        {catSection || t('All sections', 'सभी सेक्शन')}
                        <ChevronDown size={16} />
                        <select
                          aria-label="Filter by section"
                          value={catSection}
                          onChange={(e) => setCatSection(e.target.value)}
                        >
                          <option value="">{t('All sections', 'सभी सेक्शन')}</option>
                          {testSections.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                          {papers.some(
                            (p) => (!exam || p.exam === exam) && !(p.categorySection || p.seriesTitle),
                          ) && <option value="Other Tests">Other Tests</option>}
                        </select>
                      </label>
                    )}
                    <button className="filter-opt" aria-pressed={free} onClick={() => onlyFree(!free)}>
                      {t('Free only', 'केवल मुफ़्त')}
                    </button>
                    {tests && (
                      <button className="filter-opt" aria-pressed={pyq} onClick={() => pastPapers(!pyq)}>
                        {t('Previous years', 'पिछले वर्ष')}
                      </button>
                    )}
                  </div>
                )}
                {!home && !!suggestions.length && (
                  <div className="topic-row">
                    {suggestions.map((topic) => (
                      <button
                        key={topic}
                        aria-pressed={query === topic}
                        onClick={() => search(query === topic ? '' : topic)}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                )}
                {section === 'exams' && (
                  <p className="result-count" role="status">
                    {results.length} {t(results.length === 1 ? 'result' : 'results', 'परिणाम')}
                  </p>
                )}
                <div className="grid entries">
                  {(home ? results.slice(0, 4) : results).map((item) => {
                    const course = 'price' in item
                    const chapters = course ? new Set(item.lectures.map((l) => l.ch)).size : 0
                    const Icon = icons[item.exam] || BookOpen
                    const locked = !course && item.unlockAt && Date.parse(item.unlockAt) > Date.now()
                    return (
                      <a
                        key={item.id}
                        className={'entry ' + (course ? 'course' : 'test')}
                        href={course ? '/batches/' + encodeURIComponent(item.id) : testLink(item.id)}
                      >
                        {course ? (
                          <div className="cover">
                            <span>{name(item.exam)}</span>
                            <small>{item.language}</small>
                            <ExamArt id={item.exam} />
                          </div>
                        ) : (
                          <div className="testmeta">
                            <Icon size={20} />
                            {name(item.exam)}
                            <span>
                              {item.featured
                                ? t('Featured', 'खास')
                                : item.categorySection || item.tag || paperTypes[item.cat] || item.cat}
                            </span>
                          </div>
                        )}
                        <h3>{item.title}</h3>
                        {course ? (
                          <>
                            <p>{item.sub}</p>
                            <div className="timing">
                              <MonitorPlay size={16} />
                              {item.lectures.length}{' '}
                              {t(item.lectures.length === 1 ? 'class' : 'classes', 'क्लास')}
                              <BookOpen size={16} />
                              {chapters} {t(chapters === 1 ? 'chapter' : 'chapters', 'अध्याय')}
                            </div>
                            <div className="timing">
                              <Layers size={16} />
                              {item.tags.join(' · ')}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="timing">
                              <Files size={16} />
                              {item.count} {t(item.count === 1 ? 'question' : 'questions', 'प्रश्न')}
                              <Clock3 size={16} />
                              {item.mins} {t('min', 'मिनट')}
                              {item.template && item.template !== 'Standard' ? ` · ${item.template}` : ''}
                            </div>
                            {(item.language || item.diff) && (
                              <p className="description">
                                {[
                                  item.diff,
                                  item.language,
                                  item.mode && item.mode !== 'ONLINE' ? item.mode : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                            {!!item.topics.length && (
                              <p className="description">{item.topics.slice(0, 4).join(' · ')}</p>
                            )}
                            {item.description && <p className="description">{item.description}</p>}
                          </>
                        )}
                        <div className="entryfoot">
                          {course
                            ? item.free
                              ? t('Free', 'मुफ़्त')
                              : '₹' + item.price.toLocaleString('en-IN')
                            : locked
                              ? t('Scheduled', 'जल्द उपलब्ध')
                              : item.isPro
                                ? 'Pro'
                                : t('Free', 'मुफ़्त')}
                          <strong>
                            {course ? copy('viewCourse') : copy('viewPaper')}
                            <ArrowRight size={16} />
                          </strong>
                        </div>
                      </a>
                    )
                  })}
                </div>
                {home && (
                  <div className="gm-catalog-foot">
                    <a className="gm-btn gm-btn-outline" href={tests ? '/test-series' : '/batches'}>
                      {tests ? copy('allSeries') : copy('allBatches')} <ArrowRight size={15} />
                    </a>
                    <a className="gm-btn gm-btn-solid" href="/study/tests?exam=jee&test=test-jee-live">
                      {copy('mockAction')} <ArrowRight size={15} />
                    </a>
                  </div>
                )}
                {!results.length && (
                  <div className="empty" role="status">
                    <p>{t('No matches for this selection.', 'कोई परिणाम नहीं मिला।')}</p>
                    <button className="secondary" onClick={() => show('', tests)}>
                      {t('Clear filters', 'फ़िल्टर हटाएँ')}
                    </button>
                  </div>
                )}
              </section>
            )}
            {home && (
              <section id="pass" data-block="Plans" className="gm-section gm-pass-section">
                <div className="gm-band-head gm-catalog-head">
                  <div>
                    <span className="gm-pass-eyebrow">{copy('extra0')}</span>
                    <h2>{copy('plans0')}</h2>
                    <p className="gm-lead">{copy('plans1')}</p>
                  </div>
                  <div className="gm-toggle" role="group" aria-label="Billing cycle">
                    <button
                      type="button"
                      aria-pressed={homeBilling === 'monthly'}
                      onClick={() => setHomeBilling('monthly')}
                    >
                      {copy('plans2')}
                    </button>
                    <button
                      type="button"
                      aria-pressed={homeBilling === 'yearly'}
                      onClick={() => setHomeBilling('yearly')}
                    >
                      {copy('plans3')}
                    </button>
                  </div>
                </div>
                <div className="gm-pass-grid">
                  <div className="gm-pass-card">
                    <div className="gm-pass-top">
                      <span>{copy('extra1')}</span>
                      <span className="gm-pass-badge">{copy('plans4')}</span>
                    </div>
                    <div className="gm-pass-price">₹0</div>
                    <p className="gm-pass-note">{copy('plans5')}</p>
                    <ul>
                      <li>✓ {copy('plans6')}</li>
                      <li>✓ {copy('plans7')}</li>
                      <li>
                        ✓ <strong>OneAI</strong> · {copy('plans8')}
                      </li>
                      <li>✓ {copy('plans9')}</li>
                    </ul>
                    <a className="gm-btn gm-btn-outline" href={study(signedIn ? 'home' : 'account')}>
                      {copy('plans10')} <ArrowRight size={15} />
                    </a>
                  </div>
                  <div className="gm-pass-card is-featured">
                    <div className="gm-pass-top">
                      <span>{copy('extra2')}</span>
                      <span className="gm-pass-badge">{copy('plans11')}</span>
                    </div>
                    <div className="gm-pass-price">
                      {homeBilling === 'yearly' ? '₹999' : '₹199'}
                      <small>{homeBilling === 'yearly' ? copy('plans12') : copy('plans13')}</small>
                    </div>
                    <p className="gm-pass-note">
                      {homeBilling === 'yearly' ? copy('plans14') : copy('plans15')}
                    </p>
                    <ul>
                      <li>✓ {copy('plans16')}</li>
                      <li>✓ {copy('plans17')}</li>
                      <li>✓ {copy('plans18')}</li>
                      <li>
                        ✓ <strong>OneAI</strong> · {copy('plans19')}
                      </li>
                    </ul>
                    <a className="gm-btn gm-btn-solid" href={study(signedIn ? 'home' : 'account')}>
                      {copy('plans20')} <ArrowRight size={15} />
                    </a>
                  </div>
                  <div className="gm-pass-card is-max">
                    <div className="gm-pass-top">
                      <span>{copy('extra3')}</span>
                      <span className="gm-pass-badge">{copy('extra4')}</span>
                    </div>
                    <div className="gm-pass-price">
                      {homeBilling === 'yearly' ? '₹1,999' : '₹399'}
                      <small>{homeBilling === 'yearly' ? copy('plans21') : copy('plans22')}</small>
                    </div>
                    <p className="gm-pass-note">
                      {homeBilling === 'yearly' ? copy('plans23') : copy('plans24')}
                    </p>
                    <ul>
                      <li>
                        ✓ <strong>{copy('plans25')}</strong> · {copy('plans26')}
                      </li>
                      <li>✓ {copy('plans27')}</li>
                      <li>✓ {copy('plans28')}</li>
                      <li>✓ {copy('plans29')}</li>
                    </ul>
                    <a className="gm-btn gm-pass-max-cta" href={study(signedIn ? 'home' : 'account')}>
                      {copy('plans30')} <ArrowRight size={15} />
                    </a>
                  </div>
                </div>
              </section>
            )}
            {visible('practice') && section !== 'library' && section !== 'practice' && (
              <section data-block="Practice" className="gm-closing-cta">
                <div className="gm-closing-grid">
                  <div className="gm-closing-lead">
                    <h2>{copy('practice')}</h2>
                    <p>{copy('practiceText')}</p>
                  </div>
                  <div className="gm-closing-col">
                    <span className="gm-closing-icon" aria-hidden="true">
                      <PenLine size={24} strokeWidth={1.6} />
                    </span>
                    <hr />
                    <h3>{copy('daily')}</h3>
                    <p>{copy('practice0')}</p>
                    <a className="gm-btn gm-btn-outline" href="/library">
                      {copy('practice1')} <ArrowRight size={15} />
                    </a>
                  </div>
                  <div className="gm-closing-col">
                    <span className="gm-closing-icon" aria-hidden="true">
                      <img src="/oneai.png" width="24" height="24" alt="" />
                    </span>
                    <hr />
                    <h3>{copy('ai')}</h3>
                    <p>{copy('practice2')}</p>
                    <button type="button" className="gm-btn gm-btn-outline" onClick={openOneAi}>
                      {copy('practice3')} <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
              </section>
            )}
            {visible('faq') && faq.length > 0 && (
              <section data-block="FAQ" className="gm-section gm-faq">
                <div className="gm-band-head">
                  <h2>{copy('faqHeading')}</h2>
                  <div className="gm-mosaic-3" aria-hidden="true">
                    <i className="m1" />
                    <i className="m2" />
                    <i className="m3" />
                  </div>
                </div>
                <div className="gm-faq-list">
                  {faq.map(([q, a], i) => (
                    <details key={i}>
                      <summary>
                        {q}
                        <Plus size={19} />
                      </summary>
                      <p>{a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </Stack>
        </main>
        <footer data-block="Footer" className="gm-footer">
          <div className="gm-wrap gm-foot-upper">
            <div className="gm-foot-brand">
              <Brand />
              {site?.[locale]?.navNotes && <a className="po-footer-library" href="/library">{copy('navNotes')}</a>}
            </div>
            <div className="gm-foot-cols">
              <div>
                <strong>{all}</strong>
                {exams.map((e) => (
                  <a key={e.id} href={examLink(e.id)}>
                    {e.short}
                  </a>
                ))}
              </div>
              <div>
                <strong>{copy('learn')}</strong>
                <a href="/batches">{site?.[locale]?.navBatches || batches}</a>
                <a href="/test-series">{site?.[locale]?.navTests || series}</a>
                <a href="/free-tests">{copy('freeTests')}</a>
                <a href="/previous-papers">{copy('previous')}</a>
              </div>
              <div>
                <strong>{copy('footer0')}</strong>
                <a href="/library">{copy('footer1')}</a>
                <a href="/library?tab=cards">{copy('footer2')}</a>
                <a href="/library?tab=doubts">{copy('footer3')}</a>
                <button type="button" onClick={openOneAi} className="gm-foot-btn">
                  OneAI
                </button>
              </div>
            </div>
          </div>
          <div className="gm-wrap gm-foot-legal">
            <div>
              <a href="/privacy">{copy('privacy')}</a>
              <a href="/delete-account">Delete account</a>
              <a href="/terms">Terms</a>
              {!signedIn && site?.[locale]?.navRegister && <a href="/study/account?mode=register">{copy('navRegister')}</a>}
              <span>|</span>
              <a href={study(signedIn ? 'home' : 'account', exam)}>{signedIn ? learning : copy('login')}</a>
            </div>
            <span>{copy('extra5')}</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}

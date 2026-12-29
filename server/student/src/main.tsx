import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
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
import { Students } from './Students'
import { Illustration } from './Illustration'
import { get, put, cached, sync, catalog, study, type Exam } from './catalog'

const icons: Record<string, typeof Atom> = {
  jee: Atom,
  neet: Stethoscope,
  ssc: Landmark,
  upsc: GraduationCap,
  banking: Building2,
  railway: TrainFront,
}
const artIds = ['jee', 'neet', 'ssc', 'upsc', 'banking', 'railway']
function ExamArt({ id }: { id: string }) {
  const idx = artIds.indexOf(id)
  if (idx < 0)
    return (
      <span className="art fallback" aria-hidden="true">
        <GraduationCap size={50} />
      </span>
    )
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
    <a href="/" className="brand">
      <img src="/paperone.png" alt="" width="38" height="38" />
      PaperOne
    </a>
  )
}
function App() {
  const [data, update] = useState(cached)
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    function checkAccount() {
      fetch('/api/student/sync', {
        method: 'POST',
        headers: { 'x-paperone': 'web', 'content-type': 'application/json' },
        body: '{"profileOnly":true}',
        cache: 'no-store',
      })
        .then(async (r) => setSignedIn(r.ok && !!(await r.json()).user))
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
  const [exam, select] = useState('')
  const [tests, switchView] = useState(false)
  const [query, search] = useState('')
  const [menu, setMenu] = useState(false)
  const [hi, hindi] = useState(get('softprep_lang') === 'hi')
  const t = (en: string, hn: string) => (hi ? hn : en)
  const [dark, setDark] = useState(() => {
    const mode = get('softprep_theme_mode', 'system')
    return mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  })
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
    return () => {
      controller.abort()
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])
  const { exams, courses, papers, notice, cards, tabs } = catalog(data)
  const name = (id: string) => exams.find((e) => e.id === id)?.short || id.toUpperCase()
  const label = (id: string, fallback: string) => tabs.find((tab) => tab.id === id)?.label || fallback
  const batches = label('batches', t('Batches', 'बैच'))
  const series = label('tests', t('Test series', 'टेस्ट सीरीज़'))
  const paperTypes: Record<string, string> = {
    full: t('Full test', 'पूरा टेस्ट'),
    pyq: t('Previous paper', 'पिछला पेपर'),
    live: t('Live test', 'लाइव टेस्ट'),
    sectional: t('Section test', 'सेक्शन टेस्ट'),
  }
  const notes = t('Study material', 'स्टडी मटेरियल')
  const all = t('All exams', 'सभी परीक्षाएँ')
  const learning = t('My learning', 'मेरी पढ़ाई')
  const [mega, expand] = useState(false)
  const [free, onlyFree] = useState(false)
  const [pyq, pastPapers] = useState(false)
  const [examSearch, findExam] = useState('')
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
      if (!(e.target as HTMLElement).closest('header')) close()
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
    select(id)
    switchView(isTest)
    search('')
    onlyFree(mode === 'free')
    pastPapers(mode === 'pyq')
    jump('catalog')
  }
  const pick = (id: string) => show(id, !!id && !courses.some((b) => b.exam === id))
  const matches = (id: string, ...words: string[]) =>
    (!exam || id === exam) &&
    [id, name(id), ...words].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const results = tests
    ? papers.filter(
        (p) =>
          matches(p.exam, p.title, p.tag || '', p.cat, ...p.topics) && (!free || !p.isPro) && (!pyq || p.cat === 'pyq'),
      )
    : courses.filter((c) => matches(c.exam, c.title, c.sub, c.faculty, ...c.tags, ...c.lectures.flatMap((l) => [l.ch, l.title])) && (!free || c.free))
  const suggestions = [...new Set(
    tests
      ? papers.filter((p) => (!exam || p.exam === exam) && (!free || !p.isPro) && (!pyq || p.cat === 'pyq'))
          .flatMap((p) => p.topics)
      : courses.filter((c) => (!exam || c.exam === exam) && (!free || c.free))
          .flatMap((c) => c.lectures.map((l) => l.ch)),
  )].slice(0, 6)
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
    expand(!mega)
    setMenu(false)
    findExam('')
  }
  const links = (
    <>
      <button onClick={() => show('', false)}>{batches}</button>
      <button onClick={() => show('', true)}>{series}</button>
      <a href={study('library', exam)}>{notes}</a>
      <a className="ai-link" href={study('oneai', exam)}>
        <img src="/oneai.png" width="20" height="20" alt="" /> OneAI
      </a>
    </>
  )
  const faq = [
    [
      t('How do I start studying for free?', 'मुफ़्त में तैयारी कैसे शुरू करूँ?'),
      t(
        'Choose your exam and select Free only in the catalog. You can also open the study library without buying a batch.',
        'अपनी परीक्षा चुनें और केवल मुफ़्त चुनें। आप बिना बैच खरीदे भी लाइब्रेरी खोल सकते हैं।',
      ),
    ],
    [
      t('Can I use the same account on mobile and web?', 'क्या मोबाइल और वेबसाइट पर एक ही अकाउंट चलेगा?'),
      t(
        'Yes. Sign in with the same email and password before studying. Your submitted tests, completed lectures, bookmarks and daily tasks sync when you are online. Finish an active test on the device where you started it.',
        'हाँ। पढ़ाई शुरू करने से पहले एक ही ईमेल और पासवर्ड से लॉगिन करें। टेस्ट रिपोर्ट, लेक्चर, बुकमार्क और दैनिक काम ऑनलाइन सिंक होंगे। चालू टेस्ट उसी डिवाइस पर पूरा करें।',
      ),
    ],
    [
      t('Where can I find past papers and solutions?', 'पिछले साल के पेपर और हल कहाँ मिलेंगे?'),
      t(
        'Under Test series, select Previous years. Open a paper to check its duration and marking scheme. Submit the test to see your results and solutions.',
        'टेस्ट सीरीज़ में पिछले वर्ष चुनें। पेपर खोलकर समय और अंक योजना देखें। टेस्ट जमा करने के बाद परिणाम और हल मिलेंगे।',
      ),
    ],
    [
      t('How do I open a paid batch I already bought?', 'खरीदा हुआ बैच कैसे खोलूँ?'),
      t(
        'Open the batch and choose Restore purchase. Use the email and purchase password from checkout. This checks the existing order without charging you again.',
        'बैच खोलें और Restore purchase चुनें। खरीदते समय इस्तेमाल किया ईमेल और खरीद पासवर्ड डालें। दोबारा भुगतान नहीं करना होगा।',
      ),
    ],
  ]
  const shortcuts = [
    {
      Icon: MonitorPlay,
      title: t('Online batches', 'ऑनलाइन बैच'),
      sub: t('Subject-wise lectures', 'विषयवार लेक्चर'),
      action: () => show('', false),
    },
    {
      Icon: ClipboardList,
      title: t('Mock tests', 'मॉक टेस्ट'),
      sub: t('Timed exam practice', 'समयबद्ध अभ्यास'),
      action: () => show('', true),
    },
    {
      Icon: Files,
      title: t('Previous papers', 'पिछले पेपर'),
      sub: t('PYQs with solutions', 'हल सहित प्रश्न'),
      action: () => show('', true, 'pyq'),
    },
    {
      Icon: LibraryBig,
      title: notes,
      sub: t('Notes & revision PDFs', 'नोट्स और PDF'),
      href: study('library', exam),
    },
  ]
  return (
    <div
      className={dark ? 'page dark' : 'page'}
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
      <header>
        <div className="wrap top">
          <Brand />
          <button
            className="all-exams secondary"
            id="exam-menu"
            aria-expanded={mega}
            aria-controls="exam-select"
            onClick={toggleExams}
          >
            {all}
            <ChevronDown size={16} />
          </button>
          <nav aria-label="Main">{links}</nav>
          <div className="tools">
            <button className="lang" onClick={changeLang}>
              <Languages size={18} />
              {t('हिंदी', 'EN')}
            </button>
            <button
              className="circle"
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              onClick={() => {
                setDark(!dark)
                put('softprep_theme_mode', dark ? 'light' : 'dark')
              }}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <a className="primary" href={study(signedIn ? 'home' : 'account', exam)}>
              {signedIn ? (
                learning
              ) : (
                <>
                  {t('Login', 'लॉगिन')}
                  <span className="register">{t(' / Register', ' / रजिस्टर')}</span>
                </>
              )}
            </a>
            <button
              className="circle mobile"
              id="nav-menu"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => {
                setMenu(!menu)
                expand(false)
              }}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="drawer wrap">
            <button onClick={toggleExams}>{all}</button>
            {links}
            <a href={study('profile', exam)}>{t('Profile', 'प्रोफ़ाइल')}</a>
            <button onClick={changeLang}>
              <Languages size={18} />
              {t('हिंदी', 'English')}
            </button>
          </nav>
        )}
        {mega && (
          <div className="mega wrap" id="exam-select">
            <label className="search">
              <Search size={19} />
              <input
                autoFocus
                type="search"
                aria-label="Search exams"
                placeholder={t('Find your exam, e.g. SSC CGL', 'परीक्षा खोजें, जैसे SSC CGL')}
                value={examSearch}
                onChange={(e) => findExam(e.target.value)}
              />
            </label>
            <div className="grid">
              {categories.map((e) => (
                <button key={e.id} onClick={() => pick(e.id)}>
                  <ExamArt id={e.id} />
                  <span>
                    <strong>{e.name}</strong>
                    <small>{examSummary(e)}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            {!categories.length && (
              <p role="status">
                {t('No matching exam. Try a different name.', 'परीक्षा नहीं मिली। कोई और नाम खोजें।')}
              </p>
            )}
          </div>
        )}
      </header>
      <main>
        {offline && <p role="status">{t('Offline · Showing saved content', 'ऑफ़लाइन · सेव किया गया कंटेंट')}</p>}
        <section className="hero">
          <div className="wrap hero-in">
            <div className="intro">
              <h1>
                {t('Your exam prep,', 'हर परीक्षा की तैयारी,')}
                <br />
                {t('made ', 'अब और ')}
                <span>
                  {t('simple.', 'आसान।')}
                  <svg viewBox="0 0 250 18" preserveAspectRatio="none" aria-hidden="true">
                    <path
                      d="M3 14Q95 -1 246 8Q155 4 41 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
              <p>
                {t(
                  'Prepare for JEE, NEET and government exams with online classes, mock tests and study notes.',
                  'JEE, NEET और सरकारी परीक्षाओं की तैयारी करें ऑनलाइन क्लास, मॉक टेस्ट और नोट्स के साथ।',
                )}
              </p>
              <div className="actions">
                <button className="primary" onClick={() => jump('exams')}>
                  {t('Explore exams', 'परीक्षाएँ देखें')} <ArrowRight size={19} />
                </button>
                <button className="secondary" onClick={() => show('', true, 'free')}>
                  <ClipboardList size={18} />
                  {t('Free mock tests', 'मुफ़्त मॉक टेस्ट')}
                </button>
              </div>
            </div>
            <Students />
          </div>
        </section>
        <div className="wrap">
          <section className="shortcuts" aria-label="Study shortcuts">
            {shortcuts.map(({ Icon, title, sub, href, action }) => {
              const contents = (
                <>
                  <span className="shortcut-icon">
                    <Icon size={27} strokeWidth={1.75} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{sub}</small>
                  </span>
                </>
              )
              return href ? (
                <a key={title} href={href}>
                  {contents}
                </a>
              ) : (
                <button key={title} onClick={action}>
                  {contents}
                </button>
              )
            })}
          </section>
          <section id="exams">
            <h2>{t('Choose your exam', 'अपनी परीक्षा चुनें')}</h2>
            <p className="lead">
              {t(
                'Find batches, mock tests and practice papers for your goal.',
                'अपनी परीक्षा के लिए बैच, मॉक टेस्ट और अभ्यास पेपर देखें।',
              )}
            </p>
            <div className="grid examlist">
              {exams.map((e) => {
                const summary = examSummary(e, 4)
                return (
                  <button key={e.id} aria-pressed={exam === e.id} onClick={() => pick(e.id)}>
                    <span>
                      <strong>{e.short}</strong>
                      <small>{summary}</small>
                      <span className="forward">
                        {t('Explore', 'देखें')}
                        <ArrowRight size={16} />
                      </span>
                    </span>
                    <ExamArt id={e.id} />
                  </button>
                )
              })}
            </div>
          </section>
          {notice && (
            <aside>
              <Megaphone size={19} />
              {notice}
            </aside>
          )}
          {cards
            .filter((c) => !exam || !c.exam || c.exam === exam)
            .map((c) => (
              <article key={c.id} className="promo">
                <h3>{c.title}</h3>
                {c.body && <p>{c.body}</p>}
                {c.action && (
                  <a href={study(c.action, c.exam || exam, c.target)}>
                    {c.button || t('Open', 'खोलें')} <ArrowRight size={17} />
                  </a>
                )}
              </article>
            ))}
          <section id="catalog">
            <div className="bar">
              <h2>
                {exam ? name(exam) + ' · ' : ''}
                {tests ? series : t('Explore batches', 'बैच देखें')}
              </h2>
              <div className="toggle">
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
            <div className="filter">
              <label className="search">
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search catalog"
                  placeholder={
                    tests ? t('Search tests or topics', 'टेस्ट या विषय खोजें') : t('Search batches or chapters', 'बैच या अध्याय खोजें')
                  }
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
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
                    if (e.target.value && !courses.some((c) => c.exam === e.target.value)) switchView(true)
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
              <button className="filter-opt" aria-pressed={free} onClick={() => onlyFree(!free)}>
                {t('Free only', 'केवल मुफ़्त')}
              </button>
              {tests && (
                <button className="filter-opt" aria-pressed={pyq} onClick={() => pastPapers(!pyq)}>
                  {t('Previous years', 'पिछले वर्ष')}
                </button>
              )}
            </div>
            {!!suggestions.length && (
              <div className="topic-row">
                {suggestions.map((topic) => (
                  <button key={topic} aria-pressed={query === topic}
                    onClick={() => search(query === topic ? '' : topic)}>
                    {topic}
                  </button>
                ))}
              </div>
            )}
            <p className="result-count" role="status">
              {results.length} {t(results.length === 1 ? 'result' : 'results', 'परिणाम')}
            </p>
            <div className="grid entries">
              {results.map((item) => {
                const course = 'price' in item
                const chapters = course ? new Set(item.lectures.map((l) => l.ch)).size : 0
                const Icon = icons[item.exam] || BookOpen
                const locked = !course && item.unlockAt && Date.parse(item.unlockAt) > Date.now()
                return (
                  <a
                    key={item.id}
                    className={'entry ' + (course ? 'course' : 'test')}
                    href={study(course ? 'batches' : 'tests', item.exam, item.id)}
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
                            : item.tag || paperTypes[item.cat] || item.cat}
                        </span>
                      </div>
                    )}
                    <h3>{item.title}</h3>
                    {course ? (
                      <>
                        <p>{item.sub}</p>
                        <div className="timing">
                          <MonitorPlay size={16} />
                          {item.lectures.length} {t(item.lectures.length === 1 ? 'class' : 'classes', 'क्लास')}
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
                        </div>
                        {!!item.topics.length && <p className="description">{item.topics.slice(0, 4).join(' · ')}</p>}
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
                        {course ? t('View batch', 'बैच देखें') : t('View test', 'टेस्ट देखें')}
                        <ArrowRight size={16} />
                      </strong>
                    </div>
                  </a>
                )
              })}
            </div>
            {!results.length && (
              <div className="empty" role="status">
                <p>{t('No matches for this selection.', 'कोई परिणाम नहीं मिला।')}</p>
                <button className="secondary" onClick={() => show('', tests)}>
                  {t('Clear filters', 'फ़िल्टर हटाएँ')}
                </button>
              </div>
            )}
          </section>
          <section className="practice">
            <div>
              <h2>{t('Practise at your own pace', 'अपनी गति से अभ्यास करें')}</h2>
              <p>
                {t(
                  'Review flashcards, revisit mistakes from your tests and ask OneAI for a step-by-step explanation.',
                  'फ़्लैशकार्ड पढ़ें, अपनी गलतियाँ समझें और OneAI से सवालों का हल पूछें।',
                )}
              </p>
              <div className="actions">
                <a className="primary" href={study('practice', exam)}>
                  <PenLine size={17} />
                  {t('Daily practice', 'दैनिक अभ्यास')}
                </a>
                <a className="secondary" href={study('oneai', exam)}>
                  {t('Ask OneAI', 'OneAI से पूछें')}
                  <ArrowUpRight size={17} />
                </a>
              </div>
            </div>
            <Illustration />
          </section>
          <section className="faq">
            <h2>{t('Frequently asked questions', 'अक्सर पूछे जाने वाले सवाल')}</h2>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={20} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <footer>
        <div className="wrap footgrid">
          <div>
            <Brand />
            <a href="/privacy">{t('Privacy policy', 'गोपनीयता नीति')}</a>
            <a href={study(signedIn ? 'home' : 'account', exam)}>
              {signedIn ? learning : t('Student login', 'स्टूडेंट लॉगिन')}
              <ArrowUpRight size={16} />
            </a>
          </div>
          <div>
            <strong>{all}</strong>
            {exams.map((e) => (
              <button key={e.id} onClick={() => pick(e.id)}>
                {e.short}
              </button>
            ))}
          </div>
          <div>
            <strong>{t('Learn', 'पढ़ाई')}</strong>
            {links}
          </div>
          <div>
            <strong>{t('Practice', 'अभ्यास')}</strong>
            <button onClick={() => show('', true, 'free')}>{t('Free mock tests', 'मुफ़्त मॉक टेस्ट')}</button>
            <button onClick={() => show('', true, 'pyq')}>{t('Previous papers', 'पिछले पेपर')}</button>
            <a href={study('practice', exam)}>{t('Daily practice', 'दैनिक अभ्यास')}</a>
            <a href={study('doubts', exam)}>{t('Ask a doubt', 'सवाल पूछें')}</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

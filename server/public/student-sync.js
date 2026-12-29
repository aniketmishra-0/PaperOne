// The browser session lives in an HttpOnly cookie. Never save bearer tokens or passwords here.
const student = (() => {
  let user = null,
    progress = {},
    pending = {},
    revision,
    timer,
    sending,
    status = 'Saved on this browser'
  const day = (date = new Date()) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-')
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('paperone-session') : null
  if (channel) channel.onmessage = () => location.reload()
  function scoped(key) {
    return user &&
      /^softprep_(cohort|mistakes|saved_mock|done_|last_|playback_|tasks_|note_|dpp_|enrolled_)/.test(key)
      ? 'po.' + user.id + '.' + key
      : key
  }
  function message(value) {
    status = value
    const label = document.querySelector('#student-status')
    if (label) label.textContent = value
  }
  async function call(path, body = {}) {
    const response = await fetch('/api/student/' + path, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: { 'content-type': 'application/json', 'x-paperone': 'web' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) {
      const result = await response.json().catch(() => ({}))
      throw Object.assign(Error(result.error || 'Please try again later.'), { status: response.status })
    }
    return response.json()
  }
  function cache() {
    if (!user) return
    try {
      localStorage.setItem('po.pending.' + user.id, JSON.stringify(pending))
      sessionStorage.setItem('po.study.cache', JSON.stringify({ user, progress }))
    } catch {}
  }
  function set(key, value) {
    if (!user || progress[key] === value) return
    progress[key] = pending[key] = value
    const activity = 'day:' + day()
    if (key !== 'exam') progress[activity] = pending[activity] = true
    cache()
    message('Changes pending')
    if (!timer)
      timer = setTimeout(() => {
        timer = null
        sync()
      }, 500)
  }
  function canonical(test, res) {
    const index = (i) => test.order?.[i] ?? Number(i)
    const answers = {},
      numericAnswers = {},
      multiAnswers = {},
      questionSeconds = {}
    for (const [i, pick] of Object.entries(res.answers)) {
      if (pick == null) continue
      const target = Array.isArray(pick)
        ? multiAnswers
        : test.qs[i]?.type === 'numeric'
          ? numericAnswers
          : answers
      target[index(i)] = target === numericAnswers ? String(pick) : pick
    }
    for (const [i, n] of Object.entries(res.questionSeconds)) questionSeconds[index(i)] = n
    return {
      testId: test.id,
      testTitle: test.title,
      completedAt: new Date().toISOString(),
      score: res.score,
      totalMarks: res.total,
      correct: res.cor,
      incorrect: res.wrg,
      unanswered: res.skip,
      timeTakenSeconds: res.timeSec,
      violations: res.violations,
      answers,
      numericAnswers,
      multiAnswers,
      questionSeconds,
      mode: 'exam',
      negative: true,
      timed: true,
      sectionTimers: false,
      marked: Object.keys(res.marked)
        .filter((i) => res.marked[i])
        .map(index),
    }
  }
  function record(test, res) {
    if (!user) return
    const value = canonical(test, res)
    set('attempt:' + crypto.randomUUID(), value)
    sync()
  }
  function history() {
    return Object.keys(progress)
      .filter((k) => k.startsWith('attempt:'))
      .map((k) => progress[k])
      .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
  }
  function asResult(a) {
    const test = ALL_TESTS.find((t) => t.id === a.testId)
    if (!test) return null
    return {
      test,
      score: a.score,
      total: a.totalMarks,
      cor: a.correct,
      wrg: a.incorrect,
      skip: a.unanswered,
      violations: a.violations,
      timeSec: a.timeTakenSeconds,
      answers: { ...a.answers, ...a.numericAnswers, ...a.multiAnswers },
      marked: Object.fromEntries(a.marked.map((i) => [i, true])),
      questionSeconds: a.questionSeconds,
    }
  }
  function apply() {
    if (!user) return
    userName = user.name
    userEmail = user.email
    for (const [key, value] of Object.entries(progress)) {
      const [type, id] = key.split(':')
      if (['done', 'last', 'note', 'position', 'dpp'].includes(type)) {
        const prefix = type === 'position' ? 'playback' : type
        const localId = type === 'note' ? id.replace('n-', 'n') : id
        safeSet('softprep_' + prefix + '_' + localId, type === 'position' ? value * 100 : value)
      }
    }
    for (const b of BATCHES) {
      if (b.free) b.enrolled = true
      for (const lesson of b.lectures) lesson.done = progress['done:' + lesson.id] === true
    }
    for (const n of samples) n.saved = progress['note:' + n.id.replace('n', 'n-')] === true
    const latest = Object.create(null)
    for (const a of history()) {
      const result = asResult(a)
      if (result && !latest[a.testId]) latest[a.testId] = result
    }
    attempts = latest
  }
  async function restore() {
    let initial
    try {
      initial = await call('sync')
    } catch (e) {
      if (e.status || navigator.onLine) {
        sessionStorage.removeItem('po.study.cache')
        return
      }
      try {
        initial = JSON.parse(sessionStorage.getItem('po.study.cache'))
      } catch {}
    }
    if (!initial?.user) return
    user = initial.user
    revision = initial.revision
    try {
      pending = JSON.parse(localStorage.getItem('po.pending.' + user.id) || '{}')
    } catch {}
    progress = { ...initial.progress, ...pending }
    message(revision == null ? 'Offline · Sync pending' : 'Progress synced')
    cache()
    if (Object.keys(pending).length) await sync(false)
  }
  async function exchange(redraw) {
    const sent = { ...pending }
    try {
      const data = await call('sync', { userId: user.id, revision, changes: sent })
      for (const [k, v] of Object.entries(sent)) if (pending[k] === v) delete pending[k]
      revision = data.revision
      if (data.progress) progress = { ...data.progress, ...pending }
      cache()
      const more = Object.keys(pending).length > 0
      message(more ? 'Changes pending' : 'Progress synced')
      if (more && !timer)
        timer = setTimeout(() => {
          timer = null
          sync()
        }, 550)
      if (redraw && data.progress && !activeTest && !playerState && !preTest && !activeResult) {
        apply()
        if (
          progress.exam &&
          selectedExam !== progress.exam &&
          EXAMS.some((e) => e.id === progress.exam) &&
          !activeBatchId
        )
          chooseCohort(progress.exam, false)
        if (
          !document.querySelector('#modal-backdrop:not(.hidden)') &&
          !document.querySelector('input:focus,textarea:focus')
        )
          renderTab()
      }
    } catch (e) {
      if (e.status === 401) {
        sessionStorage.removeItem('po.study.cache')
        user = null
        progress = {}
        clearStudyAccess()
        location.replace('/study/account')
        return
      }
      message('Sync pending · Tap to retry')
    }
  }
  function sync(redraw = true) {
    if (!user) return Promise.resolve()
    if (!sending)
      sending = exchange(redraw).finally(() => {
        sending = null
      })
    return sending
  }
  function authMarkup(join, standalone) {
    const examOptions = (typeof EXAMS !== 'undefined' && Array.isArray(EXAMS) ? EXAMS : [
      { id: 'jee', name: 'JEE Main & Adv' },
      { id: 'neet', name: 'NEET UG' },
      { id: 'ssc', name: 'SSC Exams' },
      { id: 'upsc', name: 'UPSC CSE' },
      { id: 'banking', name: 'Banking' },
      { id: 'railway', name: 'Railway' },
      { id: 'teaching', name: 'Teaching Exams' },
    ]).map((ex) => `<option value="${ex.id}" ${ex.id === (typeof selectedExam === 'string' ? selectedExam : 'jee') ? 'selected' : ''}>${escapeText(ex.name)}</option>`).join('')
    return `<form id="student-auth" class="po-auth-form">
      <div class="po-auth-top">
        <div class="po-auth-brand"><img width="28" height="28" src="/paperone.png" alt="PaperOne"><strong>PaperOne</strong></div>
        ${standalone ? '' : '<button aria-label="Close" class="gm-rect-btn gm-sq" type="button" onclick="closeModal()">✕</button>'}
      </div>
      <div class="po-auth-head">
        <span class="gm-brief-kicker" style="margin-bottom:12px">${join ? 'CREATE STUDENT ACCOUNT' : 'STUDENT WORKSPACE'}</span>
        <h2>${join ? 'Create your PaperOne account' : 'Sign in to PaperOne'}</h2>
        <p>${join ? 'Enter your details and choose your target exam cohort once. You can change it later from Profile.' : 'Same account on web and mobile — sync tests, notes, cohort and progress.'}</p>
      </div>
      ${join ? '<label class="po-field"><span>Full name</span><input name="student" required maxlength="60" autocomplete="name" placeholder="Your full name"></label>' : ''}
      ${join ? '<label class="po-field"><span>Phone number</span><input name="phone" type="tel" required minlength="7" maxlength="16" inputmode="tel" autocomplete="tel" placeholder="e.g. 9876543210"></label>' : ''}
      <label class="po-field"><span>Email</span><input name="email" type="email" required maxlength="254" autocomplete="username" placeholder="you@example.com"></label>
      <label class="po-field"><span>Password</span><input type="password" name="password" autocomplete="${join ? 'new-password' : 'current-password'}" required minlength="10" maxlength="128" placeholder="At least 10 characters"></label>
      ${join ? `<label class="po-field"><span>Target exam cohort</span><select name="exam" required>${examOptions}</select></label>` : `<div class="text-right -mt-1"><button type="button" class="text-[12.5px] font-semibold sub-text underline underline-offset-2" data-forgot-password>Forgot password?</button></div>`}
      <p role="alert" class="po-auth-error"></p>
      <button class="gm-brief-cta" type="submit">${join ? 'Create account & Enter Home →' : 'Sign in →'}</button>
      <div class="po-auth-switch">
        <span>${join ? 'Already have an account?' : 'New to PaperOne?'}</span>
        <button type="button" data-switch-auth>${join ? 'Sign in' : 'Create account'}</button>
      </div>
    </form>`
  }
  function bindAuth(join, standalone = false) {
    const f = document.getElementById('student-auth')
    if (!f) return
    // Inline event handlers resolve the registration field named "student" before the API.
    f.querySelector('[data-switch-auth]').onclick = () => {
      if (standalone) {
        renderAuth(!join)
        window.scrollTo(0, 0)
      } else form(!join)
    }
    f.querySelector('[data-forgot-password]')?.addEventListener('click', forgotPassword)
    f.onsubmit = async (e) => {
      e.preventDefault()
      const button = f.querySelector('button[type="submit"]')
      button.disabled = true
      const error = f.querySelector('[role="alert"]')
      error.textContent = 'Please wait…'
      try {
        const chosenExam = join && f.elements.exam ? f.elements.exam.value : ''
        await call(join ? 'register' : 'login', {
          email: f.elements.email.value,
          password: f.elements.password.value,
          name: f.elements.student?.value,
          phone: join ? f.elements.phone?.value : undefined,
          exam: chosenExam || undefined,
        })
        sessionStorage.removeItem('po.study.cache')
        clearStudyAccess()
        channel?.postMessage('changed')
        const url = new URL(location.href)
        const hasPendingResult = !!sessionStorage.getItem('paperone_pending_result')
        if (hasPendingResult) {
          url.pathname = '/study/home'
          url.search = '?restoreResult=1'
        } else if (join && chosenExam) {
          url.pathname = '/study/home'
          url.search = '?exam=' + encodeURIComponent(chosenExam)
        } else if (url.pathname === '/study/account' || url.searchParams.get('tab') === 'account') {
          url.pathname = '/study/home'
          url.search = ''
        }
        location.replace(url)
      } catch (e) {
        button.disabled = false
        error.textContent = e.status ? e.message : 'Unable to connect. Try again.'
      }
    }
  }
  function form(join = false) {
    if (user) {
      setTab('profile')
      return
    }
    openModal(authMarkup(join, false))
    bindAuth(join)
  }
  function renderAuth(join = false) {
    const preview=window.parent!==window && new URLSearchParams(location.search).get('preview')==='1'
    if (user&&!preview) {
      appReset()
      setTab('home')
      return
    }
    if (!preview) {
      const url = new URL(location.href)
      if (join) url.searchParams.set('mode', 'register')
      else url.searchParams.delete('mode')
      if (url.href !== location.href) window.history.replaceState(window.history.state, '', url)
    }
    activeTab = 'account'
    setChromeVisible(false, false)
    const app = document.getElementById('app-view')
    app.classList.remove('home-active', 'catalog', 'briefing', 'exam-active', 'with-sidebar')
    app.style.maxWidth = '100%'
    app.style.padding = '0'
    document.getElementById('tab-content').innerHTML =
      `<div class="gm-brief po-auth-shell fade-up">
        <header class="gm-brief-header">
          <div class="gm-brief-hinner">
            <a href="/" class="gm-brief-brand"><img src="/paperone.png" width="28" height="28" alt=""><span>PaperOne</span></a>
            <nav class="gm-brief-nav" aria-label="Main">
              <a href="/">Programs</a>
              <a href="/batches">Batches</a>
              <a href="/test-series">Test series</a>
              <a href="/library">Library</a>
              <a href="/free-tests">Free Zone</a>
            </nav>
            <div class="gm-brief-utils">
              <a href="/" class="gm-rect-btn">← Explore site</a>
            </div>
          </div>
        </header>
        <div class="po-auth-stage">
          <div class="po-auth-wrap">
            <div class="po-auth-pitch">
              <span class="gm-brief-kicker" data-caption="accountKicker"></span>
              <h1 data-caption="accountTitle"></h1>
              <p data-caption="accountIntro"></p>
              <div class="po-auth-points">
                <div><strong>01</strong><span data-caption="accountOne"></span></div>
                <div><strong>02</strong><span data-caption="accountTwo"></span></div>
                <div><strong>03</strong><span data-caption="accountThree"></span></div>
              </div>
            </div>
            <section class="po-auth-card">
              ${authMarkup(join, true)}
            </section>
          </div>
        </div>
      </div>`
    const shell=document.querySelector('.po-auth-shell')
    function captions(copy,hi){
      shell.querySelectorAll('[data-caption]').forEach(node=>{
        const key=node.dataset.caption
        node.textContent=copy?.[hi?'hi':'en']?.[key]||window.accountLabels?.[key]?.[hi?1:0]||''
      })
    }
    captions(studentDesign?.website,isHindi)
    if(preview){
      shell.inert=true
      window.addEventListener('message',event=>{
        if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='paperone-preview')return
        captions(event.data.copy,event.data.hi)
        document.documentElement.classList.toggle('theme-dark',event.data.dark)
        document.documentElement.classList.toggle('theme-light',!event.data.dark)
      })
      window.parent.postMessage({type:'paperone-ready'},location.origin)
    } else bindAuth(join, true)
  }
  async function logout() {
    if (!user) {
      location.assign('/')
      return
    }
    await sync(false)
    try {
      await call('logout')
      clearStudyAccess()
      sessionStorage.removeItem('po.study.cache')
      channel?.postMessage('changed')
      location.replace('/')
    } catch {
      toast('Connect to the internet to finish signing out.')
    }
  }
  function openAttempt(i) {
    const result = asResult(history()[i])
    if (!result) return toast('This paper is unavailable on the web.')
    activeResult = result
    window._resTab = 'result'
    window._resPage = 0
    resultFilter = 'all'
    resultSubject = 'All'
    setTab('tests')
  }
  function report() {
    const rows = history()
    const lessons = BATCHES.flatMap((b) => b.lectures)
    const done = lessons.filter((l) => l.done).length
    const dpps = Object.keys(progress).filter((k) => k.startsWith('dpp:') && progress[k]).length
    const avg = rows.reduce((s, a) => s + a.score / a.totalMarks, 0) / (rows.length || 1)
    return `<section class="soft-card rounded-[26px] p-5 space-y-4">
      <h3 class="font-bold">Learning progress</h3>
      <div class="flex items-center justify-between text-sm"><span>Lectures completed</span><b>${done} / ${lessons.length}</b></div>
      ${progressTrack((100 * done) / Math.max(1, lessons.length))}
      <div class="grid grid-cols-3 gap-2 text-center">${[
        [dpps, 'DPPs solved'],
        [rows.length, 'Attempts'],
        [rows.length ? Math.round(avg * 100) + '%' : '—', 'Average'],
      ]
        .map(
          ([n, label]) =>
            `<div class="soft-well rounded-xl py-3"><strong>${n}</strong><p class="text-xs sub-text">${label}</p></div>`,
        )
        .join('')}</div>
      </section>
      <section class="soft-card rounded-[26px] p-5 space-y-4">
      <h3 class="font-bold">Recent tests</h3>
      ${rows.map((a, i) => `<button onclick="student.openAttempt(${i})" class="flex w-full gap-2 items-center text-left text-sm py-2"><span class="flex-1"><strong>${escapeText(a.testTitle)}</strong><small class="block sub-text">${new Date(a.completedAt).toLocaleString()}</small></span><b>${a.score} / ${a.totalMarks}</b> →</button>`).join('') || '<p class="sub-text text-sm">Your results will appear here after you submit a test.</p>'}
      </section>`
  }
  window.addEventListener('online', () => sync())
  window.addEventListener('focus', () => sync())
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  window.addEventListener('visibilitychange', () => {
    if (user) sync(!document.hidden)
  })
  async function updateProfile({ name, phone }) {
    const data = await call('profile', { name, phone })
    if (data?.user) {
      user = data.user
      userName = data.user.name
    }
    if (typeof data?.phone === 'string') {
      if (data.phone) progress.phone = data.phone
      else delete progress.phone
    }
    cache()
    return data
  }
  async function fetchStandings(testId) {
    const res = await fetch('/api/student/standings/' + encodeURIComponent(testId), {
      cache: 'no-store',
      headers: { 'x-paperone': 'web' },
    })
    if (!res.ok) throw new Error('Standings unavailable')
    return res.json()
  }
  let passInfo = {
    plan: 'free',
    billing: 'yearly',
    expiresAt: null,
    oneAiDaily: 5,
    pendingRequest: null,
    plans: {
      free: { id: 'free', label: 'Free', monthly: 0, yearly: 0, oneAiDaily: 5 },
      pro: { id: 'pro', label: 'Pass Pro', monthly: 199, yearly: 999, oneAiDaily: 50 },
      max: { id: 'max', label: 'Pass Pro Max', monthly: 399, yearly: 1999, oneAiDaily: -1 },
    },
  }
  async function refreshPass() {
    try {
      const res = await fetch('/api/student/pass', { cache: 'no-store', headers: { 'x-paperone': 'web' } })
      if (!res.ok) return passInfo
      const data = await res.json()
      passInfo = { ...passInfo, ...data }
      if (typeof window.syncPassState === 'function') window.syncPassState(passInfo)
    } catch {}
    return passInfo
  }
  async function requestUpgrade({ plan, billing, note }) {
    const res = await fetch('/api/student/upgrade-request', {
      method: 'POST',
      headers: { 'x-paperone': 'web', 'content-type': 'application/json' },
      body: JSON.stringify({ plan, billing, note: note || '' }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Unable to submit upgrade request.')
    passInfo = { ...passInfo, ...data }
    if (typeof window.syncPassState === 'function') window.syncPassState(passInfo)
    return passInfo
  }
  async function cancelUpgrade() {
    const res = await fetch('/api/student/upgrade-request', {
      method: 'DELETE',
      headers: { 'x-paperone': 'web' },
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Unable to cancel request.')
    passInfo = { ...passInfo, ...data }
    if (typeof window.syncPassState === 'function') window.syncPassState(passInfo)
    return passInfo
  }
  function forgotPassword() {
    openModal(`<div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-[18px] font-extrabold main-text">Reset your password</h3>
        <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">✕</button>
      </div>
      <p class="text-[13.5px] sub-text leading-relaxed">Automated email reset is not configured on this local server. To recover your account safely, contact your PaperOne administrator to reset your password or create a new student account.</p>
      <button type="button" class="gm-brief-cta" onclick="closeModal()">Got it</button>
    </div>`)
  }
  function appReset() {
    const app = document.getElementById('app-view')
    if (app) {
      app.style.maxWidth = ''
      app.style.padding = ''
    }
  }
  return {
    set,
    sync,
    record,
    form,
    renderAuth,
    logout,
    apply,
    restore,
    scoped,
    report,
    openAttempt,
    updateProfile,
    fetchStandings,
    refreshPass,
    requestUpgrade,
    cancelUpgrade,
    forgotPassword,
    day,
    get pass() {
      return passInfo
    },
    get user() {
      return user
    },
    get progress() {
      return progress
    },
    get status() {
      return status
    },
  }
})()

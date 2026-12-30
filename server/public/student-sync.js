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
  let authCfg = { phonePassword: true, phoneOtp: false, google: false, googleClientId: null, emailReset: false, smsReset: false }
  let gsiPromise = null
  function loadAuthCfg() {
    return fetch('/api/student/auth-config', { headers: { 'x-paperone': 'web' }, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : authCfg))
      .then((d) => { authCfg = { ...authCfg, ...d }; return authCfg })
      .catch(() => authCfg)
  }
  function loadGsiScript() {
    if (window.google?.accounts?.id) return Promise.resolve()
    if (!gsiPromise) {
      gsiPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = 'https://accounts.google.com/gsi/client'
        s.async = true
        s.defer = true
        s.onload = () => resolve()
        s.onerror = () => { gsiPromise = null; reject(new Error('Could not load Google Sign-In.')) }
        document.head.appendChild(s)
      })
    }
    return gsiPromise
  }
  function finishAuthRedirect(join, chosenExam) {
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
  }
  function authMarkup(join, standalone, otpMode = false) {
    const examOptions = (typeof EXAMS !== 'undefined' && Array.isArray(EXAMS) ? EXAMS : [
      { id: 'jee', name: 'JEE Main & Adv' },
      { id: 'neet', name: 'NEET UG' },
      { id: 'ssc', name: 'SSC Exams' },
      { id: 'upsc', name: 'UPSC CSE' },
      { id: 'banking', name: 'Banking' },
      { id: 'railway', name: 'Railway' },
      { id: 'teaching', name: 'Teaching Exams' },
    ]).map((ex) => `<option value="${ex.id}" ${ex.id === (typeof selectedExam === 'string' ? selectedExam : 'jee') ? 'selected' : ''}>${escapeText(ex.name)}</option>`).join('')
    return `<form method="post" id="student-auth" class="po-auth-form">
      <div class="po-auth-top">
        <div class="po-auth-brand"><img width="28" height="28" src="/paperone.png" alt="PaperOne"><strong>PaperOne</strong></div>
        ${standalone ? '' : '<button aria-label="Close" class="gm-rect-btn gm-sq" type="button" onclick="closeModal()">✕</button>'}
      </div>
      <div class="po-auth-head">
        <span class="gm-brief-kicker" style="margin-bottom:12px">${join ? 'CREATE STUDENT ACCOUNT' : 'STUDENT WORKSPACE'}</span>
        <h2>${join ? 'Create your PaperOne account' : 'Sign in to PaperOne'}</h2>
        <p>${join ? 'Use your phone or email. Your tests, notes and progress sync across devices.' : 'Use the same account as the PaperOne app.'}</p>
      </div>
      <div id="po-google-slot" hidden><div id="po-google-gis" class="flex justify-center"></div><div class="po-divider">or</div></div>
      ${join ? '' : `<div class="po-methods" hidden>
        <button type="button" data-auth-otp="0" aria-pressed="${!otpMode}">Password</button>
        <button type="button" data-auth-otp="1" aria-pressed="${otpMode}">SMS code</button>
      </div>`}
      ${join ? '<label class="po-field"><span>Full name</span><input name="student" required maxlength="60" autocomplete="name" placeholder="Your full name"></label>' : ''}
      ${join ? '<label class="po-field"><span>Phone number</span><input name="phone" type="tel" minlength="7" maxlength="22" inputmode="tel" autocomplete="tel" placeholder="e.g. 9876543210"></label>' : ''}
      ${join
        ? '<label class="po-field"><span>Email address</span><input name="email" type="email" maxlength="254" autocomplete="email" placeholder="you@example.com"></label>'
        : otpMode
          ? '<label class="po-field"><span>Phone number</span><input name="phone" type="tel" required minlength="7" maxlength="22" inputmode="tel" autocomplete="tel" placeholder="e.g. 9876543210"></label><label class="po-field hidden" data-otp-code-wrap><span>6-digit OTP</span><input name="otp" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="Enter 6-digit OTP"></label>'
          : '<label class="po-field"><span>Phone number or email</span><input name="identifier" type="text" required maxlength="254" autocomplete="username" placeholder="9876543210 or you@example.com"></label>'}
      ${!otpMode ? `<label class="po-field"><span>Password</span><span class="po-secret"><input type="password" name="password" autocomplete="${join ? 'new-password' : 'current-password'}" required minlength="10" maxlength="128" placeholder="At least 10 characters"><button type="button" data-show-password aria-label="Show password">Show</button></span></label>` : ''}
      ${join ? `<label class="po-field"><span>Target exam</span><select name="exam" required>${examOptions}</select></label>` : !otpMode ? `<button hidden type="button" class="po-recover" data-forgot-password>Forgot password?</button>` : ''}
      <p role="alert" class="po-auth-error"></p>
      <button class="gm-brief-cta" type="submit">${join ? 'Create account →' : otpMode ? 'Send OTP →' : 'Sign in →'}</button>
      <div class="po-auth-switch">
        <span>${join ? 'Already have an account?' : 'New to PaperOne?'}</span>
        <button type="button" data-switch-auth>${join ? 'Sign in' : 'Create account'}</button>
      </div>
    </form>`
  }
  function wireGoogleButton(join, standalone, errorEl, chosenExamFn) {
    const gisWrap = errorEl.closest('form')?.querySelector('#po-google-gis')
    if (authCfg.google && authCfg.googleClientId && gisWrap) {
      loadGsiScript().then(() => {
        if (!window.google?.accounts?.id || !gisWrap.isConnected) return
        window.google.accounts.id.initialize({
          client_id: authCfg.googleClientId,
          callback: async (resp) => {
            if (!resp?.credential) return
            errorEl.textContent = 'Signing in with Google…'
            try {
              await call('google', { idToken: resp.credential, exam: chosenExamFn() || undefined })
              finishAuthRedirect(join, chosenExamFn())
            } catch (e) {
              errorEl.textContent = e.status ? e.message : 'Google Sign-In failed. Please retry.'
            }
          },
        })
        gisWrap.parentElement.hidden = false
        gisWrap.innerHTML = ''
        window.google.accounts.id.renderButton(gisWrap, {
          theme: document.documentElement.classList.contains('theme-dark') ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text: join ? 'signup_with' : 'continue_with',
          width: Math.min(340, gisWrap.parentElement?.clientWidth || 320),
        })
      }).catch(() => {
        if (gisWrap.isConnected) errorEl.textContent = 'Google sign-in could not load. You can still use your password.'
      })
    }
  }
  function bindAuth(join, standalone = false, otpMode = false) {
    const f = document.getElementById('student-auth')
    if (!f) return
    const error = f.querySelector('[role="alert"]')
    let otpSent = false
    const chosenExamFn = () => (join && f.elements.exam ? f.elements.exam.value : '')
    const toggle = f.querySelector('[data-show-password]')
    if (toggle) toggle.onclick = () => {
      const input = f.elements.password
      const show = input.type === 'password'
      input.type = show ? 'text' : 'password'
      toggle.textContent = show ? 'Hide' : 'Show'
      toggle.setAttribute('aria-label', toggle.textContent + ' password')
    }
    function showMethods() {
      if (!f.isConnected) return
      const recovery = f.querySelector('[data-forgot-password]')
      if (recovery) recovery.hidden = !(authCfg.emailReset || authCfg.smsReset || authCfg.backupRecovery)
      const methods = f.querySelector('.po-methods')
      if (methods) methods.hidden = !authCfg.phoneOtp
      wireGoogleButton(join, standalone, error, chosenExamFn)
    }
    if (standalone) loadAuthCfg().then(showMethods)
    else showMethods()
    f.querySelector('[data-switch-auth]').onclick = () => {
      if (standalone) {
        renderAuth(!join)
        window.scrollTo(0, 0)
      } else form(!join)
    }
    f.querySelectorAll('[data-auth-otp]').forEach((btn) => {
      btn.onclick = () => {
        const nextOtp = btn.dataset.authOtp === '1'
        if (standalone) {
          const card = f.closest('.po-auth-card')
          if (card) {
            card.innerHTML = authMarkup(false, true, nextOtp)
            bindAuth(false, true, nextOtp)
          }
        } else {
          openModal(authMarkup(false, false, nextOtp))
          bindAuth(false, false, nextOtp)
        }
      }
    })
    f.querySelector('[data-forgot-password]')?.addEventListener('click', forgotPassword)
    f.onsubmit = async (e) => {
      e.preventDefault()
      const button = f.querySelector('button[type="submit"]')
      button.disabled = true
      error.textContent = 'Please wait…'
      try {
        if (otpMode) {
          const phone = f.elements.phone.value.trim()
          if (!otpSent) {
            await call('otp/send', { phone })
            otpSent = true
            f.elements.phone.readOnly = true
            f.querySelector('[data-otp-code-wrap]')?.classList.remove('hidden')
            f.elements.otp.required = true
            button.textContent = 'Verify OTP & Sign in →'
            button.disabled = false
            error.textContent = '6-digit OTP sent to ' + phone
            f.elements.otp.focus()
            return
          }
          await call('otp/verify', { phone, code: f.elements.otp.value.trim(), exam: chosenExamFn() || undefined })
          finishAuthRedirect(false, '')
          return
        }
        const chosenExam = chosenExamFn()
        if (join) {
          const emailVal = (f.elements.email?.value || '').trim()
          const phoneVal = (f.elements.phone?.value || '').trim()
          if (!emailVal && !phoneVal) {
            button.disabled = false
            error.textContent = 'Enter either your phone number or your email address.'
            return
          }
          await call('register', {
            email: emailVal || undefined,
            phone: phoneVal || undefined,
            password: f.elements.password.value,
            name: f.elements.student?.value,
            exam: chosenExam || undefined,
          })
        } else {
          const idVal = (f.elements.identifier?.value || '').trim()
          await call('login', {
            identifier: idVal,
            password: f.elements.password.value,
          })
        }
        finishAuthRedirect(join, chosenExam)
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
    loadAuthCfg().then(() => {
      openModal(authMarkup(join, false, false))
      bindAuth(join, false, false)
    })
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
    } else {
      bindAuth(join, true, false)
    }
  }
  async function logoutOthers() {
    if (!user || !confirm('Sign out all other devices? This browser will stay signed in.')) return
    try {
      await call('logout-others')
      toast('Other devices signed out.')
    } catch (error) { toast(error.status ? error.message : 'Please reconnect and try again.') }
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
  function backupCode() {
    openModal(`<form method="post" id="po-backup" class="space-y-3">
      <h3 class="main-text font-extrabold">Create a backup code</h3>
      <p class="sub-text">Use it once to reset your password without email or SMS. Creating a new code replaces the previous one.</p>
      <label class="po-field"><span>Current password</span><input type="password" name="password" required autocomplete="current-password" maxlength="128"></label>
      <p role="alert" class="po-auth-error"></p>
      <button class="gm-brief-cta" type="submit">Create backup code</button>
      <button class="gm-rect-btn" type="button" onclick="closeModal()">Cancel</button></form>`)
    const form = document.getElementById('po-backup')
    form.onsubmit = async event => {
      event.preventDefault()
      const submit = form.querySelector('[type=submit]')
      submit.disabled = true
      try {
        const result = await call('backup-code',{password: form.elements.password.value})
        if (!form.isConnected) return
        openModal(`<div class="space-y-3">
          <h3 class="main-text font-extrabold">Save your backup code</h3>
          <p>Store it privately. You can only see it now. Valid for one use until ${new Date(result.expires).toLocaleDateString()}.</p>
          <code id="po-backup-code" style="display:block;overflow-wrap:anywhere;user-select:all;font-size:17px">${escapeText(result.code)}</code>
          <button type="button" class="gm-brief-cta" onclick="closeModal()">I’ve saved it</button></div>`)
      } catch (err) {
        form.querySelector('[role=alert]').textContent = err.status ? err.message : 'Please try again.'
        submit.disabled = false
      }
    }
  }
  function forgotPassword() {
    const delivery = authCfg.emailReset || authCfg.smsReset
    if (!delivery && !authCfg.backupRecovery) return
    const label = authCfg.emailReset && authCfg.smsReset ? 'Email or phone number' : authCfg.emailReset ? 'Email address' : 'Phone number'
    const hint = authCfg.emailReset ? 'you@example.com' : '9876543210'
    let step = delivery ? 1 : 3
    let targetId = document.querySelector('#student-auth [name=identifier]')?.value.trim() || ''
    if (delivery && (targetId.includes('@') ? !authCfg.emailReset : !authCfg.smsReset)) targetId = ''
    function draw() {
      openModal(`<form method="post" id="po-reset-form" class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-[18px] font-extrabold main-text">Reset your password</h3>
          <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">✕</button>
        </div>
        ${step === 1
          ? `<p class="text-[13px] sub-text leading-relaxed">Enter your registered ${label.toLowerCase()} to request a 6-digit code.</p>
             <label class="po-field"><span>${label}</span><input name="identifier" required maxlength="254" autocomplete="username" placeholder="${hint}" value="${escapeText(targetId)}"></label>`
          : step === 3 ? `<p class="sub-text">Use the private backup code you saved from Profile. If you are still signed in elsewhere, create one there using your password.</p>
             <label class="po-field"><span>Phone number or email</span><input name="identifier" required maxlength="254" autocomplete="username" value="${escapeText(targetId)}"></label>
             <label class="po-field"><span>Backup code</span><input name="code" required maxlength="48" autocomplete="off" spellcheck="false" autocapitalize="off"></label>
             <label class="po-field"><span>New password</span><input name="newPassword" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="At least 10 characters"></label>`
          : `<p class="text-[13px] sub-text leading-relaxed">Enter the 6-digit code sent to <strong>${escapeText(targetId)}</strong> and choose a new password.</p>
             <label class="po-field"><span>6-digit verification code</span><input name="code" autocomplete="one-time-code" required pattern="[0-9]{6}" inputmode="numeric" maxlength="6" placeholder="123456"></label>
             <label class="po-field"><span>New password</span><input name="newPassword" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="At least 10 characters"></label>`}
        <p role="alert" class="po-auth-error"></p>
        <div class="flex gap-2">
          ${step === 2 ? '<button type="button" class="gm-rect-btn" data-reset-back>← Back</button>' : ''}
          <button type="submit" class="gm-brief-cta flex-1">${step === 1 ? 'Send reset code →' : 'Update password →'}</button>
        </div>
        ${delivery && authCfg.backupRecovery && step !== 2 ? `<button type="button" class="gm-rect-btn" data-recovery-toggle>${step === 1 ? 'Use a backup code' : 'Request a reset code'}</button>` : ''}
      </form>`)
      const rf = document.getElementById('po-reset-form')
      if (!rf) return
      const errEl = rf.querySelector('[role="alert"]')
      rf.querySelector('[data-reset-back]')?.addEventListener('click', () => { step = 1; draw() })
      rf.querySelector('[data-recovery-toggle]')?.addEventListener('click', () => {
        targetId = rf.elements.identifier.value.trim()
        step = step === 1 ? 3 : 1
        draw()
      })
      rf.onsubmit = async (e) => {
        e.preventDefault()
        const submitBtn = rf.querySelector('button[type="submit"]')
        submitBtn.disabled = true
        errEl.textContent = 'Please wait…'
        try {
          if (step === 1) {
            targetId = rf.elements.identifier.value.trim()
            const res = await call('forgot-password', { identifier: targetId })
            if (!rf.isConnected) return
            step = 2
            draw()
            const nextErr = document.querySelector('#po-reset-form [role="alert"]')
            if (nextErr) nextErr.textContent = res.message || 'Reset code sent.'
          } else {
            if (step === 3) targetId = rf.elements.identifier.value.trim()
            const res = await call('reset-password', {
              identifier: targetId,
              code: rf.elements.code.value.trim(),
              newPassword: rf.elements.newPassword.value,
            })
            if (!rf.isConnected) return
            openModal(`<div class="space-y-3">
              <h3 class="text-[18px] font-extrabold main-text">Password updated</h3>
              <p class="text-[13.5px] sub-text">${escapeText(res.message || 'Your password has been updated. Please sign in with your new password.')}</p>
              <button type="button" class="gm-brief-cta" id="po-after-reset">Sign in →</button>
            </div>`)
            document.getElementById('po-after-reset')?.addEventListener('click', () => form(false))
          }
        } catch (err) {
          submitBtn.disabled = false
          errEl.textContent = err.status ? err.message : 'Unable to connect. Try again.'
        }
      }
    }
    draw()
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
    logoutOthers,
    backupCode,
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

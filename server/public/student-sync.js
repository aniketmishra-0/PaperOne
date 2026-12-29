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
      /^softprep_(cohort|saved_mock|done_|last_|playback_|tasks_|note_|dpp_|enrolled_)/.test(key)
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
      if (e.status === 401) {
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
        clearStudyAccess()
        location.replace('/study?tab=account')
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
  function form(join = false) {
    if (user) {
      setTab('profile')
      return
    }
    openModal(`<form id="student-auth" class="space-y-4">
      <div class="flex items-center justify-between"><img width="44" class="rounded-xl" src="/paperone.png" alt="PaperOne">
      <button aria-label="Close" class="soft-raised w-10 h-10 rounded-full" type="button" onclick="closeModal()">✕</button></div>
      <h2 class="text-2xl font-bold">${join ? 'Create your account' : 'Student sign in'}</h2>
      <p class="text-sm sub-text">Use the same account on your phone and the web to sync your tests and study progress.</p>
      ${join ? '<label class="block text-sm font-semibold">Full name<input name="student" required maxlength="60" autocomplete="name" class="block w-full soft-input rounded-xl p-3 mt-2"></label>' : ''}
      <label class="block text-sm font-semibold">Email<input name="email" type="email" required maxlength="254" autocomplete="username" class="block w-full soft-input rounded-xl p-3 mt-2"></label>
      <label class="block text-sm font-semibold">Password<input type="password" name="password" autocomplete="${join ? 'new-password' : 'current-password'}" required minlength="10" maxlength="128" placeholder="At least 10 characters" class="block w-full soft-input rounded-xl p-3 mt-2"></label>
      <p role="alert" class="text-sm font-semibold"></p>
      <button class="primary-action w-full" type="submit">${join ? 'Create account' : 'Sign in'}</button>
      <button type="button" class="w-full py-2 font-semibold text-sm" onclick="student.form(${!join})">${join ? 'Already registered? Sign in' : 'New to PaperOne? Create account'}</button>
    </form>`)
    const f = document.getElementById('student-auth')
    f.onsubmit = async (e) => {
      e.preventDefault()
      const button = f.querySelector('button[type="submit"]')
      button.disabled = true
      const error = f.querySelector('[role="alert"]')
      error.textContent = 'Please wait…'
      try {
        await call(join ? 'register' : 'login', {
          email: f.elements.email.value,
          password: f.elements.password.value,
          name: f.elements.student?.value,
          exam: selectedExam,
        })
        sessionStorage.removeItem('po.study.cache')
        clearStudyAccess()
        channel?.postMessage('changed')
        const url = new URL(location.href)
        if (url.searchParams.get('tab') === 'account') url.search = 'tab=home'
        location.replace(url)
      } catch (e) {
        button.disabled = false
        error.textContent = e.status ? e.message : 'Unable to connect. Try again.'
      }
    }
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
  return {
    set,
    sync,
    record,
    form,
    logout,
    apply,
    restore,
    scoped,
    report,
    openAttempt,
    day,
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

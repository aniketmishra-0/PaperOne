import { siteFields } from '../../src/site-copy'
import Head from 'next/head'
import { useEffect, useState } from 'react'
import { StudyNav, StudyLessons } from './StudyControls'
declare global {
  interface Window {
    accountLabels?: Record<string, string[]>
    toggleTheme(e: MouseEvent): void
    toggleLanguage(): void
    confirmCohort(): void
    openExamModal(): void
    toggleNotifications(e?: MouseEvent): void
    setTab(id: string): void
    _lockModal?: boolean
    closeModal(): void
    dismissPrivacyShield(): void
  }
}
let initializing: Promise<void> | undefined
async function loadEngine() {
  window.accountLabels = Object.fromEntries(
    Object.entries(siteFields)
      .filter(([, row]) => row[0] === 'Account')
      .map(([id, row]) => [id, [row[2], row[3]]]),
  )
  for (const src of [
    '/katex/katex.min.js',
    '/math-render.js?v=20261230-mathfix1',
    '/study-data.js?v=20261230-mathfix1',
    '/student-sync.js?v=20261230-review1',
    '/student-layout.js?v=20261230i',
    '/study-engine.js?v=20261230-mathfix1',
  ]) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = src
      script.onload = () => resolve()
      script.onerror = reject
      document.body.appendChild(script)
    })
  }
}
export default function Study() {
  const [failed, fail] = useState(false)
  useEffect(() => {
    ;(initializing ??= loadEngine()).catch(() => fail(true))
  }, [])
  return (
    <>
      <Head>
        <title>Study · PaperOne</title>
        <meta name="robots" content="noindex" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "\n    (function () {\n      var mode = 'system';\n      try { mode = localStorage.getItem('softprep_theme_mode') || 'system'; } catch (e) {}\n      var sysDark = false;\n      try { sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}\n      var dark = mode === 'dark' || (mode === 'system' && sysDark);\n      var r = document.documentElement;\n      r.classList.toggle('theme-dark', dark);\n      r.classList.toggle('theme-light', !dark);\n    })();\n  ",
          }}
        />
        <link rel="stylesheet" href="/katex/katex.min.css" />
        <link rel="stylesheet" href="/study-utilities.css?v=20261230i" />
        <link rel="stylesheet" href="/study.css?v=20261230-mathfix1" />
      </Head>
      <StudyLessons />

      <div id="cohort-view" className="hidden po-cohort-shell fade-up">
        <header className="gm-brief-header">
          <div className="gm-brief-hinner">
            <a href="/" className="gm-brief-brand">
              <img src="/paperone.png" width="28" height="28" alt="" />
              <span>PaperOne</span>
            </a>
            <div className="gm-brief-utils">
              <button
                onClick={(e) => window.toggleTheme(e.nativeEvent)}
                className="gm-rect-btn gm-sq"
                aria-label="Toggle theme"
              >
                <span id="theme-knob-cohort"></span>
              </button>
              <a href="/" className="gm-rect-btn">
                ← Explore site
              </a>
            </div>
          </div>
        </header>
        <section className="po-cohort-hero">
          <div className="gm-brief-wrap">
            <span className="gm-brief-kicker">STEP 1 OF 2 · CHOOSE YOUR GOAL</span>
            <h1>Select your exam cohort</h1>
            <p>
              Your Home dashboard, batches, mock tests and countdown adapt strictly to the cohort you pick.
              Change anytime from the top bar.
            </p>
          </div>
        </section>
        <main className="gm-brief-wrap po-cohort-body">
          <div id="cohort-list" className="po-cohort-grid"></div>
          <div className="po-cohort-foot">
            <button onClick={() => window.confirmCohort()} className="gm-brief-cta po-cohort-cta">
              Continue to PaperOne Home →
            </button>
          </div>
        </main>
      </div>

      {failed ? (
        <button className="soft-card p-6 my-12" onClick={() => location.reload()}>
          Study space could not load. Try again
        </button>
      ) : (
        <div id="study-loading" role="status" className="min-h-screen w-full grid place-items-center p-6">
          <div className="flex flex-col items-center gap-4 text-center max-w-xs">
            <div className="relative">
              <img src="/paperone.png" width="52" height="52" alt="PaperOne" />
              <span aria-hidden="true" className="study-loader-ring" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold main-text tracking-tight">PaperOne</div>
              <div className="text-[12.5px] sub-text mt-1">Preparing your workspace…</div>
            </div>
          </div>
        </div>
      )}
      <div id="app-view" className="hidden po-app-shell">
        <a className="study-return" hidden href="/">
          ← Explore PaperOne
        </a>

        <div id="dock-wrap" className="po-topbar-shell">
          <div className="po-topbar-inner">
            <a
              href="/study/home"
              className="gm-brief-brand po-brand-link"
              onClick={(e) => {
                e.preventDefault()
                window.setTab('home')
              }}
            >
              <img src="/paperone.png" alt="" width="28" height="28" />
              <span>PaperOne</span>
            </a>
            <nav className="po-nav-links" aria-label="Study navigation">
              <StudyNav />
            </nav>
            <div className="po-topbar-utils">
              <span
                className="po-cohort-readonly"
                title="Change your cohort from Profile"
                aria-label="Current exam cohort"
              >
                <span id="exam-pill-label">JEE</span>
              </span>
              <div className="po-notif-wrap">
                <button
                  id="po-notif-btn"
                  type="button"
                  onClick={(e) => window.toggleNotifications(e.nativeEvent)}
                  className="gm-rect-btn gm-sq po-notif-btn"
                  aria-label="Notifications"
                  aria-expanded="false"
                  aria-controls="po-notif-panel"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  <span id="po-notif-dot" className="po-notif-dot hidden" aria-hidden="true"></span>
                </button>
                <div
                  id="po-notif-panel"
                  className="po-notif-panel hidden"
                  role="dialog"
                  aria-label="Notifications"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <header id="app-header" className="po-page-head">
          <div className="po-page-head-inner">
            <div className="min-w-0">
              <span className="gm-brief-kicker po-page-kicker" id="screen-kicker">
                PAPERONE WORKSPACE
              </span>
              <h2 id="screen-title">PaperOne</h2>
              <p id="screen-sub"></p>
            </div>
            <div className="po-page-head-actions" id="screen-actions"></div>
          </div>
        </header>

        <main id="tab-content" className="po-main"></main>
      </div>

      <div
        id="modal-backdrop"
        className="hidden fixed inset-0 overflow-y-auto px-4 py-12 modal-backdrop-surface"
        style={{ zIndex: '999', display: 'none' }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !window._lockModal) window.closeModal()
        }}
      >
        <div
          id="modal-sheet"
          className="soft-modal w-full max-w-[420px] rounded-[32px] p-5 pb-6 mx-auto my-auto"
          style={{
            height: 'auto',
            overflow: 'visible',
            animation: 'popSpring 0.28s cubic-bezier(.22,1,.36,1) both',
          }}
        ></div>
      </div>

      <div
        id="privacy-shield"
        className="hidden fixed inset-0 items-center justify-center p-6 text-center"
        style={{ zIndex: '1100', background: 'rgba(15,16,20,0.94)', backdropFilter: 'blur(22px)' }}
      >
        <div
          className="soft-modal max-w-[340px] w-full p-6 space-y-3"
          style={{
            background: '#191B1E',
            color: '#F4F4F6',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: 'none',
            borderRadius: 2,
          }}
        >
          <div
            className="w-14 h-14 rounded-full mx-auto flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.18)', color: '#FFFFFF' }}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h3 className="text-[19px] font-extrabold">Proctoring Alert</h3>
          <p id="shield-msg" className="text-[13px] opacity-80 leading-relaxed">
            Screenshot or tab-switch detected. Please stay inside the exam screen.
          </p>
          <p id="shield-count" className="text-[12px] font-extrabold" style={{ color: '#FFFFFF' }}>
            Warning 1 of 3
          </p>
          <button
            onClick={() => window.dismissPrivacyShield()}
            className="gm-brief-cta"
            style={{ background: '#fff', color: '#111214' }}
          >
            Return to Exam →
          </button>
        </div>
      </div>

      <div
        id="exam-watermark"
        className="hidden fixed inset-0 pointer-events-none overflow-hidden"
        style={{ zIndex: '2', opacity: '0.032' }}
      ></div>

      <div
        id="toast"
        className="hidden fixed bottom-6 left-1/2 -translate-x-1/2 soft-card px-4 py-2 text-[12.5px] font-bold main-text"
        style={{ zIndex: '1200' }}
      ></div>
    </>
  )
}
